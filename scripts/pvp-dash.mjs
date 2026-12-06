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

export function dodgesDomainControl(dash, at) {
  if (!dash || dash.landing.blocked) return false;
  const elapsed = at - (dash.endsAt - dashDodgeSeconds*1000);
  return elapsed >= swordDomainPvpControl.dodgeStartMs && elapsed <= swordDomainPvpControl.dodgeEndMs;
}
