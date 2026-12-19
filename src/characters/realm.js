// Thứ tự riêng của cảnh giới, vì Trúc Cơ cũng có level = 1.
export const realmLevel = tier => tier?.realmId === 'truc-co' ? 11 : tier?.level ?? 0;
export const milestones = [
  'Nhập môn · Thức tỉnh Linh căn',
  'Vận khí · Tu luyện, rèn đồ, luyện đan và mở thêm Linh căn',
  'Dưỡng khí · Hồi Chân khí +5% · Cường hóa, phân giải và Nhật vụ',
  'Tụ khí · Thông Thiên Tháp',
  'Khai thông kinh mạch · Hồi Chân khí +20% · Linh thú và võ kỹ Trung kỳ',
  'Thông mạch · Sát thương trực tiếp +5% · Tổ đội và Bí cảnh',
  'Điều khiển linh lực · Pháp bảo',
  'Linh lực hộ thể · Giảm 8% sát thương · Pháp Khí, Boss thế giới và võ kỹ Hậu kỳ',
  'Cộng hưởng Linh căn · Tăng 10% thiên phú · Tinh luyện',
  'Linh lực cực hạn · Luyện Trúc Cơ Đan',
  'Linh khí hội tụ · Đột phá tại Linh Trì',
  'Trúc Cơ 1 · Uy áp đẩy lùi quái thường · Ngự kiếm qua sông và ốc đảo'
];
export const featureLevels = Object.freeze({
  skills:1, errands:1, achievements:1, appearance:1, hunts:1, rewards:1, exchange:1,
  'root-unlock':1, enhancement:2, decompose:2, daily:2, tower:3, mounts:4,
  dungeons:5, artifacts:6, flightGear:7, 'world-boss':7, refine:8, 'foundation-pill':9
});
export function realmAllows(player, feature) {
  const minimum = featureLevels[feature];
  if (!minimum || realmLevel(player?.tier) >= minimum) return true;
  const state = player?.journeys?.realm;
  if (state) return state.kept?.includes(feature) ?? false;
  return !player?.journeys?.['chuong-1']?.flags?.includes('guided-start');
}
