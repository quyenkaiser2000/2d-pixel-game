import {graphics} from '../engine/graphics.js';
import {directions,directionFromVector} from '../characters/directions.js';
import {playCombatCue} from './combat-sound.js';
import {kickCamera} from './camera-kick.js';

// World pixels and seconds. Each beat has one outgoing impulse and a small
// return along the same axis. Rapid pulses do not restart a larger impulse.
const kicks={
  'hoanh-tram':[.85,.108], 'nghich-vu':[1.24,.135], 'xuyen-tuyet':[2.12,.174],
  'sword-lunge':[1.65,.13], 'guardian-sword':[.57,.10],
  'moon-sword':[1.24,.14], 'moon-recall':[2.1,.185],
  'sword-sweep':[2.55,.2], 'heaven-sword':[2.48,.218], 'heaven-blade':[2.7,.224],
  'myriad-swords':[2.8,.25], 'rift-slash':[2.15,.16], 'star-vortex':[2.28,.21],
  'flying-sword':[.45,.08], 'flying-blast':[2,.17],
  'sword-domain':[1.15,.145], 'domain-blast':[2.44,.205],
  wind:[1,.15], guard:[1.08,.13], critical:[1.56,.15], hurt:[1.12,.14]
};

export function swordKick(effects,kind,direction,scale=1) {
  const {impact,reducedEffects}=effects;
  if (!graphics.shake || !impact || reducedEffects?.matches || !Object.hasOwn(kicks,kind)) return;
  const [volume,life]=kicks[kind];
  const force=Math.min(2.8,volume*scale);
  // Chém gió không rung. Đòn càng nặng càng thêm rung ngang cho dằn tay.
  if (kind!=='wind') kickCamera(directions[direction],volume*scale*(volume>2 ? 1.75 : 1.5),life*1.45,{rough:volume>1.6 ? .42 : .16});
  if (impact.age<impact.life && (impact.force*(1-impact.age/impact.life)**2>force ||
      (impact.age<.07 && impact.force>=force))) return;
  Object.assign(impact,{age:0,life,direction:directions[direction]?direction:2,force,sword:true});
}

const still={x:0,y:0,wind:0,axis:directions[1]};

// Add only to the final, pixel-snapped view, never the camera's follow target.
export function cameraRecoil({impact,reducedEffects},density=1,legacy) {
  if (!graphics.shake || !impact || reducedEffects?.matches || !(impact.age<impact.life)) return still;
  const {age,life,force,direction}=impact;
  const axis=directions[direction] ?? directions[2];
  const t=age/life, falloff=(1-t)**2;
  if (impact.sword) {
    const push=Math.min(force,5/density)*falloff*Math.cos(t*Math.PI*1.75);
    return {x:axis.x*push,y:axis.y*push,wind:force*falloff,axis};
  }
  // Non-sword sources retain their map's original movement.
  if (legacy==='axis') {
    const push=force*falloff;
    return {x:axis.x*push*Math.cos(age*47),y:push*(axis.y*Math.cos(age*47)+.39*Math.sin(age*58)),wind:push,axis};
  }
  if (!legacy) return still;
  const x=Math.sin(age*(legacy==='sect'?49:46))*force*falloff;
  return {x,y:x*(legacy==='sect' ? .42 : .45)};
}

export const swordFighter=actor=>actor && !actor.bodyStance && !actor.talismanStance;

// A timing accent is cosmetic only. Compare the confirmed contact and dash
// start on one clock, never the packet's arrival time to an arena timestamp.
export function timedDodge(dash,contactMs,local=false) {
  const start=local ? dash?.localStart : dash?.arenaStart;
  if (!Number.isFinite(start) || !Number.isFinite(contactMs) || dash.swordLunge) return false;
  const age=contactMs-start;
  return age>=0 && age<=80;
}

export function showDodge(hero,dash,effects,contactMs,local=false) {
  if (!swordFighter(hero)) return;
  const perfect=timedDodge(dash,contactMs,local);
  hero.combatTip={text:perfect?'Né hoàn hảo':'Né',at:performance.now()};
  const direction=dash?.direction || hero.direction;
  effects.accent?.(hero.x,hero.y,15+(hero.jumpHeight||0),direction,perfect?'perfect':'dodge');
  playCombatCue(perfect?'sword-perfect':'sword-dodge');
  return perfect;
}

export function recoilActor(actor,source,now,heavy=false) {
  if (!swordFighter(actor) || actor.hp<=0 || (actor.pvpReaction?.down && actor.pvpReaction.until>now)) return;
  const direction=(source && directionFromVector(actor.x-source.x,actor.y-source.y)) || -actor.direction || 2;
  actor.pvpReaction={type:'hit',axis:directions[direction] ?? directions[2],at:now,flashAt:now,
    until:now+(heavy?190:135),heavy};
  return direction;
}
