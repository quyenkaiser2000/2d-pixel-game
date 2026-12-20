import {equippedFlightLevel} from '../characters/artifact-catalog.js';

// Equipment can change without reloading the map. Keep NPCs on the ground.
export function playerTerrain(terrain,player) {
  const canLand=terrain.canWalk;
  return {...terrain,canLand,canWalk:(x,y)=>canLand(x,y,equippedFlightLevel(player)>0)};
}
