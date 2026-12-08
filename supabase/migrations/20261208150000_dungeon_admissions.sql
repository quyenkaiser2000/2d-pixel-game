create table game.dungeon_admissions (
  account_id bigint not null references game.accounts(id) on delete cascade,
  dungeon_id text not null,
  day text not null,
  used integer not null check (used >= 0),
  admitted_until bigint not null check (admitted_until >= 0),
  primary key (account_id, dungeon_id)
);

alter table game.dungeon_admissions enable row level security;
