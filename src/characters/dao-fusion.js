import {getPillRecipe, pillCount, pillEffectValue, pillGrades, takePills} from './alchemy.js';
import {daoBarId, daoCoOf, foundationStage, fusionOf, fusionPills, fusionStages, inFoundation} from './dao-co.js';
import {getSpiritRoot} from './spirit-roots.js';

// Giá dung hợp một hành theo kỳ hiện tại, và những gì còn thiếu.
export function fusionQuote(player, id) {
  if (!inFoundation(player) || !getSpiritRoot(id)) return;
  const stage = foundationStage(player.tier);
  const cost = fusionStages[stage];
  const pill = getPillRecipe(fusionPills[id]);
  const fragments = player.cultivation.initiation.rootFragments ?? 0;
  const pills = pillCount(player, pill.id);
  const owned = player.spiritRoots.rootIds.includes(id);
  const busy = Boolean(fusionOf(player));
  return {stage, cost, pill, fragments, pills, owned, busy,
    ready:!owned && !busy && player.spiritRoots.awakened && fragments >= cost.fragments && pills >= cost.pills};
}

// Mở hành mới: trả Mảnh và đan của đúng hành đó, rồi vận công cho đầy thanh dung hợp.
// Giá tính theo kỳ lúc bắt đầu. Mỗi lần chỉ dung hợp một hành.
export function startFusion(player, id) {
  const quote = fusionQuote(player, id);
  if (!quote?.ready) return false;
  const practice = player.cultivation.initiation;
  const {pill, cost, stage} = quote;
  const stock = pillGrades(player, pill.id), grades = [];
  // Dùng viên phẩm cao trước để thanh bắt đầu với sẵn nhiều nhất.
  for (const quality of ['cuc', 'thuong', 'trung', 'ha']) {
    while (grades.length < cost.pills && stock[quality]-- > 0) grades.push(quality);
  }
  takePills(player, pill.id, cost.pills, grades);
  practice.alchemy.pills[pill.id] -= cost.pills;
  practice.rootFragments -= cost.fragments;
  player.setSpiritRootProfile({...player.spiritRoots, rootIds:[...player.spiritRoots.rootIds, id]});
  daoCoOf(player).fusion = {id, stage};
  (practice.rootTiers ??= {})[id] = 9;
  const head = pillEffectValue('fusion', grades);
  practice.rootProgress = {...practice.rootProgress, [id]:head};
  practice.element = id;
  player.cultivation.progress = head;
  return true;
}

// Thanh dung hợp đầy: hành nhập hẳn vào Đạo Cơ và quay về tu thanh chung. Trả về mã hành vừa xong.
export function settleFusion(player) {
  const fusion = fusionOf(player);
  const practice = player.cultivation?.initiation;
  if (!fusion || !(practice.rootProgress?.[fusion.id] >= 1)) return;
  delete practice.daoCo.fusion;
  practice.rootProgress = {[daoBarId]:practice.rootProgress[daoBarId] ?? 0};
  if (practice.element === fusion.id) {
    practice.element = daoBarId;
    player.cultivation.progress = practice.rootProgress[daoBarId];
  }
  return fusion.id;
}
