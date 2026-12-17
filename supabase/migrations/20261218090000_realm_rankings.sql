
create table if not exists game.realm_rankings (
  account_id bigint primary key references game.accounts(id) on delete cascade,
  power bigint not null, stage bigint not null
);
create index if not exists rankings_power on game.realm_rankings(power desc,stage desc,account_id);
create index if not exists rankings_stage on game.realm_rankings(stage desc,power desc,account_id);

alter table game.realm_rankings enable row level security;
revoke all on table game.realm_rankings from public, anon, authenticated;
