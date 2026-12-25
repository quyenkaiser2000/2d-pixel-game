import {falseCoreTier} from './cultivation-tiers.js';

/* Đạo Cơ: từ Trúc Cơ, các Linh căn nhập vào một nền chung và lên tầng cùng nhau.
   Mỗi Linh căn thành một hành của Đạo Cơ. Hành mở ở Trúc Cơ được dung hợp bằng một thanh riêng:
   thanh tới đâu góp sức mạnh tới đó, đầy thì ngang các hành khác, không bao giờ yếu hơn. */

// Khóa của thanh Tu vi chung trong rootProgress, bên cạnh thanh của hành đang dung hợp.
export const daoBarId = 'dao-co';
export const inFoundation = player => player?.tier?.realmId === 'truc-co';

// Số giờ vận công trong Linh Trì để đầy một thanh.
// Giờ vận công trong Linh Trì cho mỗi tầng, theo kỳ: Sơ, Trung, Hậu, rồi Đại Viên Mãn lên Giả Đan.
export const layerHours = Object.freeze([2, 3, 4, 6]);
// Mở hành càng muộn càng tốn. Kết quả như nhau, chỉ khác công sức.
export const fusionStages = Object.freeze([
  {label:'Sơ kỳ', fragments:4, pills:6, hours:4},
  {label:'Trung kỳ', fragments:5, pills:8, hours:5},
  {label:'Hậu kỳ', fragments:6, pills:10, hours:6},
  {label:'Đại Viên Mãn', fragments:8, pills:12, hours:8}
].map(Object.freeze));
// Sơ kỳ 0, Trung kỳ 1, Hậu kỳ 2, Đại Viên Mãn và Giả Đan 3.
export const foundationStage = tier => Math.min(fusionStages.length - 1, Math.floor((tier.level - 1) / 3));
export const fusionPills = Object.freeze({kim:'canh-kim', moc:'at-moc', thuy:'quy-thuy', hoa:'binh-hoa', tho:'mau-tho'});

export const daoGrades = Object.freeze(['Hạ phẩm', 'Trung phẩm', 'Thượng phẩm', 'Cực phẩm', 'Thiên phẩm']);

// Đạo Văn: mỗi tầng Trúc Cơ khắc một đường. Đủ 3, 6, 9 đường cùng loại thì mở nội tại.
const pattern = (id, name, each, tiers, text, healing = []) => Object.freeze({id, name, each:Object.freeze(each),
  tiers:Object.freeze(tiers), text:Object.freeze(text), healing:Object.freeze(healing)});
export const daoPatterns = Object.freeze([
  pattern('cong', 'Công Văn', {attack:.015}, [.03, .06, .10],
    ['+1,5% Tấn công gốc', value => `+${percent(value)} sát thương trực tiếp`]),
  pattern('thu', 'Thủ Văn', {maxHp:.015, defense:.01}, [.025, .05, .08],
    ['+1,5% Máu gốc, +1% Phòng ngự gốc', value => `−${percent(value)} sát thương nhận vào`]),
  pattern('linh', 'Linh Văn', {maxQi:.025, maxStamina:.01}, [.10, .20, .35],
    ['+2,5% Chân khí gốc, +1% Thể lực gốc', (value, healing) => `+${percent(value)} hồi Chân khí và trị liệu, hồi ${percent(healing)} Máu mỗi giây khi giao tranh`],
    [.003, .006, .009])
]);
const patternById = new Map(daoPatterns.map(item => [item.id, item]));
export const getDaoPattern = id => patternById.get(id);
export const patternMilestones = Object.freeze([3, 6, 9]);
export const recarveCost = Object.freeze({fragments:1, stones:60});
const percent = value => `${Number((value * 100).toFixed(1)).toLocaleString('vi-VN')}%`;

// Cửa ải lớn: phải thắng Tâm Ma của chính mình trước khi đột phá.
export const heartGates = Object.freeze([4, 7, falseCoreTier.level]);

const integer = (value, max) => Number.isInteger(value) && value > 0 ? Math.min(max, value) : 0;

export function restoreDaoCo(saved, roots, tier) {
  if (tier.realmId !== 'truc-co') return;
  const patterns = (Array.isArray(saved?.patterns) ? saved.patterns : []).filter(id => patternById.has(id)).slice(0, tier.level);
  const {fusion} = saved ?? {};
  // Căn đầu tiên luôn có sẵn, chỉ hành mở thêm mới có thể đang dung hợp.
  const fusing = roots.rootIds.length > 1 && roots.rootIds.includes(fusion?.id) &&
    Number.isInteger(fusion.stage) && fusionStages[fusion.stage] ? {id:fusion.id, stage:fusion.stage} : undefined;
  const failures = integer(saved?.failures, 6), heart = integer(saved?.heart, falseCoreTier.level);
  return {patterns, ...(fusing && {fusion:fusing}), ...(failures && {failures}), ...(heart && {heart})};
}

export const daoCoOf = player => player.cultivation.initiation.daoCo ??= {patterns:[]};
export const fusionOf = player => inFoundation(player) ? player.cultivation?.initiation?.daoCo?.fusion : undefined;

// Phần sức mạnh hành này đang góp, từ 0 đến 1. Tính theo từng phần trăm trọn để chỉ số không nhảy liên tục.
export function fusionShare(player, id) {
  if (fusionOf(player)?.id !== id) return 1;
  return Math.floor((player.cultivation.initiation.rootProgress?.[id] ?? 0) * 100 + 1e-9) / 100;
}

// Các hành đã nhập trọn vào Đạo Cơ.
export function fusedRoots(player) {
  const fusing = fusionOf(player)?.id;
  return player.spiritRoots.rootIds.filter(id => id !== fusing);
}

export const daoGrade = player => daoGrades[Math.max(1, fusedRoots(player).length) - 1];

export function patternCounts(patterns = []) {
  return Object.fromEntries(daoPatterns.map(({id}) => [id, patterns.filter(item => item === id).length]));
}

// Bậc nội tại đang mở của một loại Đạo Văn: 0 đến 3.
export const patternRank = count => patternMilestones.filter(need => count >= need).length;

export function daoModifiers(patterns) {
  const counts = patternCounts(patterns);
  const value = (id, part = 'tiers') => {
    const rank = patternRank(counts[id]);
    return rank ? patternById.get(id)[part][rank - 1] : 0;
  };
  return Object.freeze({damage:value('cong'), reduction:value('thu'), recovery:value('linh'), healing:value('linh', 'healing')});
}

// Đạo Văn cộng theo phần trăm chỉ số của Đạo Cơ, chưa tính trang bị.
export function applyPatterns(stats, patterns) {
  if (!patterns?.length) return stats;
  const counts = patternCounts(patterns), result = {...stats};
  for (const {id, each} of daoPatterns) {
    for (const [key, share] of Object.entries(each)) result[key] = Math.round(result[key] * (1 + share * counts[id]));
  }
  return result;
}

export const patternSlots = player => inFoundation(player) ? player.tier.level : 0;
export const pendingPatterns = player => Math.max(0, patternSlots(player) - (player.cultivation.initiation.daoCo?.patterns.length ?? 0));

// index để trống: khắc đường mới đang chờ. Có index: khắc lại một đường cũ, tốn Mảnh và Linh thạch.
export function carvePattern(player, id, index) {
  if (!inFoundation(player) || !patternById.has(id)) return false;
  const state = daoCoOf(player);
  if (index === undefined) {
    if (!pendingPatterns(player)) return false;
    state.patterns = [...state.patterns, id];
    return true;
  }
  const practice = player.cultivation.initiation;
  if (!Number.isInteger(index) || !state.patterns[index] || state.patterns[index] === id ||
      !(practice.rootFragments >= recarveCost.fragments) || !(player.currency.linhThach >= recarveCost.stones)) return false;
  practice.rootFragments -= recarveCost.fragments;
  player.currency.linhThach -= recarveCost.stones;
  state.patterns = state.patterns.map((item, i) => i === index ? id : item);
  return true;
}

export const heartGate = tier => tier.realmId === 'truc-co' && heartGates.includes(tier.level);
// Thắng Tâm Ma một lần thì qua cửa ải đó mãi, đột phá hỏng cũng không phải đấu lại.
export const heartCleared = (player, level) => (player.cultivation.initiation.daoCo?.heart ?? 0) >= level;
// Trận Tâm Ma đang chờ: bậc sắp lên và độ khôn của bóng, từ 1 đến 3 theo cửa ải.
export function heartTrial(player) {
  const level = inFoundation(player) ? player.tier.level + 1 : 0;
  const rank = heartGates.indexOf(level) + 1;
  return rank && !heartCleared(player, level) ? {level, rank} : undefined;
}
export function winHeartTrial(player, level) {
  if (heartTrial(player)?.level !== level) return false;
  daoCoOf(player).heart = level;
  return true;
}
