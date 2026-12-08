import {retreatMapId, waterAt} from './tieu-vu/layout.js';
import {canFinishCultivationTraining} from '../quests/chapter-one.js';

export {retreatMapId};
export const retreatName = 'Linh Trì';
export const retreatRequirement = 'Hoàn tất hướng dẫn luyện Nhập Môn Đan để vào Linh Trì.';

export const retreatEntrance = {
  id:'tieu-vu-entrance', type:'sign', x:1830, y:1091,
  text:retreatName, label:'Vào Linh Trì'
};

export function canEnterRetreat(player) {
  return player?.cultivation?.initiation?.learned === true && canFinishCultivationTraining(player);
}

export function insideSpiritPool(map, x, y) {
  return map === retreatMapId && Number.isFinite(x) && Number.isFinite(y) && waterAt(x, y);
}
