-- V1 upgrade. Idempotent: PGlite re-runs every migration on startup,
-- and Postgres applies this file once. Both paths must succeed.

alter table profiles add column if not exists phone text not null default '';

alter table categories add column if not exists owner_id text;
alter table categories alter column pair_id drop not null;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'categories_owner_id_fkey'
  ) then
    alter table categories
      add constraint categories_owner_id_fkey
      foreign key (owner_id) references profiles(id);
  end if;
end $$;

alter table shared_items add column if not exists thumbnail_url text not null default '';
alter table shared_items add column if not exists original_sender_id text;

-- Drop whatever priority check is installed (the original allowed 'now'),
-- rewrite stored values, then install the V1 check. Re-running is safe.
do $$
declare
  constraint_name text;
begin
  for constraint_name in
    select c.conname
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    where t.relname = 'shared_items'
      and c.contype = 'c'
      and pg_get_constraintdef(c.oid) ilike '%priority%'
  loop
    execute format('alter table shared_items drop constraint %I', constraint_name);
  end loop;
end $$;

update shared_items set priority = 'immediate' where priority = 'now';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'shared_items_priority_check'
  ) then
    alter table shared_items
      add constraint shared_items_priority_check
      check (priority in ('immediate', 'high', 'medium', 'low'));
  end if;
end $$;

update shared_items
set original_sender_id = sender_id
where original_sender_id is null;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'shared_items_original_sender_id_fkey'
  ) then
    alter table shared_items
      add constraint shared_items_original_sender_id_fkey
      foreign key (original_sender_id) references profiles(id);
  end if;
end $$;

create table if not exists login_codes (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  code_hash text not null,
  token_hash text not null unique,
  display_name text not null default '',
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  consumed_at timestamptz
);

create index if not exists login_codes_email_idx
  on login_codes (email, created_at desc);

create table if not exists sessions (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  profile_id text not null references profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create index if not exists sessions_profile_idx on sessions (profile_id);

create table if not exists invites (
  code text primary key,
  created_by text not null references profiles(id),
  accepted_by text references profiles(id),
  pair_id uuid references pairs(id),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  accepted_at timestamptz
);

create table if not exists push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  profile_id text not null references profiles(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

create unique index if not exists profiles_email_unique_idx
  on profiles (lower(email))
  where email <> '';
