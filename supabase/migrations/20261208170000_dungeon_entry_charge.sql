-- Lượt bí cảnh chỉ bị trừ khi người chơi thật sự bước vào.
alter table game.dungeon_run_members add column if not exists entered_at bigint;
