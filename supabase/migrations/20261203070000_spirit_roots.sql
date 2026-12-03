create table game.spirit_roots (
  account_id bigint not null references game.characters(account_id) on delete cascade,
  root_id text not null,
  ord smallint not null check (ord > 0),
  primary key (account_id, root_id),
  unique (account_id, ord)
);

alter table game.spirit_roots enable row level security;
revoke all on table game.spirit_roots from public, anon, authenticated;
