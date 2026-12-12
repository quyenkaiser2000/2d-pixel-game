import {createSwordsman} from '../src/characters/swordsman.js';
import {fieldSpeedActive} from '../src/characters/field-supplies.js';
import {directions} from '../src/characters/directions.js';
import {groundBranches} from '../src/characters/mount-stable.js';
import {isMounted} from '../src/characters/mounts.js';
import {traceWalk} from '../src/engine/walk-collision.js';
import {dashDistance,dashDodgeSeconds,dashProgress} from '../src/net/pvp-rules.js';
import {dashStaminaCost} from '../src/skills/combat-stats.js';
import {phaPhongKiemEffect} from '../src/skills/pha-phong-kiem.js';

const idle={x:0,y:0};
const inputTimeout=240;
const jumpDuration=.48;
const finitePair=value=>Array.isArray(value) && value.length===2 && value.every(Number.isFinite);

export function createPveMotion(player,{canWalk,origin,now}) {
  let axes=idle, waypoint, activeUntil=now, last=now, dash, jump, nextDash=0, nextJump=0, staminaDelay=0;
  let movingUntil=0, mounted, sequence=0, acknowledgment;
  const autoRun={target:()=>waypoint,cancel:()=>{ waypoint=undefined; }};
  const character=createSwordsman([origin.x,origin.y],canWalk,()=>false,{axes:()=>axes},
    undefined,player,undefined,autoRun);
  const {hero}=character;
  hero.stamina=Math.min(player.stats.maxStamina,player.health?.pveStamina??player.stats.maxStamina);

  function step(dx,dy) {
    const next=traceWalk(canWalk,hero.x,hero.y,dx,dy,1);
    hero.x=next.x;
    hero.y=next.y;
    if (dx || dy) hero.stride+=Math.hypot(dx,dy);
    return next.blocked;
  }

  function advance(now) {
    let time=last;
    last=Math.max(last,now);
    const limit=Math.min(now,time+inputTimeout+66);
    while (time<limit) {
      const end=Math.min(limit,time+1000/60);
      const dt=(end-time)/1000;
      time=end;
      if (time>=staminaDelay) hero.stamina=Math.min(player.stats.maxStamina,hero.stamina+20*dt);
      if (player.health.deadUntil || player.stunUntil>time || player.knockdownUntil>time) {
        axes=idle;
        waypoint=dash=jump=mounted=undefined;
        hero.stride=0;
        continue;
      }
      if (time>activeUntil) {
        axes=idle;
        waypoint=undefined;
      }
      const lunge=player.swordLunge;
      if (lunge && time>=lunge.at) {
        const {windup,duration}=phaPhongKiemEffect;
        const t=Math.max(0,Math.min(1,((time-lunge.at)/1000-windup)/(duration-windup)));
        const travel=lunge.travel*(1-(1-t)**2);
        const portion=Math.max(0,travel-(lunge.moved??0));
        lunge.moved=travel;
        if (portion && step(lunge.axis.x*portion,lunge.axis.y*portion)) lunge.blocked=true;
        mounted=undefined;
        continue;
      }
      if (dash) {
        const old=dash.age;
        dash.age=Math.min(dashDodgeSeconds,old+dt,jump ? old+jumpDuration-jump.age : Infinity);
        const length=dashDistance(dash.axis)*(dashProgress(dash.age)-dashProgress(old));
        if (step(dash.axis.x*length,dash.axis.y*length) || dash.age>=dashDodgeSeconds) dash=undefined;
      } else if (jump && !jump.usedDash && jump.axis) {
        const duration=Math.min(dt,jumpDuration-jump.age)*.82;
        step(jump.axis.x*91*duration,jump.axis.y*68*duration);
      } else if (!jump && !player.health.meditator && time>=movingUntil) {
        hero.mounted=mounted;
        hero.lootSpeedBoost=fieldSpeedActive(player.lootSpeedUntil,player.health.lastCombatAt,time);
        for (const branch of groundBranches) {
          const effect=player[branch.kind+'Effect'];
          hero[branch.kind+'Boost']=effect?.started<=time && time<effect.until &&
            branch.canUseSkill(player[branch.kind],mounted) ? effect.boost : 1;
        }
        hero.craneBoost=!mounted && player.craneBoostStarted<=time && time<player.craneBoostUntil;
        character.move(dt);
      }
      if (jump) {
        jump.age+=dt;
        if (jump.age>=jumpDuration) { jump=undefined; dash=undefined; }
      }
    }
    if (player.health) player.health.pveStamina=hero.stamina;
  }

  function input(sample, now) {
    if (!Number.isSafeInteger(sample.q) || sample.q<=sequence) return false;
    advance(now);
    sequence=sample.q;
    acknowledgment=[sequence,hero.x,hero.y];
    axes=finitePair(sample.move) ? {x:Math.max(-1,Math.min(1,sample.move[0])),y:Math.max(-1,Math.min(1,sample.move[1]))} : idle;
    const to=sample.to;
    waypoint=(!axes.x && !axes.y && finitePair(to) && canWalk(...to)) ? {x:to[0],y:to[1]} : undefined;
    activeUntil=now+inputTimeout;
    mounted=!dash && !jump && !player.swordLunge && !sample.f && !player.health.meditator && isMounted(sample.mt)
      ? sample.mt : undefined;
    return true;
  }

  function action(name, d, now) {
    advance(now);
    if (player.health.deadUntil || player.stunUntil>now || player.knockdownUntil>now ||
        player.swordLunge || player.health.meditator || dash) return false;
    const axis=Object.hasOwn(directions,d)?directions[d]:undefined;
    if (name==='jump' && (axis || d===0) && !jump && now>=nextJump) {
      jump={d,axis,age:0,usedDash:false};
      nextJump=now+(jumpDuration+.08)*1000;
    } else if (name==='dash' && axis && now>=nextDash && hero.stamina>=dashStaminaCost &&
        (!jump || (!jump.usedDash && jumpDuration-jump.age>=.06))) {
      dash={d,axis,age:0};
      if (jump) jump.usedDash=true;
      hero.stamina-=dashStaminaCost;
      staminaDelay=now+1000;
      nextDash=now+580;
    } else return false;
    axes=idle;
    waypoint=mounted=undefined;
    return true;
  }

  function snapshot() {
    const jumpProgress=jump && jump.age/jumpDuration;
    return {x:hero.x,y:hero.y,st:Math.round(hero.stride),mt:mounted,
      da:dash?[dash.d,dash.age]:0,
      j:jump?[4*22*jumpProgress*(1-jumpProgress),jumpProgress,Boolean(dash)]:undefined};
  }

  function relocate({x,y},now) {
    if (!canWalk(x,y)) return false;
    advance(now);
    Object.assign(hero,{x,y,stride:0,mounted:undefined});
    axes=idle;
    waypoint=dash=jump=mounted=undefined;
    activeUntil=now;
    acknowledgment=undefined;
    return true;
  }

  function recoverStamina(amount) {
    hero.stamina=Math.min(player.stats.maxStamina,hero.stamina+amount);
    if (player.health) player.health.pveStamina=hero.stamina;
  }

  return {input,action,advance,snapshot,relocate,recoverStamina,stamina:()=>hero.stamina,ack:()=>acknowledgment,
    holdWalking:until=>{ movingUntil=Math.max(movingUntil,until); },
    resetSequence(){ sequence=0; acknowledgment=undefined; axes=idle; waypoint=undefined; }};
}
