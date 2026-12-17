-- Optional note on a share. Idempotent: PGlite re-runs this file, and Postgres runs it once.

alter table shared_items add column if not exists note text not null default '';
