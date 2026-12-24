import {batGateStop,canCrossIce,canWalk,iceCheckpoint,iceGates,iceStageAt,spawn} from '../src/maps/dong-bang-mach/layout.js';
import {padAt,chargeMs} from '../src/maps/dong-bang-mach/crystal-pads.js';
import {iceBatIds} from '../src/maps/dong-bang-mach/bat-rules.js';

// One passage per dungeon run. Roost identities outlive respawns, separately
// from per-kill drops and the player's own daily quest counter.
export function createIcePassage({requiresClear=false}={}) {
  const progress={crystal:false,bats:0,camp:false};
  const fallen=new Set();
  const walk=(x,y)=>canCrossIce(x,y,progress);
  let started,owners;

  function openCrystal() {
    progress.crystal=true;
    delete progress.ritual;
    owners=started=undefined;
  }

  // Sample the whole room together, after authoritative movement. Each account
  // has one seat, even while a previous socket is winding down on reconnect.
  function channel(members,now) {
    if (requiresClear || progress.crystal) return;
    const seats=new Map();
    for (const member of members) {
      if (member.accountId!=null && !member.disconnectUntil) seats.set(member.accountId,member);
    }
    const required=seats.size;
    if (!required) {
      owners=started=undefined;
      delete progress.ritual;
      return;
    }
    const onPad=[];
    let mask=0;
    for (const player of seats.values()) {
      const {health,state}=player;
      if (!state || health.deadUntil || state.j || state.da) continue;
      const index=padAt(state.x,state.y,required);
      if (index<0) continue;
      onPad[index]=player.id;
      mask|=1<<index;
    }
    // A swap or a replacement must start a new hold, even if every pad
    // is occupied again by the very next sample.
    if (mask!==2**required-1) {
      owners=started=undefined;
    } else if (owners?.length!==required || onPad.some((id,i)=>owners[i]!==id)) {
      started=now;
      owners=onPad;
    }
    const elapsed=started===undefined?0:Math.max(0,now-started);
    if (elapsed>=chargeMs) openCrystal();
    else progress.ritual={required,mask,durationMs:chargeMs,charge:Math.floor(elapsed/chargeMs*1000)/1000};
  }

  function advance({x,y}) {
    if (!progress.camp && progress.bats===iceBatIds.length &&
      (Math.hypot(x-iceCheckpoint.x,y-iceCheckpoint.y)<420 || iceStageAt(x,y)>=6)) progress.camp=true;
  }

  function enableRitual() { requiresClear=false; }

  function defeat(id) {
    if (!progress.crystal || !iceBatIds.includes(id)) return;
    fallen.add(id);
    progress.bats=fallen.size;
  }

  // Only a server-stored run position may restore gates after the room
  // has been unloaded. A movement packet can never authorize a crossing.
  function restore(position) {
    if (!Number.isFinite(position?.x) || !Number.isFinite(position.y) || !canWalk(position.x,position.y)) return;
    // Stored coordinates are rounded. A point just south of the collision
    // margin can round onto the barrier itself without crossing its centre.
    if (!walk(position.x,position.y)) {
      if (position.y>=iceGates.mine.y) {
        const south={x:position.x,y:iceGates.mine.y+12};
        return walk(south.x,south.y)?south:undefined;
      }
      openCrystal();
      if (!walk(position.x,position.y)) {
        // Either axis can round a saved foot into the diagonal contact band.
        const stop=batGateStop(position.y);
        if (Math.abs(position.y-iceGates.bats.y)<=iceGates.bats.dy && position.x>=stop-3 && position.x<stop) {
          const east={x:stop+2,y:position.y};
          return walk(east.x,east.y)?east:undefined;
        }
        iceBatIds.forEach(defeat);
      }
    }
    advance(position);
    return position;
  }

  return {progress,canWalk:walk,channel,enableRitual,advance,defeat,restore,
    reentry:()=>progress.camp ? {...iceCheckpoint} : {x:spawn[0],y:spawn[1]}};
}
