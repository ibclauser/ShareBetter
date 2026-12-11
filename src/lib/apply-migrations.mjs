import { readdir, readFile } from "node:fs/promises";
import pg from "pg";

/** Split a migration file without breaking dollar-quoted DO blocks or string literals. */
export function splitSql(sql) {
  const statements = [];
  let current = "";
  let index = 0;
  let dollar = null;
  while (index < sql.length) {
    if (!dollar && sql.startsWith("--", index)) {
      const end = sql.indexOf("\n", index);
      index = end === -1 ? sql.length : end + 1;
      continue;
    }
    if (sql[index] === "$") {
      const match = /^\$[A-Za-z0-9_]*\$/.exec(sql.slice(index));
      if (match) {
        const tag = match[0];
        if (dollar === null) dollar = tag;
        else if (dollar === tag) dollar = null;
        current += tag;
        index += tag.length;
        continue;
      }
    }
    if (!dollar && sql[index] === "'") {
      current += sql[index];
      index += 1;
      while (index < sql.length) {
        if (sql[index] === "'" && sql[index + 1] === "'") {
          current += "''";
          index += 2;
          continue;
        }
        current += sql[index];
        if (sql[index] === "'") {
          index += 1;
          break;
        }
        index += 1;
      }
      continue;
    }
    if (!dollar && sql[index] === ";") {
      const statement = current.trim();
      if (statement !== "") statements.push(statement);
      current = "";
      index += 1;
      continue;
    }
    current += sql[index];
    index += 1;
  }
  const tail = current.trim();
  if (tail !== "") statements.push(tail);
  return statements;
}

/** Idempotent. Safe on a fresh Neon database and on one that already has the schema. */
export async function applyMigrations(connectionString) {
  const url = connectionString?.trim() ?? "";
  if (url === "") return;
  const files = (await readdir("migrations").catch(() => []))
    .filter((file) => file.endsWith(".sql"))
    .sort();
  if (files.length === 0) return;

  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    await client.query("set lock_timeout = '60s'");
    await client.query("select pg_advisory_lock(7272741)");
    await client.query(
      "create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())",
    );
    const done = new Set(
      (await client.query("select name from schema_migrations")).rows.map((row) => row.name),
    );
    for (const file of files.filter((name) => !done.has(name))) {
      await client.query("begin");
      try {
        for (const statement of splitSql(await readFile(`migrations/${file}`, "utf8"))) {
          await client.query(statement);
        }
        await client.query("insert into schema_migrations (name) values ($1)", [file]);
        await client.query("commit");
        console.log(`migrate: applied ${file}`);
      } catch (error) {
        await client.query("rollback");
        throw error;
      }
    }
  } finally {
    await client.end();
  }
}
