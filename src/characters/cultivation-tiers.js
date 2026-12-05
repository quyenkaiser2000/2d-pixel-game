function tier(id, realmId, level, label, [maxHp, maxQi, maxStamina, attack, defense], cultivationQi) {
  return Object.freeze({
    id, realmId, level, label, cultivationQi,
    stats: Object.freeze({maxHp, maxQi, maxStamina, attack, defense})
  });
}

// Máu, Chân khí, Thể lực, Tấn công, Phòng ngự.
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
    [505, 190, 125, 51, 14],
    [560, 209, 130, 56, 16],
    [620, 230, 135, 62, 18],
    [685, 253, 140, 68, 20]
  ]}
];

// Linh khí cần tích để rời mỗi tầng Luyện Khí, theo thứ tự tầng 1 đến 10.
const qiRefiningRequirements = [200, 400, 800, 2000, 4000, 8000, 20000, 40000, 80000, 160000];

export const mortalTier = tier('pham-nhan', 'pham-nhan', 0, 'Phàm Nhân', [100, 60, 100, 10, 3], 100);
export const perfectedTier = tier('luyen-khi-vien-man', 'luyen-khi', 10, 'Luyện Khí Viên Mãn', [1240, 360, 145, 124, 28], 200000);
export const foundationTier = tier('truc-co-1', 'truc-co', 1, 'Trúc Cơ tầng 1', [2250, 540, 160, 235, 40], null);

export const cultivationTiers = Object.freeze([
  ...qiRefiningPhases.flatMap(({label, firstLevel, stats}) => stats.map((values, index) => {
    const level = firstLevel + index;
    return tier(`luyen-khi-${level}`, 'luyen-khi', level, `Luyện Khí ${label} · tầng ${level}`, values, qiRefiningRequirements[level - 1]);
  })),
  perfectedTier,
  foundationTier
]);
