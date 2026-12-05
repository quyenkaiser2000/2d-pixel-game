const lesson = (event, title, objective, page, hint, atYard = false) => Object.freeze({
  step:event, event, title, objective, map:'tong-mon', page, hint, atYard
});

export const initiationLessons = Object.freeze([
  lesson('lesson-character', 'Khai hồ sơ đệ tử', 'Mở Nhân vật và đối chiếu cảnh giới Phàm Nhân của mình.', 'character'),
  lesson('lesson-appearance', 'Thử đạo phục', 'Trong Nhân vật, mở Ngoại trang rồi bấm một mẫu để thử đạo phục.', 'appearance'),
  lesson('lesson-roots', 'Nhận biết linh căn', 'Bấm Linh căn để xem hệ vừa thức tỉnh của mình.', 'spirit-roots'),
  lesson('lesson-journal', 'Ghi sổ nhập môn', 'Mở Sổ nhiệm vụ rồi chọn bộ lọc Chính để xem các việc của Tông Môn.', 'quests'),
  lesson('lesson-map', 'Tìm đường tới sân kiếm', 'Mở Bản đồ. Bấm dấu Sân Kiếm để tự chạy tới gặp Kiếm sư Hứa An.', 'map'),
  lesson('lesson-receive-sword', 'Nhận kiếm tập', 'Gặp Kiếm sư Hứa An tại Sân Kiếm và bấm Nhận kiếm tập.'),
  lesson('lesson-view-equipment', 'Xem kiếm trong túi', 'Mở Trang bị rồi chọn cây kiếm Hứa An vừa cấp.', 'equipment'),
  lesson('lesson-equip', 'Trang bị kiếm tập', 'Chọn kiếm tập trong Túi đồ rồi bấm Mặc để cầm kiếm.', 'equipment'),
  lesson('lesson-sword', 'Ba thức liên hoàn', 'Đến sân của Hứa An. Bấm ô 1 Kiếm Khí ba lần liên tiếp để nối Hoành Trảm → Nghịch Vũ → Xuyên Tuyết.', null, '[data-cast-slot="1"]', true),
  lesson('lesson-dash', 'Lướt qua sân gỗ', 'Bấm nút Lướt hoặc nhấn Shift để lướt thật một lượt.', null, '#dash', true),
  lesson('lesson-jump', 'Vượt bậc đá', 'Bấm nút Nhảy hoặc nhấn Space để thực hiện một cú nhảy.', null, '#jump', true)
]);

export const trainingForgeRecipe = 'hoang-tung-moc-armor';

export const forgeLessons = Object.freeze([
  lesson('lesson-smith-supplies', 'Gặp thợ rèn', 'Đến Xưởng rèn ở Vấn Kiếm Phong. Gặp thợ rèn Tần Thiết để nhận nguyên liệu.', null),
  lesson('lesson-craft', 'Rèn áo giáp đầu tiên', 'Mở Chế tạo, chọn Áo giáp Tùng Mộc, bật Tùng Mộc Chi Tủy rồi bấm Chế phôi.', 'craft'),
  lesson('lesson-wear-forged', 'Mặc áo giáp vừa rèn', 'Mở Trang bị, chọn đúng áo giáp vừa rèn trong túi rồi bấm Mặc.', 'equipment')
]);

export const initiationLessonIds = [...initiationLessons, ...forgeLessons].map(({event}) => event);
