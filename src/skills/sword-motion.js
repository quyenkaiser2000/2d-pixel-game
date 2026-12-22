// Combat and server PvE movement both sample these curves in seconds.
// A free foot does not imply a free sword: busy times still gate the next cast.
import {techniques} from './sword-combo.js';
import {flyingSwordTiming} from './flying-sword.js';
import {getHeavenSwordProfile} from './heaven-sword.js';
import {moonSwordSweepStages} from './moon-sword.js';
import {goldenWolfEffect} from './golden-wolf.js';
import {swordDomainTiming} from './sword-domain.js';
import {heavenBladeTiming} from './heaven-blade.js';
import {swordArts} from './sword-arts.js';

export const dashAttackWindow = .115;
export const swordInputWindow = .18;

export const castLockDuration = Object.freeze({
  ...Object.fromEntries(Object.entries(swordArts).map(([action,{effect}])=>[action,effect.recoveryAt])),
  'heaven-sword': getHeavenSwordProfile().releaseAt,
  'moon-sword': moonSwordSweepStages[0].at,
  'golden-wolf': goldenWolfEffect.recoveryAt,
  'flying-sword': flyingSwordTiming.busy,
  'sword-domain': swordDomainTiming.busy,
  'heaven-blade': heavenBladeTiming.busy
});

function ramp(age, start, end) {
  const t = Math.max(0, Math.min(1, (age-start)/(end-start)));
  return t*t*(3-2*t);
}

export function meleeMoveRate(index, age) {
  const technique = techniques[index];
  if (!technique || age >= technique.end) return 1;
  return technique.mobility + (1-technique.mobility)*ramp(age,technique.release,technique.end);
}

export function castMoveRate(action, age) {
  const end = castLockDuration[action];
  if (!end || age >= end) return 1;
  switch (action) {
    case 'myriad-swords': {
      const {rootUntil,moveRate}=swordArts[action].effect;
      return moveRate*ramp(age,rootUntil,rootUntil+.12);
    }
    case 'rift-slash': {
      const {windup,duration}=swordArts[action].effect;
      return ramp(age,windup+duration,end);
    }
    case 'star-vortex': return .48+.52*ramp(age,.12,end);
    case 'flying-sword': return .45 + .55*ramp(age, .38, .68);
    case 'moon-sword': return .7 + .3*ramp(age, .16, end);
    case 'heaven-sword': return .5 + .5*ramp(age, .12, .36);
    case 'golden-wolf': return .45 + .55*ramp(age, .10, goldenWolfEffect.riseAt);
    // The domain and its floating blade stay at the take-off point.
    case 'sword-domain': return ramp(age, swordDomainTiming.firstPulse, end);
    case 'heaven-blade':
      return age < heavenBladeTiming.raised
        ? .38*(1-ramp(age,heavenBladeTiming.gather,heavenBladeTiming.raised))
        : ramp(age,heavenBladeTiming.strike,end);
    default: return 1;
  }
}
