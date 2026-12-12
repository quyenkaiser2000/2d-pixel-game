import {craneJourney,mountSlotCount} from './crane.js';
import {deerJourney} from './deer.js';

export function mountStableSlots(player) {
  const crane=player?.journeys?.[craneJourney]?.slots;
  const deer=player?.journeys?.[deerJourney]?.slots;
  return Array.from({length:mountSlotCount-1},(_,index)=>crane?.[index]??deer?.[index]??null);
}

export function setMountCompanion(player,companion,deployed) {
  if (deployed) {
    for (const mount of mountStableSlots(player)) if (mount && mount!==companion) mount.deployed=false;
  }
  companion.deployed=deployed;
}
