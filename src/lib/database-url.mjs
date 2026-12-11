/** Pooled app connections. Neon’s Vercel integration sets POSTGRES_URL, not DATABASE_URL. */
export function pooledDatabaseUrl() {
  return firstSet("DATABASE_URL", "POSTGRES_URL");
}

/** Migrations want a direct connection. Fall back to the pooled URL when that is all we have. */
export function migrationDatabaseUrl() {
  return (
    firstSet("DATABASE_URL_UNPOOLED", "POSTGRES_URL_NON_POOLING") ||
    pooledDatabaseUrl()
  );
}

function firstSet(...names) {
  for (const name of names) {
    const value = process.env[name]?.trim() ?? "";
    if (value !== "") return value;
  }
  return "";
}
