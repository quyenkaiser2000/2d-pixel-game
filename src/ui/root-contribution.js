import {calculateCombatPower} from '../skills/combat-stats.js';
import {rootStatContributions, rootStatKeys} from '../characters/spirit-root-stats.js';

const statNames = {maxHp:'Máu', maxQi:'Chân khí', maxStamina:'Thể lực', attack:'Tấn công', defense:'Phòng ngự'};

// Phần chỉ số và lực chiến mà từng Linh căn đang góp cho nhân vật.
export function rootContributionView(player) {
  if (!player?.spiritRoots?.awakened || !player.stats) return new Map();
  const total = calculateCombatPower(player.stats);
  return new Map(rootStatContributions(player).map(entry => {
    const without = Object.fromEntries(Object.entries(player.stats).map(([key, value]) => [key, value - (entry.stats[key] ?? 0)]));
    return [entry.id, {...entry, power:total - calculateCombatPower(without)}];
  }));
}

export function rootContributionText(entry, foundation = false) {
  const gains = rootStatKeys.filter(key => entry.stats[key] > 0).map(key => `+${entry.stats[key]} ${statNames[key]}`);
  const where = foundation ? 'Đang góp' : `Tầng ${entry.layer}`;
  if (!gains.length) return foundation ? 'Chưa góp chỉ số. Vận công đầy dần thanh dung hợp thì chỉ số tăng theo.' : `${where} · Chưa góp chỉ số. Tu lên tầng 2 để bắt đầu tăng chỉ số riêng.`;
  return `${where} · ${gains.join(' · ')} · +${Math.max(0, entry.power)} lực chiến`;
}
