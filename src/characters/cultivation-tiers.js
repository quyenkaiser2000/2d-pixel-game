function tier(id, realmId, level, label, [maxHp, maxQi, maxStamina, attack, defense]) {
  return Object.freeze({
    id, realmId, level, label,
    stats: Object.freeze({maxHp, maxQi, maxStamina, attack, defense})
  });
}

// Máu, Chân khí, Thể lực, Tấn công, Phòng ngự.
const qiRefiningPhases = [
  {label:'Sơ kỳ', firstLevel:1, stats:[
    [100, 60, 100, 100, 0],
    [109, 66, 100, 110, 2],
    [120, 73, 105, 121, 4]
  ]},
  {label:'Trung kỳ', firstLevel:4, stats:[
    [280, 120, 110, 230, 14],
    [310, 130, 115, 250, 17],
    [345, 142, 120, 275, 20]
  ]},
  {label:'Hậu kỳ', firstLevel:7, stats:[
    [710, 220, 125, 530, 32],
    [785, 240, 130, 580, 36],
    [870, 260, 135, 635, 40],
    [960, 285, 140, 695, 44]
  ]}
];

export const perfectedTier = tier('luyen-khi-vien-man', 'luyen-khi', 10, 'Luyện Khí Viên Mãn', [1950, 420, 145, 1370, 56]);
export const foundationTier = tier('truc-co-1', 'truc-co', 1, 'Trúc Cơ tầng 1', [3900, 650, 160, 2660, 72]);

export const cultivationTiers = Object.freeze([
  ...qiRefiningPhases.flatMap(({label, firstLevel, stats}) => stats.map((values, index) => {
    const level = firstLevel + index;
    return tier(`luyen-khi-${level}`, 'luyen-khi', level, `Luyện Khí ${label} · tầng ${level}`, values);
  })),
  perfectedTier,
  foundationTier
]);
