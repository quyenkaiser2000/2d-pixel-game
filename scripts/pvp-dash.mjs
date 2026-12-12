import {directions} from '../src/characters/directions.js';
import {dashDodgeSeconds, dashLanding} from '../src/net/pvp-rules.js';
import {swordDomainPvpControl} from '../src/skills/sword-domain.js';

export function observeGroundDash(state, prior, previous, at, canWalk) {
  const {da} = state;
  if (!da || state.j || da[1] >= dashDodgeSeconds) return;
  if (previous && prior?.da?.[0] === da[0] && da[1] >= prior.da[1] &&
      Math.hypot(state.x-prior.x,state.y-prior.y) < 160) return previous;
  return {
    endsAt:at + (dashDodgeSeconds-da[1])*1000,
    origin:{x:state.x, y:state.y},
    landing:dashLanding(state.x,state.y,directions[da[0]],da[1],canWalk)
  };
}

export function meleeTargetAt(history, at) {
  const sample = history.findLast(entry => entry.at <= at);
  if (!sample || at - sample.at > 500) return;
  const dash = sample.dash ?? (sample.airDash?.endsAt > at ? sample.airDash : undefined);
  return {
    position:sample,
    point:dash?.landing ?? sample,
    dodging:Boolean(dash && at < dash.endsAt)
  };
}

export function arenaTargetAt(history, at, canWalk) {
  const before = history.findLastIndex(entry => entry.at <= at);
  const sample = history[before];
  if (!sample || at - sample.at > 250) return;
  const dash = sample.dash ?? sample.airDash;
  if (dash?.endsAt > at) return {position:sample, origin:dash.origin, point:dash.landing, dodging:true};
  const next = history[before + 1];
  if (!next || next.teleport || next.dash || next.airDash || next.at - sample.at > 150) return {position:sample, point:sample};
  const fraction = (at - sample.at) / (next.at - sample.at);
  const point = {x:sample.x + (next.x - sample.x) * fraction, y:sample.y + (next.y - sample.y) * fraction};
  return {position:sample, point:canWalk(point.x, point.y) ? point : sample};
}

export function dodgesDomainControl(dash, at) {
  if (!dash || dash.landing.blocked) return false;
  const elapsed = at - (dash.endsAt - dashDodgeSeconds*1000);
  return elapsed >= swordDomainPvpControl.dodgeStartMs && elapsed <= swordDomainPvpControl.dodgeEndMs;
}
