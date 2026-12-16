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
export const foundationTier = tier('truc-co-1', 'truc-co', 1, 'Trúc Cơ tầng 1', [2250, 540, 160, 235, 40], null);

export const qiRefiningTiers = Object.freeze(qiRefiningPhases.flatMap(({label, firstLevel, stats}) => stats.map((values, index) => {
  const level = firstLevel + index;
  return tier(`luyen-khi-${level}`, 'luyen-khi', level, `Luyện Khí ${label} · tầng ${level}`, values, qiRefiningRequirements[level - 1]);
})));

export const cultivationTiers = Object.freeze([...qiRefiningTiers, perfectedTier, foundationTier]);

// Bản lưu cũ có Luyện Khí tầng 10; nay tầng 9 là tầng cuối.
export const legacyTierIds = Object.freeze({'luyen-khi-10':'luyen-khi-9'});

export function qiRefiningTier(level) {
  return qiRefiningTiers[Math.max(1, Math.min(qiRefiningMaxLevel, level)) - 1];
}
