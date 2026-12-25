import {calculateCombatPower} from '../skills/combat-stats.js';
import {craneJourney,craneProfile} from './crane.js';
import {groundBranches} from './mount-stable.js';
import {petStats} from './linh-thu.js';

// The animal being inspected can differ from the one fighting, even within a species.
export function deployedPetPower(player) {
  for(const branch of [null,...groundBranches]){
    const roster=player.journeys?.[branch?.journey??craneJourney];
    const animal=roster?.slots?.find(a=>a?.deployed);
    if(animal) return petStats((branch?.profile??craneProfile)(player,animal),branch?.kind??'crane').power;
  }
  return 0;
}

export function totalCombatPower(player) {
  return calculateCombatPower(player.stats,player.spiritRoots)+deployedPetPower(player);
}
