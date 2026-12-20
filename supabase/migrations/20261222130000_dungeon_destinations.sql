create table if not exists game.dungeon_destinations (
  party_id text primary key references game.parties(id) on delete cascade,
  dungeon_id text not null
);
alter table game.dungeon_destinations enable row level security;
