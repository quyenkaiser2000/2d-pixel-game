// Giọt sương Linh Trì nằm ngay mép nước phía nam, đúng lối người chơi bước xuống hồ.
// Nếu điểm thu thập chiếm phím E, người chơi không mở được Tu Vi bằng E, và bài
// "Tiến lên Luyện Khí tầng 1" bị kẹt khi điểm đang hồi lại.
export const retreatLessonStep = 'lesson-retreat-practice';

// points: các điểm tương tác ở gần. Trả về những điểm còn giữ, và việc của chính Linh Trì
// (xuống nước hoặc mở Tu Vi) để đặt đầu danh sách chọn khi còn điểm nào khác.
export function retreatInteraction({points, inWater, lessonStep}) {
  // Trong bài nhập môn, phím E chỉ dùng cho việc xuống nước và mở Tu Vi như mũi tên hướng dẫn.
  const kept = lessonStep === retreatLessonStep ? points.filter(site => !site.gifts) : points;
  return {points:kept, seat:{label:inWater ? 'Mở Tu Vi' : 'Xuống Linh Trì'}};
}
