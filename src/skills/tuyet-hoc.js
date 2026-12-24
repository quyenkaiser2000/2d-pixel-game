/* Tuyệt học: chiêu mạnh chia ba bậc Hạ, Trung, Thượng. Mỗi bậc mở bằng một trận truyền thừa.
   Bậc nằm trong journeys do máy chủ giữ, bản lưu trình duyệt gửi lên không tự nâng được. */
import {cultivationPoints, pointsLabel} from './skill-grades.js';

export const tuyetHocJourney = 'tuyet-hoc';

const grade = (name, scale, damage, stunSeconds) => Object.freeze({name, scale, damage, stunSeconds});
// scale: phần bán kính. damage: phần sát thương. Hạ chỉ làm chậm. Choáng tính như nhau cho quái và người chơi.
export const domainGrades = Object.freeze([
  grade('Hạ', 1/3, .5, 0),
  grade('Trung', 2/3, .75, 1),
  grade('Thượng', 1, 1, 2)
]);

export const domainGrade = rank => domainGrades[rank-1] ?? domainGrades[2];

export const domainScroll = 'tan-quyen-kiem-vuc';
export const domainSkillId = 'kiem-vuc';
// Mảnh cần để mở trận truyền thừa của từng bậc, và điểm tu vi tối thiểu (Luyện Khí tầng n = n, Trúc Cơ tầng n = 10 + n).
export const domainTrials = Object.freeze([
  Object.freeze({scrolls:8, points:8}), Object.freeze({scrolls:2, points:10}), Object.freeze({scrolls:4, points:11})
]);

const valid = rank => Number.isInteger(rank) && rank >= 1 && rank <= 3;
export function restoreTuyetHoc(saved) {
  const state = {};
  for (const key of [domainSkillId, 'mo']) if (valid(saved?.[key])) state[key] = saved[key];
  return state;
}

/** Bậc Kiếm Vực của một người chơi. Người học trước khi có truyền thừa được tính bậc Trung. */
export function domainRank(player) {
  const rank = player?.journeys?.[tuyetHocJourney]?.[domainSkillId];
  if (rank) return rank;
  return player?.skillBook?.hasLearned?.(domainSkillId) ? 2 : 0;
}

/** Trận truyền thừa kế tiếp: bậc, số mảnh còn thiếu, đã ghép bí tịch chưa và đã đủ tu vi chưa. */
export function domainTrial(player) {
  const rank = domainRank(player)+1;
  if (rank > 3) return;
  const {scrolls, points} = domainTrials[rank-1];
  const opened = (player.journeys?.[tuyetHocJourney]?.mo ?? 0) >= rank;
  const held = player.equipment.materials[domainScroll] ?? 0;
  const gate = cultivationPoints(player.tier) >= points;
  return {rank, name:domainGrades[rank-1].name, scrolls, held, opened, gate, gateLabel:pointsLabel(points),
    swordsman:player.classId === 'kiem-tu', ready:opened && gate && player.classId === 'kiem-tu'};
}

// Ghép mảnh thành bí tịch. Mảnh chỉ mất một lần, thua trận không phải ghép lại.
export function openDomainTrial(player) {
  const trial = domainTrial(player);
  if (!trial || trial.opened || trial.held < trial.scrolls) return false;
  player.equipment.materials[domainScroll] -= trial.scrolls;
  (player.journeys ??= {})[tuyetHocJourney] = {...player.journeys[tuyetHocJourney], mo:trial.rank};
  return true;
}

// Thắng trận: nhận chiêu ở đúng bậc vừa thử.
export function winDomainTrial(player, rank) {
  const trial = domainTrial(player);
  if (!trial?.ready || trial.rank !== rank) return false;
  player.journeys[tuyetHocJourney] = {...player.journeys[tuyetHocJourney], [domainSkillId]:rank};
  player.skillBook.learn(domainSkillId, player.tier);
  return true;
}

/* Mảnh rơi ở Ma Uyên khi thắng trận. ranked xếp từ hạng 1 xuống, chỉ gồm người đủ điều kiện.
   Từ 10 người: cứ 10 người chắc chắn có 1 mảnh, tối đa 3. Dưới 10 người: quay một lần theo tổng tỷ lệ của mọi người có mặt.
   Mảnh đã rơi thì luôn có đúng một người nhận, chia theo tỷ lệ của hạng. Mỗi người tối đa 1 mảnh mỗi trận. */
export const scrollRules = Object.freeze({top:30, best:5, last:5/3, kills:5, daily:2});
export const scrollOdds = rank => scrollRules.best-(scrollRules.best-scrollRules.last)*(rank-1)/(scrollRules.top-1);

export function drawScrolls(ranked, roll = Math.random) {
  const pool = ranked.slice(0, scrollRules.top).map((id, index) => ({id, odds:scrollOdds(index+1)}));
  const total = () => pool.reduce((sum, entry) => sum+entry.odds, 0);
  const count = ranked.length >= 10 ? Math.min(3, Math.floor(ranked.length/10)) : Number(roll()*100 < total());
  const winners = [];
  for (let i = 0; i < count && pool.length; i++) {
    let point = roll()*total(), index = 0;
    while (index < pool.length-1 && (point -= pool[index].odds) >= 0) index++;
    winners.push(pool.splice(index, 1)[0].id);
  }
  return winners;
}

// Danh hiệu cho người thắng truyền thừa bậc Thượng.
export const domainTitle = Object.freeze({id:'truyen-nhan-kiem-vuc', hint:'Thắng truyền thừa Kiếm Vực bậc Thượng để mở.'});
/** Điều kiện SQL: danh hiệu a dùng được với tài khoản account. Bậc lưu dạng JSON gọn trong quest_progress. */
export const titleEarned = (progress, account) => `(a.id='${domainTitle.id}' and exists (select 1 from ${progress} p
  where p.account_id=${account} and p.map='${tuyetHocJourney}' and p.objective like '%"${domainSkillId}":3%'))`;
