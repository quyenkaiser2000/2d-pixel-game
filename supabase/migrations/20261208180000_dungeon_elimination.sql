-- Chết trong bí cảnh là mất lượt: không vào lại được lượt đó.
alter table game.dungeon_run_members add column if not exists eliminated_at bigint;
