create table if not exists profiles (
  id text primary key,
  email text not null default '',
  phone text not null default '',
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
  pair_id uuid references pairs(id) on delete cascade,
  owner_id text references profiles(id),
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
  original_sender_id text references profiles(id),
  url text not null,
  title text not null default '',
  thumbnail_url text not null default '',
  source_app text not null default 'link',
  category_id uuid references categories(id) on delete set null,
  priority text not null,
  status text not null default 'pending' check (status in ('pending', 'done')),
  mode text not null default 'share' check (mode in ('share', 'save')),
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  constraint shared_items_priority_check check (
    priority in ('immediate', 'high', 'medium', 'low')
  )
);

create index if not exists shared_items_recipient_status_idx
  on shared_items (recipient_id, status, created_at desc);

create index if not exists shared_items_sender_save_idx
  on shared_items (sender_id, mode, status, created_at desc);

create index if not exists categories_pair_position_idx
  on categories (pair_id, position);
