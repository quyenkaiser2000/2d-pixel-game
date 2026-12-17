create table if not exists game.mail_reads (
 account_id bigint not null references game.accounts(id) on delete cascade,
 event_id text not null references game.market_log(id) on delete cascade,
 primary key(account_id,event_id)
);
alter table game.mail_reads enable row level security;
revoke all on table game.mail_reads from public,anon,authenticated;
