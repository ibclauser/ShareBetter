import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

const oldSchema = `
create table if not exists profiles (
  id text primary key,
  email text not null default '',
  display_name text not null,
  avatar_url text not null default '',
  created_at timestamptz not null default now()
);
create table if not exists pairs (
  id uuid primary key default gen_random_uuid(),
  user1_id text not null references profiles(id),
  user2_id text not null references profiles(id),
  created_at timestamptz not null default now(),
  unique (user1_id, user2_id)
);
create table if not exists categories (
  id uuid primary key default gen_random_uuid(),
  pair_id uuid not null references pairs(id) on delete cascade,
  name text not null,
  created_by text not null references profiles(id),
  position int not null default 0,
  created_at timestamptz not null default now()
);
create table if not exists shared_items (
  id uuid primary key default gen_random_uuid(),
  pair_id uuid references pairs(id) on delete cascade,
  sender_id text not null references profiles(id),
  recipient_id text references profiles(id),
  url text not null,
  title text not null default '',
  source_app text not null default 'link',
  category_id uuid references categories(id) on delete set null,
  priority text not null check (priority in ('low', 'medium', 'high', 'now')),
  status text not null default 'pending' check (status in ('pending', 'done')),
  mode text not null default 'share' check (mode in ('share', 'save')),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);
`;

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const v1 = await readFile(new URL("../migrations/002_v1.sql", import.meta.url), "utf8");
const fresh = await readFile(new URL("../migrations/001_init.sql", import.meta.url), "utf8");

{
  const db = new PGlite();
  await db.exec(oldSchema);
  await db.exec(
    `insert into profiles (id, email, display_name) values
      ('u1', 'a@example.com', 'A'),
      ('u2', 'b@example.com', 'B')`,
  );
  await db.exec(
    `insert into shared_items (sender_id, recipient_id, url, priority)
     values ('u1', 'u2', 'https://example.com/old', 'now')`,
  );
  await db.exec(v1);
  await db.exec(v1);
  const items = await db.query(
    "select priority, thumbnail_url, original_sender_id from shared_items",
  );
  assert(items.rows[0].priority === "immediate", "now should become immediate");
  assert(items.rows[0].thumbnail_url === "", "thumbnail default");
  assert(items.rows[0].original_sender_id === "u1", "original sender backfill");
  const tables = await db.query(
    "select tablename from pg_tables where schemaname = 'public'",
  );
  const names = new Set(tables.rows.map((row) => row.tablename));
  for (const name of ["login_codes", "sessions", "invites", "push_subscriptions"]) {
    assert(names.has(name), `missing table ${name}`);
  }
  const phone = await db.query(
    "select phone from profiles where id = 'u1'",
  );
  assert(phone.rows[0].phone === "", "phone column");
  let rejected = false;
  try {
    await db.exec(
      `insert into shared_items (sender_id, url, priority)
       values ('u1', 'https://example.com/bad', 'now')`,
    );
  } catch {
    rejected = true;
  }
  assert(rejected, "priority now should be rejected after migration");
  await db.exec(
    `insert into shared_items (sender_id, url, priority)
     values ('u1', 'https://example.com/ok', 'immediate')`,
  );
}

{
  const db = new PGlite();
  await db.exec(fresh);
  await db.exec(v1);
  await db.exec(fresh);
  await db.exec(v1);
  await db.exec(
    `insert into profiles (id, display_name, email) values ('u1', 'A', 'a@example.com')`,
  );
  await db.exec(
    `insert into login_codes (email, code_hash, token_hash, expires_at)
     values ('a@example.com', 'h', 't', now() + interval '15 minutes')`,
  );
  await db.exec(
    `insert into sessions (token_hash, profile_id, expires_at)
     values ('s', 'u1', now() + interval '30 days')`,
  );
  await db.exec(
    `insert into invites (code, created_by, expires_at)
     values ('ABCDEF', 'u1', now() + interval '7 days')`,
  );
  await db.exec(
    `insert into shared_items (sender_id, url, priority, thumbnail_url, original_sender_id)
     values ('u1', 'https://example.com/new', 'low', 'https://example.com/t.jpg', 'u1')`,
  );
}

console.log("migration checks passed");
