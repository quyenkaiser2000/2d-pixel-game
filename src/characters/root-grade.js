import {elementCores} from './alchemy.js';
import {fusedRoots, inFoundation} from './dao-co.js';

/* Bậc Linh căn: từ Trúc Cơ, mỗi hành được nâng riêng từ Hạ lên Thiên bằng Tinh cùng hành và Mảnh Linh Căn.
   Tách hẳn với phẩm Đạo Cơ: phẩm đếm số hành, bậc là độ mạnh của từng hành. Hành mở ở Luyện Khí hay
   dung hợp ở Trúc Cơ đều bắt đầu từ Hạ, cùng giá và cùng kết quả. */
export const rootGrades = Object.freeze(['Hạ', 'Trung', 'Thượng', 'Cực', 'Thiên']);
export const maxRootGrade = rootGrades.length - 1;

// Bước thứ i đưa từ bậc i lên bậc i + 1. level là tầng Trúc Cơ mở bước đó, 10 là Đại Viên Mãn.
export const rootGradeSteps = Object.freeze([
  {level:1, cores:3, fragments:0, chance:.80},
  {level:4, cores:6, fragments:1, chance:.65},
  {level:7, cores:10, fragments:2, chance:.50},
  {level:10, cores:15, fragments:3, chance:.35}
].map(Object.freeze));
// Hỏng thì mất nguyên liệu, bậc giữ nguyên và lần sau dễ hơn.
export const rootGradeMercy = .10;

const maxFailures = 10;
const entryOf = (player, id) => player.cultivation?.initiation?.rootGrades?.[id];
export const rootGradeOf = (player, id) => entryOf(player, id)?.grade ?? 0;
export const rootGradeName = (player, id) => rootGrades[rootGradeOf(player, id)];

export function restoreRootGrades(saved, roots, tier) {
  if (tier.realmId !== 'truc-co' || !saved || typeof saved !== 'object') return;
  const whole = (value, max) => Number.isInteger(value) && value > 0 ? Math.min(max, value) : 0;
  const entries = roots.rootIds.flatMap(id => {
    const grade = whole(saved[id]?.grade, maxRootGrade);
    const failures = grade < maxRootGrade ? whole(saved[id]?.failures, maxFailures) : 0;
    return grade || failures ? [[id, {grade, ...(failures && {failures})}]] : [];
  });
  return entries.length ? Object.fromEntries(entries) : undefined;
}

// Bước nâng kế tiếp của một hành: giá, tỷ lệ và những gì còn thiếu. Trả về undefined nếu chưa mở hành đó.
export function rootGradeQuote(player, id) {
  if (!inFoundation(player) || !player.spiritRoots.awakened || !player.spiritRoots.rootIds.includes(id)) return;
  const practice = player.cultivation.initiation;
  const grade = rootGradeOf(player, id), step = rootGradeSteps[grade], core = elementCores[id];
  const cores = practice.alchemy.materials[core] ?? 0, fragments = practice.rootFragments ?? 0;
  const fused = fusedRoots(player).includes(id);
  if (!step) return {grade, core, cores, fragments, fused, ready:false};
  const failures = entryOf(player, id)?.failures ?? 0;
  const unlocked = player.tier.level >= step.level;
  return {grade, step, core, cores, fragments, fused, unlocked, failures,
    chance:Math.min(1, step.chance + failures * rootGradeMercy),
    ready:fused && unlocked && cores >= step.cores && fragments >= step.fragments};
}

// Một lần nâng bậc: 'raised', 'failed' hoặc false nếu thiếu điều kiện. roll trả về số trong [0, 1).
export function raiseRootGrade(player, id, roll = Math.random) {
  const quote = rootGradeQuote(player, id);
  if (!quote?.ready) return false;
  const practice = player.cultivation.initiation;
  practice.alchemy.materials[quote.core] -= quote.step.cores;
  practice.rootFragments -= quote.step.fragments;
  const raised = roll() < quote.chance;
  practice.rootGrades = {...practice.rootGrades,
    [id]:raised ? {grade:quote.grade + 1} : {grade:quote.grade, failures:Math.min(maxFailures, quote.failures + 1)}};
  return raised ? 'raised' : 'failed';
}
