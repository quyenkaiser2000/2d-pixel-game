create table if not exists game.pet_rankings (
  account_id bigint primary key references game.accounts(id) on delete cascade,
  power bigint not null
);
create index if not exists rankings_pet on game.pet_rankings(power desc,account_id);
alter table game.pet_rankings enable row level security;
revoke all on table game.pet_rankings from public, anon, authenticated;
