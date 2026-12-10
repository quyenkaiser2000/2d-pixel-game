create table game.loot_receipts (
  account_id bigint not null references game.accounts(id) on delete cascade,
  event_id text not null,
  source text not null,
  window_key text not null,
  rolled_at bigint not null,
  claimed_at bigint,
  gifts text not null,
  primary key(account_id,event_id)
);

create index loot_receipts_window on game.loot_receipts(account_id,source,window_key);
alter table game.loot_receipts enable row level security;
