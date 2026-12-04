create table game.character_appearances (
  account_id bigint primary key references game.accounts(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 24),
  appearance text not null check (appearance in ('male', 'female')),
  skin text not null default 'default' check (skin = 'default' or (appearance = 'female' and skin = 'nguyet-hoa'))
);

alter table game.character_appearances enable row level security;
revoke all on table game.character_appearances from public, anon, authenticated;
