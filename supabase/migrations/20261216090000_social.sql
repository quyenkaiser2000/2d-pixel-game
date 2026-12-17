
create table if not exists game.social_links (
  owner bigint not null references game.accounts(id) on delete cascade,
  peer bigint not null references game.accounts(id) on delete cascade,
  kind text not null check(kind in ('invite','friend','block')),
  primary key(owner,peer), check(owner<>peer)
);
create index if not exists social_peer on game.social_links(peer);
create table if not exists game.social_log (
  id bigint generated always as identity primary key,
  inbox bigint not null,
  body text not null
);
create index if not exists social_recent on game.social_log(inbox,id);

alter table game.social_links enable row level security;
alter table game.social_log enable row level security;
revoke all on table game.social_links, game.social_log from public, anon, authenticated;
