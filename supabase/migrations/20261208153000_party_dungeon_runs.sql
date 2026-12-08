create table game.parties (
  id text primary key,
  leader_id bigint not null references game.accounts(id) on delete cascade
);

create table game.party_members (
  account_id bigint primary key references game.accounts(id) on delete cascade,
  party_id text not null references game.parties(id) on delete cascade,
  ready_until bigint not null default 0
);

create index party_members_party_idx on game.party_members(party_id);

create table game.dungeon_runs (
  id text primary key,
  party_id text references game.parties(id) on delete set null,
  dungeon_id text not null,
  expires_at bigint not null,
  completed_at bigint
);

create index dungeon_runs_party_idx on game.dungeon_runs(party_id);

create table game.dungeon_run_members (
  run_id text not null references game.dungeon_runs(id) on delete cascade,
  account_id bigint not null references game.accounts(id) on delete cascade,
  x integer,
  y integer,
  check ((x is null) = (y is null)),
  primary key (run_id, account_id)
);

create index dungeon_run_members_account_idx on game.dungeon_run_members(account_id);

alter table game.parties enable row level security;
alter table game.party_members enable row level security;
alter table game.dungeon_runs enable row level security;
alter table game.dungeon_run_members enable row level security;
