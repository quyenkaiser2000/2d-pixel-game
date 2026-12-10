create table game.loot_action_clock (
  account_id bigint not null references game.accounts(id) on delete cascade,
  source text not null,
  used_at bigint not null,
  primary key(account_id,source)
);

insert into game.loot_action_clock(account_id,source,used_at)
select account_id,source,max(rolled_at) from game.loot_receipts
where source like 'harvest:%' or source like 'collection:%' or source like 'use:%'
group by account_id,source;

delete from game.loot_receipts
where source like 'harvest:%' or source like 'collection:%' or source like 'use:%';

create index loot_receipts_claimed on game.loot_receipts(claimed_at) where claimed_at is not null;
create unique index loot_pvp_pair on game.loot_receipts(event_id)
where source='pvp-victory' and event_id like 'pvp-pair:%';

-- These tables are internal to the game server. The server connects using a database
-- role with access to game.* and BYPASSRLS (for example the standard Supabase postgres role).
-- The browser has no direct database access and no RLS policy is needed for anon/authenticated.
alter table game.loot_action_clock enable row level security;
