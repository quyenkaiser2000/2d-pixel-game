import {createSwordsman} from '../src/characters/swordsman.js';
import {fieldSpeedActive} from '../src/characters/field-supplies.js';
import {directions} from '../src/characters/directions.js';
import {mountBoost} from './mount-combat.mjs';
import {isMounted} from '../src/characters/mounts.js';
import {traceWalk} from '../src/engine/walk-collision.js';
import {sharedPveMaps} from '../src/maps/shared-pve.js';
import {dashDistance,dashDodgeSeconds,dashProgress} from '../src/net/pvp-rules.js';
import {dashStaminaCost} from '../src/skills/combat-stats.js';
import {phaPhongKiemEffect} from '../src/skills/pha-phong-kiem.js';
import {techniques} from '../src/skills/sword-combo.js';
import {swordStaminaReward} from '../src/skills/sword-practice.js';
import {castLockDuration,castMoveRate,dashAttackWindow,meleeMoveRate} from '../src/skills/sword-motion.js';

const idle={x:0,y:0};
const inputTimeout=240;
// Tự đi theo đường đã báo thì mạng khựng một nhịp vẫn đi tiếp, để không tụt lại sau màn hình.
const routeTimeout=600;
const jumpDuration=.48;
const finitePair=value=>Array.isArray(value) && value.length===2 && value.every(Number.isFinite);

// Màn hình đi trước máy chủ một nhịp mạng nên có thể đã qua khúc rẽ mà ở đây chưa tới.
// Giữ các điểm rẽ đó, nếu không nhân vật đi tắt thẳng vào góc rồi mắc lại.
function turnsBefore(held,asked){
  let first,tail;
  for(let node=held;node;node=node.next){
    if(node.x===asked.x && node.y===asked.y){
      if(!tail) return asked;
      tail.next=asked;
      return first;
    }
    const copy={x:node.x,y:node.y};
    if(tail) tail.next=copy; else first=copy;
    tail=copy;
  }
  return asked;
}

export function createPveMotion(player,{canWalk,origin,now}) {
  let axes=idle, waypoint, paused, activeUntil=now, last=now, dash, jump, nextDash=0, nextJump=0, staminaDelay=0;
  let melee, mounted, sequence=0, acknowledgment;
  const autoRun={
    target(hero){
      while(waypoint && waypoint.x===hero.x && waypoint.y===hero.y) waypoint=waypoint.next;
      return waypoint;
    },
    cancel(){waypoint=paused=undefined;}
  };
  const terrain={canWalk,resolveStep:sharedPveMaps.get(player.map)?.resolveStep};
  const character=createSwordsman([origin.x,origin.y],terrain,()=>false,{axes:()=>axes},
    undefined,player,undefined,autoRun);
  const {hero}=character;
  const practice = player.swordPractice ??= {};
  hero.stamina=Math.min(player.stats.maxStamina,player.health?.pveStamina??player.stats.maxStamina);

  // Only the first validated pose sets the attack clock. Later samples cannot
  // speed it up by omitting f or reporting that recovery has already ended.
  function beginMelee(index,age,now) {
    melee={index,at:now-age*1000};
    mounted=undefined;
    // The first attack pose ends a ground dash at the combo window. If
    // packets were batched, advance to the window first on the server clock.
    if (dash && !jump && dash.age>=dashAttackWindow) dash=undefined;
  }

  function activeCast(time) {
    const cast=player.swordPose;
    return cast && cast.at<=time && time<cast.at+(castLockDuration[cast.action]??0)*1000 ? cast : undefined;
  }

  function swordRate(time) {
    const cast=activeCast(time);
    if (cast) return castMoveRate(cast.action,(time-cast.at)/1000);
    if (!melee) return 1;
    const age=(time-melee.at)/1000;
    if (age<techniques[melee.index].end) return meleeMoveRate(melee.index,age);
    melee=undefined;
    return 1;
  }

  function canInterrupt(now) {
    // Allow the same packet jitter as the server's blade lock.
    if (activeCast(now+40)) return false;
    return !melee || melee.at+techniques[melee.index].release*1000<=now+40;
  }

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
    const limit=Math.min(now,time+(waypoint?routeTimeout:inputTimeout)+66);
    while (time<limit) {
      const end=Math.min(limit,time+1000/60);
      const dt=(end-time)/1000;
      time=end;
      if (time>=staminaDelay) hero.stamina=Math.min(player.stats.maxStamina,hero.stamina+20*dt);
      if (player.health.deadUntil || player.stunUntil>time || player.knockdownUntil>time) {
        axes=idle;
        waypoint=paused=dash=jump=mounted=melee=undefined;
        hero.stride=0;
        continue;
      }
      if (time>activeUntil) {
        axes=idle;
        paused=waypoint??paused;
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
        const duration=melee && !jump ? dashAttackWindow : dashDodgeSeconds;
        dash.age=Math.min(duration,old+dt,jump ? old+jumpDuration-jump.age : Infinity);
        const length=dashDistance(dash.axis)*(dashProgress(dash.age)-dashProgress(old));
        if (step(dash.axis.x*length,dash.axis.y*length) || dash.age>=duration) dash=undefined;
      } else if (jump && !jump.usedDash && jump.axis) {
        const duration=Math.min(dt,jumpDuration-jump.age)*.82;
        step(jump.axis.x*91*duration,jump.axis.y*68*duration);
      } else if (!jump && !player.health.meditator) {
        hero.mounted=mounted;
        hero.lootSpeedBoost=fieldSpeedActive(player.lootSpeedUntil,player.health.lastCombatAt,time);
        hero.deerBoost=mountBoost(player,'deer',time);
        hero.tigerBoost=mountBoost(player,'tiger',time);
        hero.craneRate=mountBoost(player,'crane',time);
        character.move(dt,swordRate(time)*(player.tideSlowUntil>time?.55:1));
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
    const held=waypoint??paused;
    paused=undefined;
    waypoint=(!axes.x && !axes.y && finitePair(to) && canWalk(...to)) ? {x:to[0],y:to[1]} : undefined;
    const asked=waypoint;
    if(asked) waypoint=turnsBefore(held,asked);
    // Only queue destinations. Each segment still uses server time and collision checks.
    if(asked && Array.isArray(sample.ahead)){
      let tail=asked;
      for(const pair of sample.ahead.slice(0,3)){
        if(!finitePair(pair) || !canWalk(...pair)) break;
        tail.next={x:pair[0],y:pair[1]};
        tail=tail.next;
      }
    }
    activeUntil=now+(waypoint?routeTimeout:inputTimeout);
    mounted=!dash && !jump && !player.swordLunge && !sample.f && canInterrupt(now) && !player.health.meditator && isMounted(sample.mt)
      ? sample.mt : undefined;
    return true;
  }

  function action(name, d, now) {
    advance(now);
    if (player.health.deadUntil || player.stunUntil>now || player.knockdownUntil>now ||
        player.swordLunge || player.health.meditator || dash || !canInterrupt(now)) return false;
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
      practice.dashUntil=now+1200;
      nextDash=now+580;
    } else return false;
    axes=idle;
    waypoint=paused=mounted=melee=undefined;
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
    waypoint=paused=dash=jump=mounted=melee=undefined;
    activeUntil=now;
    acknowledgment=undefined;
    return true;
  }

  function recoverStamina(amount) {
    hero.stamina=Math.min(player.stats.maxStamina,hero.stamina+amount);
    if (player.health) player.health.pveStamina=hero.stamina;
  }

  // Chỉ dùng sự kiện trúng đích đã được máy chủ xác nhận.
  function recoverSwordStamina(event, now, pending = 0) {
    if (player.health.deadUntil) return;
    const sword = player.sword;
    const archive = pending ? {passives:sword?.passives, mastery:{[event.skill]:(sword?.mastery?.[event.skill] ?? 0) + pending}} : sword;
    const amount = swordStaminaReward(practice,archive,event,now);
    if (amount > 0) recoverStamina(amount);
  }

  return {input,action,advance,snapshot,relocate,recoverStamina,recoverSwordStamina,stamina:()=>hero.stamina,ack:()=>acknowledgment,
    beginMelee,canInterrupt,
    resetSequence(){ sequence=0; acknowledgment=undefined; axes=idle; waypoint=paused=undefined; }};
}
