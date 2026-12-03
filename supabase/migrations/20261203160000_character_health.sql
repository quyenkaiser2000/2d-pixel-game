-- Current health is written by the game server independently of progress revisions.
create table game.character_health (
  account_id bigint primary key references game.accounts(id) on delete cascade,
  hp double precision not null check (hp >= 0 and hp < 'Infinity'::double precision),
  dead_until bigint not null check (dead_until >= 0),
  hurt_at bigint not null check (hurt_at >= 0),
  last_combat_at bigint not null check (last_combat_at >= 0)
);

alter table game.character_health enable row level security;
revoke all on table game.character_health from public, anon, authenticated;
