create table game.wolf_victories (
  account_id bigint not null references game.accounts(id) on delete cascade,
  encounter text not null,
  primary key (account_id, encounter)
);

alter table game.wolf_victories enable row level security;
