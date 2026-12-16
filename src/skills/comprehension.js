// Tham Ngộ: học bí kíp có tỷ lệ, tốn linh thạch, thất bại thì tích Tâm Đắc.
// Hàm ở đây thuần dữ liệu để trình duyệt (chơi một mình) và máy chủ (/api/loot) dùng chung.
// Máy chủ gieo kết quả khi chơi online; bản lưu trình duyệt gửi lên không tự thêm được chiêu hay Tâm Đắc.
import {getSpiritStones, spendSpiritStones} from '../characters/currency.js';
import {cultivationPoints, pointsLabel, skillRank} from './skill-grades.js';

export const comprehensionJourney = 'tham-ngo';
export const comprehensionRules = Object.freeze({
  base:50, perPoint:8,                // 50% ở mốc ngộ, mỗi điểm tu vi chênh lệch ±8%
  insight:8,                          // Tâm Đắc: +8% cho chính bộ đó sau mỗi lần thất bại, giữ mãi
  primaryRoot:20, anyRoot:10,         // linh căn hợp tính
  witMin:3, witMax:8, witStep:3,      // ngộ tính ẩn 3–8, (ngộ tính − 5) × 3%
  minChance:1, maxChance:95,
  risky:15, backlashChance:.5, backlashMs:5 * 60_000,
  qiShare:.2,                         // tiêu 20% Chân khí tối đa mỗi lần thử
  minPower:.6, maxQiExtra:.3          // Lực bất tòng tâm
});
const masteryBonus = [[300, 15], [150, 10], [60, 5]];

// gate: tu vi thấp nhất được thử. mark: tu vi có 50%. full: tu vi phát huy 100% uy lực.
// affinity: linh căn hợp tính. Điểm tu vi: Luyện Khí tầng n = n, Viên Mãn 10, Trúc Cơ tầng n = 10 + n.
export function manualProfile(gradeId, rank, gate, mark, full, affinity = []) {
  return Object.freeze({rank:skillRank(gradeId, rank), gate, mark, full:Math.max(gate, full), affinity:Object.freeze(affinity), entry:false});
}
// Bí kíp nhập môn của Tông Môn: miễn phí, chắc chắn thành để bài hướng dẫn không kẹt.
export function entryProfile(gradeId = 'hoang', rank = 1) {
  return Object.freeze({rank:skillRank(gradeId, rank), gate:0, mark:0, full:0, affinity:Object.freeze([]), entry:true});
}

export function restoreComprehension(saved) {
  if (!saved || typeof saved !== 'object') return;
  const insight = {};
  for (const [id, value] of Object.entries(saved.insight ?? {})) {
    if (/^[a-z0-9-]{1,60}$/.test(id) && Number.isSafeInteger(value) && value > 0) insight[id] = Math.min(value, 99);
  }
  const wit = Number.isSafeInteger(saved.wit) && saved.wit >= comprehensionRules.witMin && saved.wit <= 10 ? saved.wit : undefined;
  const backlashUntil = Number.isSafeInteger(saved.backlashUntil) && saved.backlashUntil > 0 ? saved.backlashUntil : undefined;
  const early = Array.isArray(saved.early) ? [...new Set(saved.early.filter(id => typeof id === 'string' && /^[a-z0-9-]{1,60}$/.test(id)))].slice(0, 200) : [];
  return {...(wit && {wit}), insight, ...(backlashUntil && {backlashUntil}), ...(early.length && {early})};
}

const stateOf = player => player?.journeys?.[comprehensionJourney];
export const comprehensionInsight = (player, id) => stateOf(player)?.insight?.[id] ?? 0;
export const comprehensionWit = player => stateOf(player)?.wit;
// Chiêu ngộ được khi tu vi còn dưới mốc phát huy đủ. Chỉ những chiêu này bị Lực bất tòng tâm;
// chiêu học trước bản Tham Ngộ giữ nguyên uy lực để người chơi cũ không yếu đi.
export const comprehensionEarly = player => stateOf(player)?.early ?? [];
export const backlashLeft = (player, now = Date.now()) => Math.max(0, (stateOf(player)?.backlashUntil ?? 0) - now);

export function witText(wit) {
  if (!wit) return 'Chưa rõ (lộ ra ở lần Tham Ngộ đầu tiên)';
  return wit >= 8 ? 'Xuất chúng' : wit >= 7 ? 'Sáng dạ' : wit >= 5 ? 'Bình thường' : 'Chậm hiểu';
}

// Các phần cộng của tỷ lệ, để bảng chi tiết tách từng nguồn.
export function comprehensionChance(player, profile, {prerequisiteXp = 0, id} = {}) {
  const rules = comprehensionRules;
  const points = cultivationPoints(player?.tier);
  if (profile.entry) return {chance:100, parts:[], points, gateMet:true, risky:false};
  const parts = [{label:`Tu vi ${pointsLabel(points)} so với mốc ngộ ${pointsLabel(profile.mark)}`, value:rules.base + rules.perPoint * (points - profile.mark)}];
  const roots = player?.spiritRoots?.awakened ? player.spiritRoots.rootIds : [];
  const primary = player?.spiritRoots?.primaryId;
  if (profile.affinity.includes(primary)) parts.push({label:'Chủ căn hợp tính', value:rules.primaryRoot});
  else if (roots.some(root => profile.affinity.includes(root))) parts.push({label:'Linh căn hợp tính', value:rules.anyRoot});
  const wit = comprehensionWit(player);
  if (wit && wit !== 5) parts.push({label:`Ngộ tính ${witText(wit)}`, value:(wit - 5) * rules.witStep});
  const insight = id ? comprehensionInsight(player, id) : 0;
  if (insight) parts.push({label:`Tâm Đắc ×${insight}`, value:insight * rules.insight});
  const bonus = masteryBonus.find(([xp]) => prerequisiteXp >= xp)?.[1];
  if (bonus) parts.push({label:'Thuần thục chiêu tiền đề', value:bonus});
  const raw = parts.reduce((sum, part) => sum + part.value, 0);
  const chance = Math.round(Math.max(rules.minChance, Math.min(rules.maxChance, raw)));
  return {chance, parts, points, gateMet:points >= profile.gate, risky:chance < rules.risky};
}

// Lực bất tòng tâm: học trước mốc phát huy đủ thì uy lực tăng dần từ 60% lên 100%, Chân khí tốn thêm tới 30%.
export function skillPower(points, profile) {
  if (!profile || profile.entry || points >= profile.full) return 1;
  const span = Math.max(1, profile.full - profile.gate);
  const progress = Math.max(0, Math.min(1, (points - profile.gate) / span));
  return Math.round((comprehensionRules.minPower + (1 - comprehensionRules.minPower) * progress) * 100) / 100;
}
export function skillQiScale(points, profile) {
  const power = skillPower(points, profile);
  return 1 + comprehensionRules.maxQiExtra * (1 - power) / (1 - comprehensionRules.minPower);
}

// Một lần Tham Ngộ. Kiểm tra quyền thử ở nơi gọi (đã có bí kíp, chưa học). Hàm này kiểm ngưỡng, tẩu hỏa,
// linh thạch, gieo kết quả rồi ghi Tâm Đắc. Trả về {ok:false, reason} khi không được thử.
export function rollComprehension(player, id, profile, {roll = Math.random, now = Date.now(), prerequisiteXp = 0} = {}) {
  if (profile.entry) return {ok:true, success:true, chance:100, cost:0};
  const rules = comprehensionRules;
  const state = (player.journeys ??= {})[comprehensionJourney] ??= {insight:{}};
  state.insight ??= {};
  if (backlashLeft(player, now)) return {ok:false, reason:'Kinh mạch còn rối loạn sau lần tẩu hỏa. Hãy đợi rồi thử lại.'};
  if (cultivationPoints(player.tier) < profile.gate) return {ok:false, reason:`Cần ${pointsLabel(profile.gate)} mới được tham ngộ.`};
  const cost = profile.rank.stones;
  if (getSpiritStones(player) < cost || !spendSpiritStones(player, cost)) return {ok:false, reason:`Cần ${cost} Linh thạch.`};
  state.wit ??= rules.witMin + Math.floor(Math.max(0, Math.min(.999999, roll())) * (rules.witMax - rules.witMin + 1));
  const {chance} = comprehensionChance(player, profile, {prerequisiteXp, id});
  const success = roll() * 100 < chance;
  let backlash = false;
  if (success) {
    delete state.insight[id];
    if (cultivationPoints(player.tier) < profile.full) state.early = [...new Set([...(state.early ?? []), id])];
  }
  else {
    state.insight[id] = Math.min(99, (state.insight[id] ?? 0) + 1);
    if (chance < rules.risky && roll() < rules.backlashChance) {
      state.backlashUntil = now + rules.backlashMs;
      backlash = true;
    }
  }
  return {ok:true, success, chance, cost, backlash, insight:state.insight[id] ?? 0, wit:state.wit};
}
