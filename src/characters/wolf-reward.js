import {addCraftMaterials} from './equipment-crafting.js';
import {grantSpiritStones} from './currency.js';
import {chapterOneKey} from '../quests/chapter-one.js';

export const wolfRewardKey = 'tuyet-lang-reward';

export function applyWolfReward(player, receipt) {
  const previous = player.journeys[wolfRewardKey];
  if (!receipt || (previous?.count ?? 0) >= receipt.count) return false;
  const materials = Object.fromEntries(Object.entries(receipt.materials).map(([key,count]) =>
    [key,Math.max(0,count - (previous?.materials?.[key] ?? 0))]));
  addCraftMaterials(player.equipment, materials);
  grantSpiritStones(player, Math.max(0,receipt.stones - (previous?.stones ?? 0)));
  if (receipt.chapter) {
    const chapter = player.journeys[chapterOneKey] ??= {flags:[],work:[]};
    if (!chapter.flags.includes('wolf')) chapter.flags.push('wolf');
  }
  player.journeys[wolfRewardKey] = receipt;
  return true;
}
