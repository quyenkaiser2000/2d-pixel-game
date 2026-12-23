-- Danh hiệu của tuyệt học Kiếm Vực. public_equip = false: chỉ người đạt bậc Thượng mới trưng bày được, máy chủ kiểm.
insert into game.achievements (id, name, rarity, display_order, public_equip) values
  ('truyen-nhan-kiem-vuc','Truyền Nhân Kiếm Vực','mythic',7,false)
on conflict (id) do nothing;
