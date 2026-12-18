import { canCultivateTier, canFinishCultivationTraining } from '../quests/chapter-one.js';
import { advanceCultivation } from './cultivation.js';
import { cultivationTiers, foundationTier, mortalTier, perfectedTier, qiRefiningMaxLevel, qiRefiningTier } from './cultivation-tiers.js';
import { grantSpiritStones, spendSpiritStones } from './currency.js';
import { pillGrades, bestPillQuality, foundationPillId, pillCount, pillEffects, pillEffectValue, protectionPillId, requiredPill, restoreAlchemy, takePills } from './alchemy.js';
import { refreshPlayerStats } from './player.js';

export const starterStones = 3;
export const stoneDuration = 60;
export const stoneMultiplier = 1.5;
export const poolCultivationPerSecond = .001;
export const fieldCultivationPerSecond = .00001;
export const formatCultivationPercent = progress => `${progress === 1 ? 100 : Math.min(99, Math.floor(progress * 100 + 1e-10))}%`;
const fraction = value => Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;

// Tỷ lệ đột phá Trúc Cơ theo số Linh căn đã thức tỉnh.
export const foundationChances = Object.freeze([.85, .70, .55, .42, .30]);
// Mỗi lần thất bại cộng dồn thêm tỷ lệ cho lần sau, mất khi thành công.
export const foundationFailureBonus = .05;
export const foundationFailureBonusCap = .15;
// Đủ Ngũ hành và đã thức tỉnh Ngũ Hành Hội Tụ.
export const convergenceFoundationChance = .10;
// Thất bại không có Hộ Mạch Đan: mọi Linh căn còn lại chừng này Tu vi tầng 9.
export const foundationFailureProgress = .5;
// Mảnh Linh Căn dư khi lên Trúc Cơ đổi ra Linh thạch.
export const fragmentStonesOnFoundation = 1;

export function cultivationRootCount(player) {
  return player.tier === mortalTier ? 1 : Math.max(1, player.spiritRoots.rootIds.length);
}

// Mỗi Linh căn tu riêng với cùng tốc độ, mở sớm hay muộn đều như nhau.
export function cultivationTimeMultiplier() {
  return 1;
}

export function cultivationRate(inPool) {
  return inPool ? poolCultivationPerSecond : fieldCultivationPerSecond;
}

export const cultivationRank = tier => cultivationTiers.indexOf(tier) + 1;

// Tầng Luyện Khí của một Linh căn: 0 ở Phàm Nhân, 1 đến 9 ở Luyện Khí.
export function rootCultivationLevel(player, id = player.cultivation.initiation.element) {
  if (player.tier === mortalTier) return 0;
  if (player.tier.realmId === 'truc-co') return qiRefiningMaxLevel;
  const stored = player.cultivation.initiation.rootTiers?.[id];
  return Number.isInteger(stored) ? Math.max(1, Math.min(qiRefiningMaxLevel, stored)) : Math.max(1, Math.min(qiRefiningMaxLevel, player.tier.level));
}

// Giữ tên cũ cho các chỗ gọi: hạng của căn chính là tầng của nó.
export const rootCultivationRank = rootCultivationLevel;

export function rootCultivationTier(player, id) {
  const level = rootCultivationLevel(player, id);
  return level > 0 ? qiRefiningTier(level) : mortalTier;
}

export function cultivationRootProgress(player, id = player.cultivation.initiation.element) {
  const {cultivation} = player;
  return cultivation.initiation.rootProgress?.[id] ?? (id === cultivation.initiation.element ? cultivation.progress : 0);
}

// Mọi Linh căn đều tầng 9 và đầy Tu vi: Luyện Khí Viên Mãn, sẵn sàng đột phá Trúc Cơ.
export function allCultivationRootsFull(player) {
  const roots = player.spiritRoots.rootIds;
  return player.tier.realmId === 'luyen-khi' && roots.length > 0 &&
    roots.every(id => rootCultivationLevel(player, id) === qiRefiningMaxLevel && cultivationRootProgress(player, id) === 1);
}

// Cảnh giới hiển thị là tầng cao nhất trong các Linh căn.
export function qiRefiningRealm(player) {
  if (allCultivationRootsFull(player)) return perfectedTier;
  const highest = Math.max(1, ...player.spiritRoots.rootIds.map(id => rootCultivationLevel(player, id)));
  return qiRefiningTier(highest);
}

// Cập nhật cảnh giới theo tầng các Linh căn. Không đổi Phàm Nhân và Trúc Cơ.
export function syncCultivationRealm(player) {
  if (player.tier.realmId !== 'luyen-khi') return false;
  const tier = qiRefiningRealm(player);
  if (tier === player.tier) return false;
  player.tier = tier;
  return true;
}

// Bản lưu cũ: hạng 10 và 11 (tầng 10, Viên Mãn) thành tầng 9 đầy Tu vi.
function restoreRootLevel(stored, tier) {
  if (tier === mortalTier) return 0;
  if (tier.realmId === 'truc-co') return qiRefiningMaxLevel;
  if (!Number.isInteger(stored) || stored < 1) return Math.min(qiRefiningMaxLevel, Math.max(1, tier.level));
  return Math.min(qiRefiningMaxLevel, stored);
}

export function restoreIntroCultivation(saved, roots, legacyProgress = 0, tier = mortalTier, legacyTierId) {
  const learned = roots.awakened && saved?.learned === true;
  const element = roots.rootIds.includes(saved?.element) ? saved.element : roots.rootIds[0];
  // Bản lưu cũ đi chung một cảnh giới: căn chưa lưu tầng thì theo cảnh giới đã lưu.
  const legacyRank = legacyTierId === 'luyen-khi-10' ? 10 : legacyTierId === perfectedTier.id ? 11 : undefined;
  const rootTiers = Object.fromEntries(roots.rootIds.map(id => {
    const stored = saved?.rootTiers?.[id];
    return [id, restoreRootLevel(Number.isInteger(stored) ? stored : legacyRank ?? tier.level, tier)];
  }));
  const rootProgress = Object.fromEntries(roots.rootIds.map(id => {
    const stored = saved?.rootTiers?.[id];
    const legacyFull = tier.realmId === 'luyen-khi' && ((Number.isInteger(stored) ? stored : legacyRank ?? 0) > qiRefiningMaxLevel);
    return [id, legacyFull ? 1 : fraction(saved?.rootProgress ? saved.rootProgress[id] : id === element ? legacyProgress : 0)];
  }));
  const failures = saved?.foundationFailures;
  const rootFailures=Object.fromEntries(roots.rootIds.flatMap(id=>{
    const n=saved?.rootFailures?.[id];
    return Number.isSafeInteger(n) && n>0 ? [[id,Math.min(n,6)]] : [];
  }));
  return {
    learned, practiced: learned && saved?.practiced === true, element,
    rootFragments: Number.isSafeInteger(saved?.rootFragments) && saved.rootFragments > 0 ? saved.rootFragments : 0,
    rootTiers, rootProgress, ...(Object.keys(rootFailures).length?{rootFailures}:{}),
    stoneTime: learned && Number.isFinite(saved?.stoneTime) ? Math.max(0, Math.min(Number.MAX_SAFE_INTEGER, saved.stoneTime)) : 0,
    ...(Number.isSafeInteger(failures) && failures > 0 ? {foundationFailures:Math.min(failures, 1000)} : {}),
    alchemy: restoreAlchemy(saved?.alchemy)
  };
}

export function learnIntroCultivation(player) {
  if (!player.spiritRoots.awakened || player.cultivation.initiation.learned) return false;
  if (!grantSpiritStones(player, starterStones)) return false;
  const {rootFragments} = player.cultivation.initiation;
  player.cultivation.initiation = restoreIntroCultivation({learned:true, rootFragments}, player.spiritRoots, 0, player.tier);
  return true;
}

// Sau Trúc Cơ, Linh căn không còn tách ra để tu riêng.
export function separateRootCultivation(player) {
  return player.tier.realmId !== 'truc-co';
}

export function selectCultivationElement(player, element) {
  if (!player.cultivation.initiation.learned || !player.spiritRoots.rootIds.includes(element) || !separateRootCultivation(player)) return false;
  player.cultivation.initiation.element = element;
  player.cultivation.progress = cultivationRootProgress(player, element);
  return true;
}

export function startCultivationStone(player, count = 1) {
  const practice = player.cultivation.initiation;
  if (!canCultivateTier(player) || player.cultivation.progress >= 1 ||
      !Number.isSafeInteger(count) || count < 1 || !Number.isSafeInteger(Math.ceil(practice.stoneTime) + count * stoneDuration)) return false;
  if (!spendSpiritStones(player, count)) return false;
  practice.stoneTime += count * stoneDuration;
  return true;
}

export function cultivationTick(progress, stoneTime, dt, inPool) {
  const rate = cultivationRate(inPool);
  const boosted = inPool ? Math.min(dt, stoneTime, (1 - progress) / (rate * stoneMultiplier)) : 0;
  const next = progress + (dt + boosted * (stoneMultiplier - 1)) * rate;
  return {progress:next >= 1 - 1e-12 ? 1 : next, stoneTime:Math.max(0, stoneTime - boosted)};
}

export function practiceCultivation(player, dt, inPool = false) {
  const {cultivation} = player;
  const practice = cultivation.initiation;
  if (!canCultivateTier(player) || !player.spiritRoots.rootIds.includes(practice.element) ||
      cultivation.progress >= 1 || !(dt > 0)) return false;
  const next = cultivationTick(cultivation.progress, practice.stoneTime, dt, inPool);
  cultivation.progress = next.progress;
  (practice.rootProgress ??= {})[practice.element] = next.progress;
  practice.stoneTime = next.stoneTime;
  practice.practiced = true;
  // Căn cuối cùng đầy ở tầng 9 thì thành Luyện Khí Viên Mãn. Chỉ số không đổi.
  syncCultivationRealm(player);
  return true;
}

// Tỷ lệ đột phá Trúc Cơ và từng phần cộng vào, để giao diện giải thích rõ.
// pill: hiệu ứng kèm của viên Trúc Cơ Đan tốt nhất đang có; guard: của Hộ Mạch Đan nếu mang theo.
export function foundationChance(player, {protect = false,quality,guardQuality} = {}) {
  const count = Math.max(1, player.spiritRoots.rootIds.length);
  const base = foundationChances[Math.min(foundationChances.length, count) - 1];
  const failures = player.cultivation.initiation.foundationFailures ?? 0;
  const persistence = Math.min(foundationFailureBonusCap, failures * foundationFailureBonus);
  const convergence = player.spiritRoots.convergenceAwakened === true ? convergenceFoundationChance : 0;
  const pill = pillEffects.foundation[quality ?? bestPillQuality(player, foundationPillId)] ?? 0;
  const guard = protect && pillCount(player, protectionPillId) > 0 ? pillEffects.guard[guardQuality ?? bestPillQuality(player, protectionPillId)] ?? 0 : 0;
  return {base, persistence, convergence, pill, guard, total:Math.min(1, base + persistence + convergence + pill + guard), roots:count, failures};
}

export function practiceAdvancePlan(player) {
  if (player.tier === foundationTier || player.tier.realmId === 'truc-co') return;
  const {rootIds} = player.spiritRoots;
  const chosen = player.cultivation.initiation.element;
  const element = rootIds.includes(chosen) ? chosen : rootIds[0];
  if (player.tier === mortalTier) {
    return {kind:'first', pill:requiredPill(mortalTier), cost:1, next:cultivationTiers[0], element, catchUp:false};
  }
  const level = rootCultivationLevel(player, element);
  if (level >= qiRefiningMaxLevel) {
    return {kind:'foundation', pill:requiredPill(perfectedTier), cost:1, next:foundationTier, element, catchUp:false,
      chance:foundationChance(player), protection:{id:protectionPillId, owned:pillCount(player, protectionPillId)}};
  }
  const next = qiRefiningTier(level + 1);
  // Giá đan của mỗi Linh căn như nhau, mở sớm hay mở muộn.
  const cost = next.level >= 2 ? (next.level - 1) % 3 + 1 : 1;
  return {kind:'root', pill:requiredPill(qiRefiningTier(level)), cost, next, element, catchUp:false};
}

const baseByTarget=[0,100,100,95,80,90,85,70,80,75];

export function defaultGrades(player,plan) {
  const stock=pillGrades(player,plan.pill.id),grades=[];
  for (const q of ['cuc','thuong','trung','ha']) {
    const n=Math.min(stock[q],plan.cost-grades.length);
    for (let i=0;i<n;i++) grades.push(q);
  }
  return grades;
}

// One calculation for the preview and the authoritative roll. Reject stale choices before spending.
export function advancePreview(player,plan,choice,protect=false) {
  if (!plan) return;
  if (choice!==undefined && (!choice || choice.element!==plan.element || choice.target!==plan.next.id ||
      !Array.isArray(choice.grades) || choice.grades.length!==plan.cost)) return;
  const grades=choice?.grades??defaultGrades(player,plan);
  if (grades.length!==plan.cost) return;
  const stock=pillGrades(player,plan.pill.id);
  for (const q of grades) {
    if (typeof q!=='string' || !Object.hasOwn(stock,q) || stock[q]<=0) return;
    stock[q]--;
  }
  if (plan.kind==='foundation') {
    const guardQuality=protect ? (choice===undefined?bestPillQuality(player,protectionPillId):choice.guardQuality) : undefined;
    if (choice!==undefined && protect && (typeof guardQuality!=='string' || !(pillGrades(player,protectionPillId)[guardQuality]>0))) return;
    return {...foundationChance(player,{protect,quality:grades[0],guardQuality}),grades,guardQuality};
  }
  const base=baseByTarget[plan.next.level]/100;
  const failures=player.cultivation.initiation.rootFailures?.[plan.element]??0;
  const persistence=failures*.05;
  const pill=pillEffectValue('advance',grades);
  // Average across the required pills once, regardless of the number of roots.
  const total=Math.min(1,Number((base+persistence+pill).toFixed(12)));
  return {base,failures,persistence,pill,total,grades,surplus:pillEffectValue('surplus',grades)};
}

export function canPracticeAdvance(player) {
  const plan = practiceAdvancePlan(player);
  if (!plan || !canCultivateTier(player) || !canFinishCultivationTraining(player)) return false;
  const ready = plan.kind === 'first' ? true
    : plan.kind === 'foundation' ? allCultivationRootsFull(player)
    : cultivationRootProgress(player, plan.element) === 1;
  return ready && pillCount(player, plan.pill.id) >= plan.cost;
}

function finishFoundation(player) {
  const practice = player.cultivation.initiation;
  delete practice.foundationFailures;
  delete practice.rootFailures;
  if (practice.rootFragments > 0 && grantSpiritStones(player, practice.rootFragments * fragmentStonesOnFoundation)) practice.rootFragments = 0;
  practice.rootTiers = Object.fromEntries(player.spiritRoots.rootIds.map(id => [id, qiRefiningMaxLevel]));
  practice.rootProgress = Object.fromEntries(player.spiritRoots.rootIds.map(id => [id, 0]));
  practice.stoneTime = 0;
  player.cultivation.progress = 0;
}

// Kết quả: advanced, root-failed, breakthrough, breakthrough-failed hoặc false nếu thiếu điều kiện.
// protect: dùng Hộ Mạch Đan để giữ Tu vi nếu đột phá thất bại. roll trả về số trong [0, 1).
export function advanceFromPractice(hero, inPool, {protect = false, roll = Math.random, choice} = {}) {
  const {player} = hero;
  if (!canPracticeAdvance(player) || (player.tier === mortalTier && !inPool)) return false;
  const plan = practiceAdvancePlan(player);
  const {cultivation} = player;
  const practice = cultivation.initiation;
  const pills = practice.alchemy.pills;
  const preview=advancePreview(player,plan,choice,protect);
  if (!preview) return false;

  if (plan.kind === 'first') {
    const result = advanceCultivation(hero, {introPillUsed:true});
    if (result !== 'advanced') return false;
    practice.rootTiers = Object.fromEntries(player.spiritRoots.rootIds.map(id => [id, 1]));
    practice.rootProgress = Object.fromEntries(player.spiritRoots.rootIds.map(id => [id, 0]));
    pills[plan.pill.id] -= plan.cost;
    refreshPlayerStats(hero);
    return 'advanced';
  }

  if (plan.kind === 'root') {
    // Hiệu ứng kèm của đan Luyện Khí: tầng mới bắt đầu với sẵn một phần Tu vi.
    takePills(player,plan.pill.id,plan.cost,preview.grades);
    pills[plan.pill.id]-=plan.cost;
    if (preview.total<1 && roll()>=preview.total) {
      (practice.rootFailures??={})[plan.element]=preview.failures+1;
      practice.rootProgress[plan.element]=cultivation.progress=.9;
      return 'root-failed';
    }
    if (practice.rootFailures) delete practice.rootFailures[plan.element];
    const surplus=preview.surplus;
    (practice.rootTiers ??= {})[plan.element] = plan.next.level;
    (practice.rootProgress ??= {})[plan.element] = surplus;
    cultivation.progress = surplus;
    syncCultivationRealm(player);
    refreshPlayerStats(hero);
    return 'advanced';
  }

  // Đột phá Trúc Cơ: thành hay bại đều mất một Trúc Cơ Đan.
  const shielded = protect === true && (pills[protectionPillId] ?? 0) > 0;
  const chance = preview;
  const success = roll() < chance.total;
  takePills(player, foundationPillId, 1,preview.grades);
  cultivation.breakthroughPills--;
  if (success) {
    cultivation.breakthroughCount++;
    finishFoundation(player);
    player.tier = foundationTier;
    refreshPlayerStats(hero);
    return 'breakthrough';
  }
  practice.foundationFailures = (practice.foundationFailures ?? 0) + 1;
  if (shielded) {
    takePills(player, protectionPillId, 1,[preview.guardQuality]);
    pills[protectionPillId]--;
  }
  else {
    practice.rootProgress = Object.fromEntries(player.spiritRoots.rootIds.map(id => [id, foundationFailureProgress]));
    cultivation.progress = foundationFailureProgress;
  }
  syncCultivationRealm(player);
  refreshPlayerStats(hero);
  return 'breakthrough-failed';
}
