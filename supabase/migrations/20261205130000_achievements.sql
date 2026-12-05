create table game.achievements (
  id text primary key,
  name text not null,
  rarity text not null check (rarity in ('common','rare','epic','legendary','mythic','limited')),
  display_order integer not null,
  public_equip boolean not null default false
);
create table game.character_achievements (
  account_id bigint primary key references game.accounts(id) on delete cascade,
  achievement_id text not null references game.achievements(id)
);
alter table game.achievements enable row level security;
alter table game.character_achievements enable row level security;

insert into game.achievements (id, name, rarity, display_order, public_equip) values
  ('van-kiem-tan-tu', 'Vấn Kiếm Tân Tú', 'common', 1, true),
  ('tram-yeu-kiem-khach', 'Trảm Yêu Kiếm Khách', 'rare', 2, true),
  ('do-kiep-tien-ton', 'Độ Kiếp Tiên Tôn', 'epic', 3, true),
  ('phuong-hoa-chien-than', 'Phượng Hỏa Chiến Thần', 'legendary', 4, true),
  ('song-long-chi-ton', 'Song Long Chí Tôn', 'mythic', 5, true),
  ('nguyet-ha-kinh-hong', 'Nguyệt Hạ Kinh Hồng', 'limited', 6, true);
