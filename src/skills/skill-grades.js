// Phẩm giai công pháp và thang tu vi. Dùng chung cho trình duyệt, cây kỹ năng và máy chủ.
// Không có luật "mỗi cảnh giới một giai": mỗi bí kíp tự có ngưỡng thử và mốc ngộ riêng (xem comprehension.js).

export const gradeRanks = Object.freeze(['Hạ phẩm', 'Trung phẩm', 'Thượng phẩm']);

// stones: linh thạch mỗi lần Tham Ngộ theo Hạ, Trung, Thượng phẩm.
const grade = (id, name, color, stones) => Object.freeze({id, name, color, stones:Object.freeze(stones)});
export const skillGrades = Object.freeze([
  grade('hoang', 'Hoàng giai', '#d8b36a', [3, 5, 8]),
  grade('huyen', 'Huyền giai', '#a98be6', [15, 22, 30]),
  grade('dia', 'Địa giai', '#7cc47a', [60, 90, 130]),
  grade('thien', 'Thiên giai', '#6fb2f0', [300, 450, 650]),
  grade('tien', 'Tiên giai', '#9ff0e0', [1500, 2200, 3200]),
  grade('than', 'Thần giai', '#ffd36b', [8000, 12000, 18000])
]);
const gradeIndex = new Map(skillGrades.map(({id}, index) => [id, index]));
export const getSkillGrade = id => skillGrades[gradeIndex.get(id)];
export const gradeOrder = id => gradeIndex.get(id);

export function skillRank(gradeId, rank) {
  const info = getSkillGrade(gradeId);
  if (!info || ![1, 2, 3].includes(rank)) throw new Error(`Phẩm cấp không hợp lệ: ${gradeId} ${rank}`);
  return Object.freeze({grade:gradeId, rank, label:`${info.name} ${gradeRanks[rank - 1]}`,
    short:`${info.name.replace(' giai', '')} ${gradeRanks[rank - 1].replace(' phẩm', '')}`,
    color:info.color, stones:info.stones[rank - 1], order:gradeIndex.get(gradeId) * 3 + rank});
}

// Mỗi cảnh giới có tầng 1–9 và Viên Mãn (10). Điểm tu vi = điểm gốc của cảnh giới + tầng.
const realm = (id, name, world, base, open) => Object.freeze({id, name, world, base, open});
export const realmLadder = Object.freeze([
  realm('luyen-khi', 'Luyện Khí', 'Phàm giới', 0, true),
  realm('truc-co', 'Trúc Cơ', 'Phàm giới', 10, false),
  realm('kim-dan', 'Kim Đan', 'Phàm giới', 20, false),
  realm('nguyen-anh', 'Nguyên Anh', 'Phàm giới', 30, false),
  realm('hoa-than', 'Hóa Thần', 'Linh giới', 40, false),
  realm('luyen-hu', 'Luyện Hư', 'Linh giới', 50, false),
  realm('hop-the', 'Hợp Thể', 'Linh giới', 60, false),
  realm('dai-thua', 'Đại Thừa', 'Linh giới', 70, false),
  realm('do-kiep', 'Độ Kiếp', 'Linh giới', 80, false),
  realm('chan-tien', 'Chân Tiên', 'Tiên giới', 90, false)
]);
const realmById = new Map(realmLadder.map(item => [item.id, item]));

export function cultivationPoints(tier) {
  if (!tier || tier.realmId === 'pham-nhan') return 0;
  const info = realmById.get(tier.realmId);
  return info ? info.base + Math.max(0, Math.min(10, tier.level ?? 0)) : 0;
}

// Tên cảnh giới ứng với một mốc điểm, để hiện điều kiện. 0 là Phàm Nhân.
export function pointsLabel(points) {
  if (points <= 0) return 'Phàm Nhân';
  const info = [...realmLadder].reverse().find(item => points > item.base) ?? realmLadder[0];
  const level = points - info.base;
  return level >= 10 ? `${info.name} ${info.id === 'truc-co' ? 'Đại ' : ''}Viên Mãn` : `${info.name} tầng ${level}`;
}
