-- Password accounts. Idempotent: PGlite re-runs this file, and Postgres runs it once.

create table if not exists password_credentials (
  profile_id text primary key references profiles(id) on delete cascade,
  password_hash text not null,
  created_at timestamptz not null default now()
);
