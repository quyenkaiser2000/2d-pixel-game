import {dashDodgeSeconds,inStrikeArea} from '../src/net/pvp-rules.js';
import {inKheDrillStrike,kheDrillTarget,nearKheDrill} from '../src/maps/khe-truc-drill.js';

const windupMs=1000,counterMs=3200;

export function startKheDrill(player,now) {
  const {state}=player;
  if (!player.play || !nearKheDrill(player.map,state) || player.health.deadUntil || state.mt || state.da || state.j) return;
  if (['windup','counter','complete'].includes(player.kheDrill?.phase)) return;
  const dx=state.x-kheDrillTarget.x,dy=state.y-kheDrillTarget.y;
  const distance=Math.hypot(dx,dy);
  if (distance<14) return;
  player.kheDrill={phase:'windup',dx:dx/distance,dy:dy/distance,startsAt:now,deadline:now+windupMs};
}

export function advanceKheDrill(player,now) {
  const drill=player.kheDrill;
  if (!drill || now<drill.deadline) return;
  if (drill.phase==='counter') { drill.phase='missed'; return; }
  if (drill.phase!=='windup') return;
  // A dash must start from inside the marked strip during the windup.
  const dodge=player.trail.some(({dash})=>dash && dash.endsAt-dashDodgeSeconds*1000>=drill.startsAt &&
    dash.endsAt-dashDodgeSeconds*1000<=drill.deadline && inKheDrillStrike(dash.origin,drill) &&
    !inKheDrillStrike(dash.landing,drill));
  if (!player.state || !dodge || inKheDrillStrike(player.state,drill)) {
    drill.phase='missed';
    return;
  }
  drill.phase='counter';
  drill.deadline=now+counterMs;
}

export function counterKheDrill(player,state,axis,technique,at) {
  const drill=player.kheDrill;
  if (drill?.phase!=='counter' || at>drill.deadline ||
      !inStrikeArea(state,axis,technique,kheDrillTarget.x,kheDrillTarget.y,9)) return false;
  drill.phase='complete';
  return true;
}
