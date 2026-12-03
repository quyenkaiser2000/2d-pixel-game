-- Dữ liệu game nằm trong schema riêng "game", không mở qua REST API của Supabase.
-- Chỉ server game (kết nối Postgres trực tiếp) đọc/ghi.
create schema if not exists game;
revoke all on schema game from public, anon, authenticated;

create table game.accounts (
  id bigint generated always as identity primary key,
  username text not null unique,
  salt text not null,
  password_hash text not null,
  created_at timestamptz not null default now()
);
create table game.sessions (
  account_id bigint primary key references game.accounts(id) on delete cascade,
  hash text not null unique,
  expires bigint not null
);
create table game.characters (
  account_id bigint primary key references game.accounts(id) on delete cascade,
  revision integer not null,
  tier text not null,
  cultivation double precision not null,
  breakthroughs integer not null,
  pills integer not null,
  spirit_stones bigint not null,
  map text,
  x double precision,
  y double precision,
  updated_at timestamptz not null default now()
);
create table game.inventory (
  account_id bigint not null references game.characters(account_id) on delete cascade,
  material text not null,
  quantity integer not null,
  primary key (account_id, material)
);
create table game.equipment (
  ord bigint generated always as identity,
  account_id bigint not null references game.characters(account_id) on delete cascade,
  item text not null,
  enhancement integer not null,
  slot text,
  primary key (account_id, item),
  unique (account_id, slot)
);
create table game.skills (
  ord bigint generated always as identity,
  account_id bigint not null references game.characters(account_id) on delete cascade,
  skill text not null,
  slot integer,
  primary key (account_id, skill),
  unique (account_id, slot)
);
create table game.quest_progress (
  ord bigint generated always as identity,
  account_id bigint not null references game.characters(account_id) on delete cascade,
  map text not null,
  objective text not null,
  primary key (account_id, map, objective)
);
create index sessions_expires_idx on game.sessions (expires);

alter table game.accounts enable row level security;
alter table game.sessions enable row level security;
alter table game.characters enable row level security;
alter table game.inventory enable row level security;
alter table game.equipment enable row level security;
alter table game.skills enable row level security;
alter table game.quest_progress enable row level security;
revoke all on all tables in schema game from public, anon, authenticated;
