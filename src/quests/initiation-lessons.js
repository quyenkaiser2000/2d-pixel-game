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
  lesson('lesson-jump', 'Vượt bậc đá', 'Bấm nút Nhảy hoặc nhấn Space để thực hiện một cú nhảy.', null, '#jump', true),
  lesson('lesson-craft-supplies', 'Lĩnh nguyên liệu chế tạo', 'Đến Linh Dược Các gặp Lục Uyển. Bấm Nhận nguyên liệu chế tạo để lấy vật tư Tùng Mộc.'),
  lesson('lesson-craft', 'Chế tạo ở xưởng tập', 'Mở Chế tạo, chọn công thức áo giáp Tùng Mộc, bật Tùng Mộc Chi Tủy và thực hiện một lượt Chế phôi với nguyên liệu được cấp.', 'craft'),
  lesson('lesson-enhance-supplies', 'Lĩnh vật liệu rèn', 'Gặp Lục Uyển để nhận Linh Thiết và Linh thạch dùng cho lần rèn đầu.'),
  lesson('lesson-enhance', 'Rèn món đầu tiên', 'Mở Rèn đồ, chọn kiếm tập trong túi rồi bấm Cường hóa bằng vật liệu vừa nhận.', 'enhancement'),
  lesson('lesson-learn', 'Đọc kiếm phổ', 'Mở Kỹ năng, chọn một chiêu của môn phái rồi bấm Học.', 'skills'),
  lesson('lesson-skill', 'Soạn ô kỹ năng', 'Mở Kỹ năng, học một chiêu và gán vào ô trống từ 2 đến 8.', 'skills'),
  lesson('lesson-cast', 'Vận chiêu đã học', 'Bấm ô kỹ năng vừa gán ở thanh kỹ năng hoặc nhấn phím số tương ứng để thi triển một lần.', null, '.hud-hotbar [data-cast-slot]:not([data-cast-slot="1"])'),
  lesson('lesson-bag', 'Sắp xếp hành trang', 'Trong Trang bị, dùng phần Linh thạch Tông Môn cấp để mở thêm ô túi.', 'equipment'),
  lesson('lesson-decompose', 'Thu hồi linh liệu', 'Trong Trang bị, chọn một món tập dư rồi xác nhận Phân rã.', 'equipment'),
  lesson('lesson-sell', 'Gửi bán món tập', 'Chế thêm một món Tùng Mộc bằng Tùng Mộc Chi Tủy, rồi chọn Bán ngay trên bảng thành phẩm.', 'craft'),
  lesson('lesson-cultivation', 'Kiểm tra mạch khí', 'Mở Tu vi để xem tiến độ và điều kiện vận công của cảnh giới.', 'cultivation')
]);

export const initiationLessonIds = initiationLessons.map(({event}) => event);
