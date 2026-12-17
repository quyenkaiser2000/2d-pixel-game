
create table if not exists game.chat_reports (
  reporter bigint not null references game.accounts(id) on delete cascade,
  message_key text not null, sender bigint not null references game.accounts(id) on delete cascade,
  reason text not null, evidence text not null, sent_at bigint not null,
  reviewer bigint, decision text, reviewed_at bigint,
  primary key(reporter,message_key)
);
create index if not exists chat_review on game.chat_reports(decision,sent_at);
create table if not exists game.chat_mutes (
  account_id bigint primary key references game.accounts(id) on delete cascade,
  until_ms bigint not null, reviewer bigint not null
);
alter table game.chat_reports enable row level security;
alter table game.chat_mutes enable row level security;
revoke all on table game.chat_reports, game.chat_mutes from public, anon, authenticated;
