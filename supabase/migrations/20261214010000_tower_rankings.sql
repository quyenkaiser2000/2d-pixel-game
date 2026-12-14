create table game.tower_scores (
  account_id bigint not null references game.accounts(id) on delete cascade,
  mode text not null check (mode in ('permanent','weekly')),
  period text not null,
  floor integer not null check (floor between 1 and 100),
  elapsed integer not null check (elapsed between 1 and 180000),
  reached_at bigint not null,
  profile text not null,
  primary key (account_id, mode)
);

create index tower_board on game.tower_scores
  (mode, period, floor desc, elapsed, reached_at, account_id);

-- The first clear is a historical snapshot, retained even if the account leaves.
create table game.tower_pioneers (
  floor integer primary key,
  account_id bigint,
  profile text
);

insert into game.tower_pioneers(floor) values (10);
alter table game.tower_scores enable row level security;
alter table game.tower_pioneers enable row level security;
revoke all on table game.tower_scores, game.tower_pioneers from public, anon, authenticated;
