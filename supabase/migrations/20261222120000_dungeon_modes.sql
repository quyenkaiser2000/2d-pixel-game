create table if not exists game.dungeon_choices (
  party_id text primary key references game.parties(id) on delete cascade,
  mode integer not null check(mode between 0 and 2)
);
create table if not exists game.dungeon_rules (
  run_id text primary key references game.dungeon_runs(id) on delete cascade,
  mode integer not null check(mode between 0 and 2),
  revives integer not null check(revives>=0),
  team_size integer not null check(team_size between 1 and 3)
);
create table if not exists game.dungeon_clears (
  account_id bigint not null references game.accounts(id) on delete cascade,
  dungeon_id text not null,
  mode integer not null check(mode between 0 and 2),
  primary key(account_id,dungeon_id,mode)
);
alter table game.dungeon_choices enable row level security;
alter table game.dungeon_rules enable row level security;
alter table game.dungeon_clears enable row level security;
