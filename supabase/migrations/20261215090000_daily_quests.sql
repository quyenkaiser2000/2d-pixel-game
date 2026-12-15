-- Nhật Vụ Tông Môn: bảng việc hằng ngày, sự kiện tiến độ do máy chủ ghi và Điểm danh tháng.
create table game.daily_boards (
  account_id bigint not null references game.accounts(id) on delete cascade,
  day text not null,
  band integer not null,
  quests text not null,
  claimed text not null default '[]',
  rerolls integer not null default 0,
  settled integer not null default 0,
  primary key (account_id, day)
);

create table game.daily_events (
  account_id bigint not null references game.accounts(id) on delete cascade,
  day text not null,
  event_id text not null,
  kind text not null,
  target text,
  amount integer not null,
  at bigint not null,
  primary key (account_id, day, event_id)
);

create table game.daily_checkins (
  account_id bigint not null references game.accounts(id) on delete cascade,
  month text not null,
  count integer not null,
  last_day text not null,
  primary key (account_id, month)
);

create index daily_events_day on game.daily_events(day);
create index daily_boards_day on game.daily_boards(day);

alter table game.daily_boards enable row level security;
alter table game.daily_events enable row level security;
alter table game.daily_checkins enable row level security;
revoke all on table game.daily_boards, game.daily_events, game.daily_checkins from public, anon, authenticated;
