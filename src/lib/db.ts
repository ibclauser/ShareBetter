import { mkdir, readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";
import { applyMigrations } from "@/lib/apply-migrations.mjs";
import { migrationDatabaseUrl, pooledDatabaseUrl } from "@/lib/database-url.mjs";

const databaseUrl = pooledDatabaseUrl();
let pool: pg.Pool | undefined;
let schemaReady: Promise<void> | null = null;

type GlobalDb = typeof globalThis & {
  __sharebetter_pglite?: Promise<PGlite>;
};

export async function sql<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  if (databaseUrl !== "") {
    await ensurePostgresSchema();
    pool ??= new pg.Pool({ connectionString: databaseUrl, max: 5 });
    return plainRows((await pool.query(text, params)).rows) as T[];
  }
  const g = globalThis as GlobalDb;
  g.__sharebetter_pglite ??= startLocal().catch((error: unknown) => {
    g.__sharebetter_pglite = undefined;
    throw error;
  });
  return plainRows((await (await g.__sharebetter_pglite).query<T>(text, params)).rows);
}

async function ensurePostgresSchema(): Promise<void> {
  schemaReady ??= applyMigrations(migrationDatabaseUrl()).catch((error: unknown) => {
    schemaReady = null;
    throw error;
  });
  await schemaReady;
}

/** node-pg returns Date objects, which cannot cross into client components. */
function plainRows<T>(rows: T[]): T[] {
  return rows.map((row) => {
    if (!row || typeof row !== "object") return row;
    const copy: Record<string, unknown> = { ...(row as Record<string, unknown>) };
    for (const [key, value] of Object.entries(copy)) {
      if (value instanceof Date) copy[key] = value.toISOString();
    }
    return copy as T;
  });
}

async function startLocal(): Promise<PGlite> {
  // Tests set SB_DATA_DIR so they don't share the dev database.
  // Vercel serverless only allows writes under /tmp; elsewhere use .data/
  const override = process.env.SB_DATA_DIR?.trim();
  const dataDir = override
    ? override
    : process.env.VERCEL
      ? path.join("/tmp", "sharebetter-pglite")
      : path.join(process.cwd(), ".data", "pglite");
  await mkdir(dataDir, { recursive: true });
  const db = new PGlite(dataDir);
  const files = (await readdir("migrations").catch(() => []))
    .filter((f) => f.endsWith(".sql"))
    .sort();
  for (const file of files) {
    await db.exec(await readFile(`migrations/${file}`, "utf8"));
  }
  return db;
}
