create table game.world_boss_state (
  boss_id text primary key,
  life_id text not null,
  hp double precision not null check (hp >= 0),
  respawn_at bigint not null default 0,
  updated_at bigint not null
);

create table game.world_boss_damage (
  boss_id text not null,
  life_id text not null,
  account_id bigint not null references game.accounts(id) on delete cascade,
  damage double precision not null check (damage >= 0),
  primary key (boss_id, life_id, account_id)
);

create index world_boss_damage_account_idx on game.world_boss_damage(account_id);

alter table game.world_boss_state enable row level security;
alter table game.world_boss_damage enable row level security;
