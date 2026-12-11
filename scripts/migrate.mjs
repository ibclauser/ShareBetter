import { applyMigrations } from "../src/lib/apply-migrations.mjs";
import { migrationDatabaseUrl } from "../src/lib/database-url.mjs";

const url = migrationDatabaseUrl();
if (url === "") {
  console.log("migrate: nothing to do");
  process.exit(0);
}
await applyMigrations(url);
