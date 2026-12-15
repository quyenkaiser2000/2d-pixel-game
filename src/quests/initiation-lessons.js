const lesson = (event, title, objective, page, hint, atYard = false) => Object.freeze({
  step:event, event, title, objective, map:'tong-mon', page, hint, atYard
});

export const channelRootLesson = lesson('lesson-channel-root', 'Chọn hệ dẫn khí',
  'Mở Linh Căn, đọc thông tin một hệ đã thức tỉnh rồi chọn hệ đó để dẫn khí khi vận công.', 'spirit-roots');
export const mapYardLesson = lesson('lesson-map-yard', 'Tìm đường tới Sân Kiếm',
  'Mở Bản đồ, chọn Sân Kiếm ở Vấn Kiếm Phong rồi theo đường đến gặp Hứa An.', 'map');
export const armorDefenseLesson = lesson('lesson-armor-defense', 'Kiểm tra Phòng ngự',
  'Mở Nhân vật để so sánh Phòng ngự khi có và khi tháo chiếc áo giáp vừa rèn.', 'character');

export const initiationLessons = Object.freeze([
  channelRootLesson, mapYardLesson,
  lesson('lesson-receive-sword', 'Nhận kiếm tập', 'Gặp Kiếm sư Hứa An tại Sân Kiếm và bấm Nhận kiếm tập.'),
  lesson('lesson-equip', 'Trang bị kiếm tập', 'Chọn kiếm tập trong Túi đồ rồi bấm Mặc để cầm kiếm.', 'equipment'),
  lesson('lesson-sword', 'Ba thức liên hoàn', 'Bấm vào nhiệm vụ này để tự đi tới trước cọc gỗ. Tới nơi, nhấn nhanh 1 hoặc J ba lần liên tiếp để nối Kiếm Khí. Nhát thứ ba phải chạm cọc.', null, '[data-cast-slot="1"]', true),
  lesson('lesson-dash', 'Lướt qua sân gỗ', 'Dùng Shift lướt ngang sân. Lướt giúp thoát khỏi đường đánh của quái.', null, '#dash', true),
  lesson('lesson-jump', 'Vượt bậc đá', 'Bấm nút Nhảy hoặc nhấn Space để thực hiện một cú nhảy.', null, '#jump', true)
]);

export const trainingForgeRecipe = 'hoang-tung-moc-armor';

export const forgeLessons = Object.freeze([
  lesson('lesson-smith-supplies', 'Gặp thợ rèn', 'Đến Xưởng rèn ở Vấn Kiếm Phong. Gặp thợ rèn Tần Thiết để nhận nguyên liệu.', null),
  lesson('lesson-craft', 'Rèn áo giáp đầu tiên', 'Mở Chế tạo, chọn Áo giáp Tùng Mộc, bật Tùng Mộc Chi Tủy rồi bấm Chế phôi.', 'craft'),
  lesson('lesson-wear-forged', 'Mặc áo giáp vừa rèn', 'Mở Trang bị, chọn đúng áo giáp vừa rèn trong túi rồi bấm Mặc.', 'equipment'),
  armorDefenseLesson
]);

export const initiationLessonIds = [...initiationLessons, ...forgeLessons].map(({event}) => event);
