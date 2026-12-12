import {flyingSwordEffect, flyingSwordTiming} from './flying-sword.js';
import {goldenWolfEffect} from './golden-wolf.js';
import {heavenBladeTiming} from './heaven-blade.js';
import {getHeavenSwordProfile} from './heaven-sword.js';
import {moonSwordSweepStages} from './moon-sword.js';
import {swordDomainCasterPose, swordDomainTiming} from './sword-domain.js';

// The same landmarks drive local and remote actors. A gesture can finish
// before the spell ends. Only the combat rules decide when input is allowed.
const heaven = getHeavenSwordProfile();
const sweep = moonSwordSweepStages[0].at;
export const castPoseDuration = Object.freeze({
  'flying-sword':flyingSwordTiming.busy,
  'golden-wolf':goldenWolfEffect.recoveryAt,
  'heaven-blade':heavenBladeTiming.busy,
  'heaven-sword':heaven.releaseAt,
  'moon-sword':sweep+.16,
  'sword-domain':swordDomainTiming.busy,
  'guardian-sword':.34,
  'sword-guard':.22
});

// Row and column in the directional attack sheets. Use the raised blade
// for summoning, the extended arm for pointing and a low cut for grounding.
const ready=[2,0], brace=[2,1], point=[2,2], recover=[2,3];
const crouch=[1,0], load=[1,1], lift=[1,2], high=[1,3];
const draw=[0,0], twist=[0,1], cut=[0,2], low=[0,3];

// [time in seconds, artwork, forward weight, knee bend]. Switch the actual
// drawing on the beat and ease the body's weight between adjacent keys.
const gestures = {
  'moon-sword':[
    [0,draw,0,.1],[.12,twist,-.5,.5],[sweep-.17,load,-.75,.8],
    [sweep-.08,twist,-.3,.6],[sweep,cut,.95,.22],[sweep+.09,low,.38,.12]
  ],
  'golden-wolf':[
    [0,ready,0,0],[.09,brace,-.25,.3],[goldenWolfEffect.riseAt,crouch,.52,1],
    [goldenWolfEffect.openAt,load,-.55,.62],[goldenWolfEffect.biteAt,lift,.8,0],
    [goldenWolfEffect.biteAt+.09,high,.28,.1]
  ],
  'heaven-sword':[
    [0,load,-.35,.55],[.11,lift,-.15,0],[.24,high,-.65,.1],
    [heaven.fallAt-.07,point,.8,.45],[heaven.fallAt,cut,.55,.65]
  ],
  'heaven-blade':[
    [0,crouch,0,.3],[.15,load,-.42,.86],[heavenBladeTiming.gather-.12,brace,-.65,.5],
    [heavenBladeTiming.gather,lift,-.48,.1],[heavenBladeTiming.raised,high,-.95,.24],
    [heavenBladeTiming.strike-.06,point,.5,.36],[heavenBladeTiming.strike,cut,1,1]
  ],
  'sword-domain':[
    [0,crouch,0,.75],[.1,load,-.55,.26],[.22,lift,-.15,0],
    [swordDomainTiming.release,high,.22,0],[swordDomainTiming.firstPulse,brace,.36,.28],
    [swordDomainTiming.busy-.055,ready,0,.62]
  ],
  'flying-sword':[
    [0,ready,0,0],[.11,load,-.4,.66],[.24,lift,-.35,.2],
    [flyingSwordEffect.summon-.11,brace,-.72,.5],[flyingSwordEffect.summon,point,.75,.18],
    [flyingSwordTiming.busy-.12,recover,.22,.1]
  ],
  'guardian-sword':[[0,brace,-.1,.26],[.085,lift,.25,.1],[.23,high,-.2,0]],
  'sword-guard':[[0,ready,0,.05],[.045,brace,-.48,.64],[.155,recover,.18,.15]]
};

export function swordCastPose(action,age,direction) {
  const duration=castPoseDuration[action];
  if (!(age>=0 && age<duration)) return;
  const keys=gestures[action];
  let index=0;
  while (index+1<keys.length && age>=keys[index+1][0]) index++;
  const [at,[row,frame],weight,knee]=keys[index];
  const next=keys[index+1];
  const t=(age-at)/((next?.[0] ?? duration)-at);
  const ease=t*t*(3-2*t);
  const lean=weight+((next?.[2] ?? 0)-weight)*ease;
  const bend=knee+((next?.[3] ?? 0)-knee)*ease;
  const liftPose=action==='sword-domain' && swordDomainCasterPose(direction,age);
  // A small pulse follows pairs of launches without restarting the windup.
  const volley=action==='flying-sword' && frame===2
    ? Math.sin((age-flyingSwordEffect.summon)*Math.PI/flyingSwordEffect.interval)*.13 : 0;
  return {action,direction,type:liftPose?'domain':'line',height:liftPose?.height ?? 0,
    row,frame,lean:lean+volley,bend,progress:age/duration};
}

// Contact can linger visually without delaying a queued action, moving the
// damage frame, or stopping the fighter's feet.
export function swordStrikePose(technique,age,freeze=0) {
  const {build,cue,strike,release,end}=technique;
  if (age<strike) {
    const load=Math.sin(Math.min(age/cue,1)*Math.PI*.5);
    const spring=Math.max(0,(age-cue)/(strike-cue));
    return {frame:age<build?0:1,lean:-load+.95*spring**2,bend:load*(1-.65*spring**2)};
  }
  if (age<release) {
    const t=freeze>0 ? 0 : (age-strike)/(release-strike);
    return {frame:2,lean:1-.55*t*t,bend:.38*(1-t),impact:1-t};
  }
  const t=Math.min(1,(age-release)/(end-release));
  return {frame:3,lean:.45*(1-t)**2,bend:.25*Math.sin(Math.PI*t),recovery:t};
}
