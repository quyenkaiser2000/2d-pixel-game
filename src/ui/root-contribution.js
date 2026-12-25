import {calculateCombatPower} from '../skills/combat-stats.js';
import {playerStats} from '../characters/player.js';
import {maxRootGrade, rootGradeOf} from '../characters/root-grade.js';
import {rootStatContributions, rootStatKeys} from '../characters/spirit-root-stats.js';
import {spiritRootModifiers} from '../characters/spirit-root-passives.js';
import {formatNumber} from './hud.js';
import {spiritRootEffectText} from './spirit-root-text.js';

const statNames = {maxHp:'Máu', maxQi:'Chân khí', maxStamina:'Thể lực', attack:'Tấn công', defense:'Phòng ngự'};

// Phần chỉ số và lực chiến mà từng Linh căn đang góp cho nhân vật.
export function rootContributionView(player) {
  if (!player?.spiritRoots?.awakened || !player.stats) return new Map();
  const total = calculateCombatPower(player.stats, player.spiritRoots);
  return new Map(rootStatContributions(player).map(entry => {
    const without = Object.fromEntries(Object.entries(player.stats).map(([key, value]) => [key, value - (entry.stats[key] ?? 0)]));
    return [entry.id, {...entry, power:total - calculateCombatPower(without, player.spiritRoots)}];
  }));
}

export function rootContributionText(entry, foundation = false) {
  const gains = rootStatKeys.filter(key => entry.stats[key] > 0).map(key => `+${entry.stats[key]} ${statNames[key]}`);
  const where = foundation ? 'Đang góp' : `Tầng ${entry.layer}`;
  if (!gains.length) return foundation ? 'Chưa góp chỉ số. Vận công đầy dần thanh dung hợp thì chỉ số tăng theo.' : `${where} · Chưa góp chỉ số. Tu lên tầng 2 để bắt đầu tăng chỉ số riêng.`;
  return `${where} · ${gains.join(' · ')} · +${Math.max(0, entry.power)} lực chiến`;
}

// Phần tăng thêm nếu hành này lên một bậc: chỉ số, lực chiến và thiên phú sau khi lên.
export function rootGradeGain(player, id) {
  const {initiation} = player.cultivation, {spiritRoots:roots} = player;
  const grade = Math.min(maxRootGrade, rootGradeOf(player, id) + 1);
  const raised = {...player, cultivation:{...player.cultivation, initiation:{...initiation,
    rootGrades:{...initiation.rootGrades, [id]:{grade}}}}};
  const now = playerStats(player), next = playerStats(raised);
  const talent = {...roots, rootLayers:roots.rootLayers, realmLevel:roots.realmLevel, daoModifiers:roots.daoModifiers, rootGrades:{...roots.rootGrades, [id]:grade}};
  return {talent:spiritRootEffectText(id, spiritRootModifiers(talent), true), power:calculateCombatPower(next, roots) - calculateCombatPower(now, roots),
    text:rootStatKeys.filter(key => next[key] > now[key]).map(key => `+${formatNumber(next[key] - now[key])} ${statNames[key]}`).join(' · ')};
}
