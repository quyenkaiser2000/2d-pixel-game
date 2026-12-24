import {cultivationTiers} from './cultivation-tiers.js';

// Thứ tự riêng của cảnh giới, vì Trúc Cơ cũng có level = 1. Trúc Cơ tầng n = 10 + n, Đại Viên Mãn 20, Giả Đan 21.
export const realmLevel = tier => tier?.realmId === 'truc-co' ? 10 + tier.level : tier?.level ?? 0;
export const foundationRealmLevel = 11;
export const maxRealmLevel = realmLevel(cultivationTiers.at(-1));
// Người chơi khác chỉ gửi tên cảnh giới, nên suy thứ tự ngược từ tên.
const levelsByLabel = new Map(cultivationTiers.map(tier => [tier.label, realmLevel(tier)]));
export const realmLevelOf = label => levelsByLabel.get(label) ?? 0;
// Các mốc có nghi thức lớn và lời báo riêng.
export const milestoneLevels = Object.freeze([4, 7, 10, 11, 14, 17, 20, 21]);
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
  'Trúc Cơ 1 · Uy áp đẩy lùi quái thường · Đạo Cơ, Đạo Văn và nâng bậc Linh căn',
  'Trúc Cơ 2 · Khắc thêm một Đạo Văn',
  'Trúc Cơ 3 · Đủ ba Đạo Văn, mở được nội tại đầu tiên',
  'Trúc Cơ Trung kỳ · Trang bị Táng Kiếm, Linh căn bậc Thượng',
  'Trúc Cơ 5 · Khắc thêm một Đạo Văn',
  'Trúc Cơ 6 · Đủ sáu Đạo Văn, mở được nội tại bậc hai',
  'Trúc Cơ Hậu kỳ · Trang bị Hỗn Nguyên, Linh căn bậc Cực, võ kỹ Nhất Kiếm Khai Thiên',
  'Trúc Cơ 8 · Khắc thêm một Đạo Văn',
  'Trúc Cơ 9 · Đủ chín Đạo Văn, mở được nội tại bậc ba',
  'Trúc Cơ Đại Viên Mãn · Linh căn bậc Thiên, chuẩn bị ngưng Giả Đan',
  'Giả Đan · Nửa bước Kim Đan'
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
