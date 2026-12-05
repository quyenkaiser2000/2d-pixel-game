import { waterAt } from './tieu-vu/layout.js';

export const retreatMapId = 'tieu-vu';
export const retreatName = 'Linh Trì';
export const retreatRequirement = 'Học Pháp quyết vận công để vào Linh Trì.';

export const retreatEntrance = {
  id:'tieu-vu-entrance', type:'sign', x:1830, y:1091,
  text:retreatName, label:'Vào Linh Trì'
};

export function canEnterRetreat(player) {
  return player?.cultivation?.initiation?.learned === true;
}

export function insideSpiritPool(map, x, y) {
  return map === retreatMapId && Number.isFinite(x) && Number.isFinite(y) && waterAt(x, y);
}
