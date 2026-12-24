function tier(id, realmId, level, label, [maxHp, maxQi, maxStamina, attack, defense], cultivationQi) {
  return Object.freeze({
    id, realmId, level, label, cultivationQi,
    stats: Object.freeze({maxHp, maxQi, maxStamina, attack, defense})
  });
}

// Máu, Chân khí, Thể lực, Tấn công, Phòng ngự của một Linh căn ở mỗi tầng.
// Luyện Khí có 9 tầng. Mỗi Linh căn tu riêng từng tầng, chỉ số thật do spirit-root-stats.js cộng lại.
const qiRefiningPhases = [
  {label:'Sơ kỳ', firstLevel:1, stats:[
    [100, 60, 100, 10, 3],
    [110, 66, 100, 11, 4],
    [122, 73, 105, 12, 5]
  ]},
  {label:'Trung kỳ', firstLevel:4, stats:[
    [224, 110, 110, 23, 8],
    [248, 121, 115, 25, 9],
    [275, 133, 120, 28, 10]
  ]},
  {label:'Hậu kỳ', firstLevel:7, stats:[
    [560, 209, 130, 56, 16],
    [835, 274, 138, 83, 21],
    [1240, 360, 145, 124, 28]
  ]}
];

// Linh khí cần tích để rời mỗi tầng Luyện Khí của một Linh căn, theo thứ tự tầng 1 đến 9.
const qiRefiningRequirements = [200, 400, 800, 2000, 4000, 8000, 20000, 40000, 80000];

export const qiRefiningMaxLevel = 9;
export const mortalTier = tier('pham-nhan', 'pham-nhan', 0, 'Phàm Nhân', [100, 60, 100, 10, 3], 100);
// Viên Mãn không phải một tầng để tu: nhân vật ở đây khi mọi Linh căn đều tầng 9 và đầy Tu vi.
export const perfectedTier = tier('luyen-khi-vien-man', 'luyen-khi', 10, 'Luyện Khí Viên Mãn', [1240, 360, 145, 124, 28], 200000);

// Trúc Cơ: mọi hành đã nhập vào một Đạo Cơ nên chỉ còn một tầng chung. Mốc 1, 4, 7 là đầu mỗi kỳ, bậc 10 là Đại Viên Mãn, 11 là Giả Đan.
const foundationStats = [
  [2250, 540, 160, 235, 40], [2410, 570, 164, 251, 41], [2580, 600, 168, 269, 43],
  [3040, 675, 172, 317, 46], [3250, 710, 176, 340, 47], [3480, 750, 180, 363, 49],
  [4110, 850, 184, 429, 52], [4390, 890, 188, 459, 54], [4700, 940, 192, 491, 56],
  [5170, 1010, 196, 540, 58], [5950, 1120, 200, 621, 62]
];
const foundationQi = [400000, 500000, 600000, 800000, 1000000, 1200000, 1500000, 1800000, 2200000, 3000000, null];
export const foundationMaxLevel = foundationStats.length;
export const foundationTiers = Object.freeze(foundationStats.map((stats, index) => {
  const level = index + 1;
  const [id, label] = level === 11 ? ['gia-dan', 'Giả Đan'] : level === 10 ? ['truc-co-vien-man', 'Trúc Cơ Đại Viên Mãn']
    : [`truc-co-${level}`, `Trúc Cơ tầng ${level}`];
  return tier(id, 'truc-co', level, label, stats, foundationQi[index]);
}));
export const foundationTier = foundationTiers[0];
export const falseCoreTier = foundationTiers.at(-1);

export const qiRefiningTiers = Object.freeze(qiRefiningPhases.flatMap(({label, firstLevel, stats}) => stats.map((values, index) => {
  const level = firstLevel + index;
  return tier(`luyen-khi-${level}`, 'luyen-khi', level, `Luyện Khí ${label} · tầng ${level}`, values, qiRefiningRequirements[level - 1]);
})));

export const cultivationTiers = Object.freeze([...qiRefiningTiers, perfectedTier, ...foundationTiers]);

// Bản lưu cũ có Luyện Khí tầng 10; nay tầng 9 là tầng cuối.
export const legacyTierIds = Object.freeze({'luyen-khi-10':'luyen-khi-9'});

export function qiRefiningTier(level) {
  return qiRefiningTiers[Math.max(1, Math.min(qiRefiningMaxLevel, level)) - 1];
}
