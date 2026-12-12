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

// Each key directs the torso, knee, blade arm (degrees from the drawing)
// and the trailing silk separately. Projectiles remain on the simulation clock.
const wolf=goldenWolfEffect, domain=swordDomainTiming, blade=heavenBladeTiming;
const summon=flyingSwordEffect.summon;
const gestures = {
  'moon-sword':[
    [0,draw,0,.1,0,1],[.065,draw,-.24,.28,-9,2],[.12,twist,-.5,.5,4,3],
    [.22,twist,-.63,.6,13,5],[.34,crouch,-.7,.66,2,4],[sweep-.17,load,-.75,.8,-12,3],
    [sweep-.08,twist,-.3,.6,-8,4],[sweep-.035,cut,.31,.39,-29,6],
    [sweep,cut,.95,.22,0,9],[sweep+.045,cut,.82,.23,16,11],
    [sweep+.09,low,.38,.12,9,8],[sweep+.135,low,.07,.03,0,5]
  ],
  'golden-wolf':[
    [0,ready,0,0,0,1],[.05,brace,-.08,.16,6,2],[.10,brace,-.25,.3,14,3],
    [.16,crouch,.06,.68,-12,5],[wolf.riseAt,crouch,.52,1,0,7],
    [.32,crouch,.26,.84,10,6],[.44,load,-.26,.7,4,4],
    [wolf.openAt,load,-.55,.62,-8,3],[.65,load,-.72,.44,-16,4],
    [wolf.biteAt-.05,lift,.1,.25,22,6],[wolf.biteAt,lift,.8,0,0,10],
    [wolf.biteAt+.055,lift,.48,.08,-10,11],[.85,high,.28,.1,-6,8],[.89,high,.1,.04,0,5]
  ],
  'heaven-sword':[
    [0,crouch,0,.2,0,1],[.06,load,-.35,.55,-6,3],[.11,lift,-.15,0,17,5],
    [.17,lift,-.31,-.12,1,7],[.24,high,-.65,.1,-10,6],[.31,high,-.4,.16,4,5],
    [heaven.fallAt-.07,point,.38,.35,-19,6],[heaven.fallAt-.03,point,.8,.45,-6,8],
    [heaven.fallAt,cut,.75,.65,0,11],[.46,cut,.53,.49,8,9],[.5,low,.14,.11,1,6]
  ],
  'heaven-blade':[
    [0,crouch,0,.3,0,2],[.08,crouch,-.18,.56,6,3],[.15,load,-.42,.86,10,4],
    [.28,load,-.66,.97,-9,3],[blade.gather-.12,brace,-.65,.5,-10,2],
    [.49,brace,-.61,.34,-16,4],[blade.gather,lift,-.48,.1,18,6],
    [.64,lift,-.62,-.12,4,7],[.74,high,-.79,0,-4,6],[blade.raised,high,-.95,.24,-9,4],
    [.88,lift,-.58,.19,1,5],[blade.strike-.06,point,.17,.36,-30,6],
    [blade.strike-.03,point,.55,.54,-14,8],[blade.strike,cut,1,1,0,11],
    [blade.strike+.035,cut,.84,.88,10,10],[blade.strike+.06,low,.47,.55,6,8]
  ],
  'sword-domain':[
    [0,crouch,0,.75,0,1],[.06,crouch,-.38,.84,6,2],[.1,load,-.55,.26,2,4],
    [.16,load,-.3,.11,-15,5],[.22,lift,-.15,0,12,7],[.30,lift,-.1,-.13,-2,8],
    [.39,high,.04,-.1,-8,7],[.49,high,.1,-.1,-6,5],
    [domain.release,high,.22,0,0,4],[.65,lift,.38,.03,11,6],[.72,point,.41,.17,-16,8],
    [domain.firstPulse,brace,.36,.28,-7,10],[.84,brace,.15,.51,4,8],
    [domain.busy-.055,ready,0,.62,7,6],[.92,ready,0,.24,0,4]
  ],
  'flying-sword':[
    [0,ready,0,0,0,1],[.06,crouch,-.22,.41,7,2],[.11,load,-.4,.66,0,4],
    [.19,lift,-.5,.44,12,5],[.24,lift,-.35,.2,-3,7],[.33,high,-.44,.35,-8,5],
    [summon-.11,brace,-.72,.5,-8,4],[summon-.04,brace,-.31,.46,-16,5],
    [summon,point,.75,.18,0,8],[.62,point,.51,.25,4,10],[.79,point,.57,.21,-3,7],
    [.96,point,.43,.28,2,8],[1.14,point,.5,.22,-2,6],[1.31,point,.35,.25,3,7],
    [flyingSwordTiming.busy-.12,recover,.22,.1,7,6],[1.51,recover,.06,.04,0,4]
  ],
  'guardian-sword':[
    [0,brace,-.1,.26,0,1],[.04,brace,-.29,.45,-12,2],[.085,lift,.25,.1,15,5],
    [.13,lift,.31,-.04,3,7],[.17,lift,.14,-.1,-7,8],[.23,high,-.2,0,-7,6],
    [.28,high,-.15,.14,5,4],[.31,high,-.05,.05,1,3]
  ],
  'sword-guard':[
    [0,ready,0,.05,0,1],[.026,ready,-.15,.26,6,2],[.05,brace,-.48,.64,11,3],
    [.08,brace,-.56,.71,-3,5],[.11,brace,-.34,.49,-10,7],[.14,recover,.14,.23,-8,6],
    [.17,recover,.18,.15,4,5],[.20,recover,.05,.04,0,3]
  ]
};

// Start, set the feet, load, pull through, contact, follow through, settle.
// Angles reset when switching artwork. Interpolating across that boundary
// would draw an arm rotating backwards immediately before contact.
function strikeKeys({build, cue, strike, release, end}, a, b, c, d, angles) {
  const drive=strike-cue, follow=release-strike, rest=end-release;
  const at=[0,build*.55,build,cue,cue+drive*.46,cue+drive*.75,
    strike,strike+follow*.31,strike+follow*.64,release,release+rest*.35,release+rest*.72];
  const art=[a,a,b,b,b,c,c,c,c,d,d,d];
  const lean=[0,-.26,-.53,-1,-.76,.13,1,.97,.71,.45,.22,.04];
  const bend=[.04,.36,.69,1,.8,.46,.38,.25,.1,0,.21,.13];
  const silk=[1,2,3,4,3,5,9,11,10,8,6,4];
  return at.map((t,i)=>[t,art[i],lean[i],bend[i],angles[i],silk[i]]);
}
const strikeTracks=new WeakMap();
function strikeTrack(technique) {
  let keys=strikeTracks.get(technique);
  if (!keys) {
    keys=technique.spriteRow===0
      ? strikeKeys(technique,draw,twist,cut,low,[0,7,5,15,5,-30,0,9,15,10,5,0])
      : technique.spriteRow===1
      ? strikeKeys(technique,crouch,load,lift,high,[0,-8,-5,-13,-6,35,0,-11,-16,-8,-3,0])
      : strikeKeys(technique,ready,brace,point,recover,[0,6,3,-7,-10,-5,0,2,4,5,2,0]);
    strikeTracks.set(technique,keys);
  }
  return keys;
}

function sample(keys,age,duration) {
  let index=0;
  while (index+1<keys.length && age>=keys[index+1][0]) index++;
  const [at,art,weight,knee,arm,silk]=keys[index];
  const next=keys[index+1];
  const t=(age-at)/((next?.[0] ?? duration)-at);
  const ease=t*t*(3-2*t);
  return {row:art[0],frame:art[1],key:index,lean:weight+((next?.[2] ?? 0)-weight)*ease,
    bend:knee+((next?.[3] ?? 0)-knee)*ease, arm:next?.[1]===art ? arm+(next[4]-arm)*ease : arm,
    silk:silk+((next?.[5] ?? 2)-silk)*ease};
}

export function swordCastPose(action,age,direction) {
  const duration=castPoseDuration[action];
  if (!(age>=0 && age<duration)) return;
  const pose=sample(gestures[action],age,duration);
  const liftPose=action==='sword-domain' && swordDomainCasterPose(direction,age);
  if (action==='flying-sword' && pose.frame===2 && pose.row===2) {
    pose.lean+=Math.sin((age-summon)*Math.PI/flyingSwordEffect.interval)*.13;
  }
  return {...pose,action,direction,type:liftPose?'domain':'line',height:liftPose?.height ?? 0,progress:age/duration};
}

export function swordStrikePose(technique,age,freeze=0) {
  const {strike,release,end}=technique;
  const pose=sample(strikeTrack(technique),Math.min(age,end),end);
  if (age>=strike && age<release) {
    pose.impact=1-(age-strike)/(release-strike);
    if (freeze>0) Object.assign(pose,{lean:1,bend:.38,arm:0,impact:1});
  }
  if (age>=release) pose.recovery=Math.min(1,(age-release)/(end-release));
  return pose;
}
