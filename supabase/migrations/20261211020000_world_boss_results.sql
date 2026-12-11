create table game.world_boss_results (
  boss_id text primary key,
  life_id text not null,
  defeated_at bigint not null,
  entries text not null
);

alter table game.world_boss_results enable row level security;
revoke all on table game.world_boss_results from public, anon, authenticated;
