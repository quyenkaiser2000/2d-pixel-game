
create table if not exists game.market_locks (
 account_id bigint primary key references game.accounts(id) on delete cascade, items text not null
);
create table if not exists game.market_lots (
 id text primary key, seller bigint not null references game.accounts(id) on delete cascade,
 item text not null, remaining bigint not null check(remaining>=0), price bigint not null check(price>0),
 expires bigint not null, gross bigint not null default 0, payout bigint not null default 0 check(payout>=0)
);
create index if not exists market_seller on game.market_lots(seller);
create index if not exists market_active on game.market_lots(expires,item) where remaining>0;
create table if not exists game.market_log (
 id text primary key, actor bigint not null, peer bigint not null, action text not null,
 lot text not null, item text not null, amount bigint not null, stones bigint not null, tax bigint not null,
 at_ms bigint not null, flag text not null
);
create index if not exists market_lot_log on game.market_log(lot);
create index if not exists market_actor on game.market_log(actor,at_ms);
create index if not exists market_peer on game.market_log(peer,at_ms);
alter table game.market_lots enable row level security;
revoke all on table game.market_lots from public,anon,authenticated;
alter table game.market_locks enable row level security;
revoke all on table game.market_locks from public,anon,authenticated;
alter table game.market_log enable row level security;
revoke all on table game.market_log from public,anon,authenticated;
