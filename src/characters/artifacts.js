import {realmAllows} from './realm.js';
import { cultivationBaseStats } from './spirit-root-stats.js';
import {getSpiritStones,spendSpiritStones} from './currency.js';
import {collectEquipmentStats} from './equipment.js';
import {canUseArtifact,getFlightGear,getArtifact,maxArtifactLevel} from './artifact-catalog.js';
export * from './artifact-catalog.js';

export function previewArtifact(player,id) {
  const item=getArtifact(id)??getFlightGear(id);
  if (!item) return null;
  const slot=getFlightGear(id)?'flightGear':'artifacts';
  const {materials}=player.equipment;
  const artifacts=player.equipment[slot];
  const level=artifacts.levels[id]??0;
  const equipped=artifacts.active===id;
  const unlocked=realmAllows(player,'artifacts') && canUseArtifact(player.tier,item);
  const maxed=level===maxArtifactLevel;
  const costs=maxed ? {} : level===0 ? item.recipe :
    {'linh-thiet':level, ...(level>=3?{frost:level-2}:{})};
  const stones=maxed ? 0 : level===0 ? item.stones : 5*level*(level+1)+Math.floor(item.stones/4);
  const enough=getSpiritStones(player)>=stones && Object.entries(costs).every(([key,n])=>(materials[key]??0)>=n);
  return {slot,item,level,equipped,unlocked,maxed,costs,stones,enough,canImprove:unlocked && !maxed && enough};
}

// Local play and the account API share all costs and checks. Crafting never
// replaces another equipped treasure or consumes a normal inventory slot.
export function applyArtifact(player,command) {
  const {id,action}=command??{};
  const view=previewArtifact(player,id);
  if (!view) return null;
  const {level,equipped,unlocked,canImprove,costs,stones}=view;
  const {equipped:gear,enhancements,materials}=player.equipment;
  const artifacts=player.equipment[view.slot];
  if (action==='craft' || action==='upgrade') {
    if (!canImprove || (action==='craft')!==(level===0)) return null;
    if (!spendSpiritStones(player,stones)) return null;
    for (const [key,n] of Object.entries(costs)) materials[key]-=n;
    artifacts.levels[id]=level+1;
  } else if (action==='equip' && unlocked && level && !equipped) {
    artifacts.active=id;
  } else if (action==='unequip' && equipped) {
    artifacts.active=null;
  } else return null;
  if (view.slot==='artifacts') player.stats=collectEquipmentStats(player.tier,gear,enhancements,artifacts, cultivationBaseStats(player));
  return {status:'success',action,id,level:artifacts.levels[id]};
}
