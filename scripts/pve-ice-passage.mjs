import {canCrossIce,canWalk,iceCheckpoint,iceCrystal,iceStageAt,spawn} from '../src/maps/dong-bang-mach/layout.js';
import {iceBatIds} from '../src/maps/dong-bang-mach/bat-rules.js';

// One passage per dungeon run. Roost identities outlive respawns, separately
// from per-kill drops and the player's own daily quest counter.
export function createIcePassage() {
  const progress={crystal:false,bats:0,camp:false};
  const fallen=new Set();
  const walk=(x,y)=>canCrossIce(x,y,progress);

  function advance({x,y}) {
    if (!progress.crystal && Math.hypot(x-iceCrystal.x,y-iceCrystal.y)<=115) progress.crystal=true;
    if (!progress.camp && progress.bats===iceBatIds.length &&
      (Math.hypot(x-iceCheckpoint.x,y-iceCheckpoint.y)<420 || iceStageAt(x,y)>=6)) progress.camp=true;
  }

  function defeat(id) {
    if (!progress.crystal || !iceBatIds.includes(id)) return;
    fallen.add(id);
    progress.bats=fallen.size;
  }

  // Only a server-stored run position may restore gates after the room
  // has been unloaded. A movement packet can never authorize a crossing.
  function restore(position) {
    if (!Number.isFinite(position?.x) || !Number.isFinite(position.y) || !canWalk(position.x,position.y)) return;
    if (!walk(position.x,position.y)) {
      progress.crystal=true;
      if (!walk(position.x,position.y)) iceBatIds.forEach(defeat);
    }
    advance(position);
  }

  return {progress,canWalk:walk,advance,defeat,restore,
    reentry:()=>progress.camp ? {...iceCheckpoint} : {x:spawn[0],y:spawn[1]}};
}
