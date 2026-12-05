create table if not exists game.play_sessions (
  account_id bigint primary key references game.accounts(id) on delete cascade,
  state jsonb not null
);
alter table game.play_sessions enable row level security;
revoke all on game.play_sessions from public, anon, authenticated;
