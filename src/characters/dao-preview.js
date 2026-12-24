import {calculateCombatPower} from '../skills/combat-stats.js';
import {foundationTier} from './cultivation-tiers.js';
import {daoGrades} from './dao-co.js';
import {cultivationBaseStats} from './spirit-root-stats.js';
import {spiritRoots} from './spirit-roots.js';

// Chỉ số tu vi ngay khi vừa lên Trúc Cơ với các hành cho trước, chưa tính trang bị.
function foundationWith(player, rootIds) {
  const profile = {awakened:true, rootIds, primaryId:player.spiritRoots.primaryId};
  const stats = cultivationBaseStats({tier:foundationTier, spiritRoots:profile, cultivation:{initiation:{}}});
  return {count:rootIds.length, grade:daoGrades[rootIds.length - 1], stats, power:calculateCombatPower(stats)};
}

// So Đạo Cơ sắp có với Đạo Cơ đủ năm hành, để người chơi tự quyết định đột phá ngay hay mở thêm căn.
export function foundationComparison(player) {
  return {now:foundationWith(player, player.spiritRoots.rootIds), full:foundationWith(player, spiritRoots.map(({id}) => id))};
}
