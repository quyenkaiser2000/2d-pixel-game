import { cultivationTiers } from '../characters/cultivation-tiers.js';

export const retreatMapId = 'tieu-vu';
export const retreatName = 'Linh Trì';
export const retreatRequirement = 'Đạt Luyện Khí tầng 1 để vào Linh Trì.';

export const retreatEntrance = {
  id:'tieu-vu-entrance', type:'sign', x:1830, y:1091,
  text:retreatName, label:'Vào Linh Trì'
};

export function canEnterRetreat(player) {
  return cultivationTiers.includes(player?.tier);
}
