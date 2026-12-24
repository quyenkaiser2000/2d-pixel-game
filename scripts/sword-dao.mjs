import {petAttackRate} from '../src/characters/pet-battle.js';
import {
  createDaoState, daoActive, daoDefense, daoImpact, daoRangeScale, daoStatus,
  releaseDaoGuard, startDaoCast, tickDao
} from '../src/skills/dao-combat.js';
import {daoSkills} from '../src/skills/dao-catalog.js';
import {daoLevel} from '../src/skills/sword-dao.js';
import {swordForm} from '../src/skills/sword-forms.js';
import {swordSkillPower} from '../src/skills/sword-study.js';
import {traceWalk} from '../src/engine/walk-collision.js';
import {nearestInArea} from '../src/net/pvp-rules.js';
import {displacePlayer} from './sword-arts.mjs';

const skills=new Map(daoSkills.map(skill=>[skill.id,skill]));
const projectileSkills=new Set(['tam-tai-phi-kiem','truy-tinh-kiem','thien-ha-dao-quyen',
  'ngu-kiem-phi-hong','linh-kiem-ho-than','kiem-quang-phan-hoa','ban-menh-phi-kiem']);
const impactEffects=new Set(['tam-tai-phi-kiem','truy-tinh-kiem','phong-loi-bo-kiem','luu-tinh-kiem','kinh-hong-nhat-thuan','kim-cuong-tran-kiem',
  'kiem-quang-phan-hoa','ban-menh-phi-kiem','nhat-kiem-khai-thien']);
const aegis='kiem-cuong-bat-hoai';
const moves=new Set(['phong-loi-bo-kiem','kinh-hong-nhat-thuan']);
const options=(player,now)=>({now,dao:player.sword?.dao,level:daoLevel(player),
  equipped:id=>player.sword?.passives?.includes(id)===true});
function stateOf(player) {
  player.daoDirty=true;
  return player.daoState??={...createDaoState(),shieldReady:player.health.daoShieldReadyAt??0};
}

export const swordAreaScale=player=>daoRangeScale(options(player));

// Only enter this path AFTER the target has validated reach, lifetime and line of sight.
// All pulses of a cast share the same object, even when it hits players and monsters.
export function swordOffense(player,cast,target,multiplier,now,critical=false,noCrit=false) {
  multiplier*=petAttackRate(player,now);
  if (!cast?.swordId || (!player.sword?.dao && !skills.has(cast.swordId) && !player.sword?.passives?.length)) {
    return {multiplier,critical};
  }
  const result=daoImpact(stateOf(player),{...options(player,now),cast,id:cast.swordId,
    target,multiplier,critical,noCrit});
  const {refundQi,reduceDashMs,rain}=result;
  if (refundQi || reduceDashMs || rain || result.critical) {
    (player.daoProcs??=[]).push({refundQi,reduceDashMs,rain,critical:result.critical,
      x:target.x,y:target.y,targetId:target.id});
  }
  return result;
}

export function pveSwordOffense(player,target,multiplier,noCrit=false) {
  const {cast,now}=player.elementCast??{};
  const hit=swordOffense(player,cast,target,multiplier,now,cast?.swordId?cast.daoCritical:false,noCrit);
  if (skills.has(cast?.swordId)) {
    hit.multiplier*=swordSkillPower(player.points??0,cast.swordId,player.earlySkills);
  }
  return hit;
}

export function resetDao(player) {
  player.daoState=player.daoProcs=player.daoStatusKey=undefined;
  player.daoDirty=player.daoBusyUntil=player.daoMoveUntil=undefined;
}

export function createServerDao({locks,lockKey,swordLungeLocks,send,inPlayerRoom,terrainFor,artTargets,
    guarded,dealDamage,markCombat,practiceSword,firstDirectHit}) {
  function effect(player,now,action,{x,y,targetId},cast) {
    const event={t:'dao',m:player.map,a:player.id,action,at:now,origin:{x:player.state.x,y:player.state.y},
      x,y,targetId,skill:cast?.swordId,index:cast?.index,chain:cast?.chain};
    for (const [ws] of inPlayerRoom(player)) if (ws!==player.ws) send(ws,event);
  }

  function sync(player,now) {
    const status=daoStatus(player.daoState,now);
    const key=JSON.stringify(status);
    const events=player.daoProcs??[];
    if (!events.length && key!==player.daoStatusKey) events.push({});
    for (const event of events) {
      if (event.reduceDashMs) {
        const name=player.account??player.id;
        if (swordLungeLocks.has(name)) swordLungeLocks.set(name,swordLungeLocks.get(name)-event.reduceDashMs);
      }
      if (event.rain) effect(player,now,'dao-rain',event);
      if (event.critical) effect(player,now,'dao-crit',event);
      if (event.reflect) effect(player,now,'dao-reflect',event);
      send(player.ws,{t:'dao-status',m:player.map,at:now,...status,...event});
    }
    player.daoDirty=false;
    player.daoStatusKey=key;
    player.daoProcs=undefined;
  }

  function defense(player,damage,now,{attackerId,cast,castKey,projectile,blocked,reflected,attacker}={}) {
    if (!player.daoState && !player.sword?.dao && !player.sword?.passives?.length) return {damage};
    const shield=player.daoState?.guard?.id===aegis;
    const result=daoDefense(stateOf(player),{...options(player,now),damage,hp:player.health.hp,
      maxHp:player.stats.maxHp,attackerId,castKey:castKey??cast,blocked,reflected,guardSince:player.guard.since,
      projectile:projectile??projectileSkills.has(cast?.swordId)});
    player.health.daoShieldReadyAt=player.daoState.shieldReady;
    // Người xung quanh không có số liệu khiên, nên báo cho họ lúc khiên vỡ.
    if (shield && !player.daoState.guard) {
      const event={t:'dao',m:player.map,a:player.id,action:aegis,at:now,phase:'release',origin:{x:player.state.x,y:player.state.y}};
      for (const [ws] of inPlayerRoom(player)) if (ws!==player.ws) send(ws,event);
    }
    if (result.cast) practiceSword(player,result.cast,attackerId??'guard');
    if (result.reflect && attackerId) {
      (player.daoProcs??=[]).push({reflect:result.reflect,targetId:attackerId,x:attacker?.x??player.state.x,y:attacker?.y??player.state.y});
    }
    return result;
  }

  function targets(player,cast,now) {
    return Array.from(artTargets(player,cast,now,now,player.state),target=>{
      const other=target.victim;
      if (other) return {...target,id:other.id,y:target.y-2,radius:12,hp:other.health.hp,maxHp:other.stats.maxHp};
      // Match flightTarget in the client's PvP adapter: lock the near edge, not a boss's center.
      const point=target.key==='wolf' ? target : nearestInArea(player.state,target,target.radius??0);
      return {...target,...point,id:target.key,aimX:target.x,aimY:target.y};
    });
  }

  function hit(player,now,{cast,target,multiplier,critical,push,dx,dy}) {
    const victim=target.victim;
    if (player.health.deadUntil || victim?.health.deadUntil) return false;
    const source=cast.source??cast;
    const guardKey=source.guardKey??(source.swordId+':'+player.id+':'+source.at);
    if (victim && guarded(player,victim,guardKey,now)) return false;
    if (!cast.rain && impactEffects.has(cast.swordId)) {
      effect(player,now,'dao-hit',{x:target.x,y:target.y,targetId:target.id},cast);
    }
    const opening=!cast.rain && firstDirectHit(source,target.id);
    if (victim) {
      if (!dealDamage(player,victim,multiplier,{cast,i:-1,s:cast.swordId,direct:!cast.rain,opening,critical},now)) return false;
    } else {
      cast.daoCritical=critical;
      const landed=cast.rain ? (target.hitWolf??target.hit)(multiplier) : target.hitDirect(multiplier,opening);
      if (landed===false) return false;
    }
    if (push) {
      const from=victim?.state??{x:target.aimX,y:target.aimY};
      const to={x:from.x+push*dx,y:from.y+push*dy};
      if (!victim) target.pull?.(to);
      else if (!victim.health.deadUntil) {
        const move=displacePlayer(victim,to,terrainFor(victim),now);
        if (move) send(victim.ws,move);
      }
    }
    return true;
  }

  function move(player,to,now,cast) {
    const canWalk=terrainFor(player), from=player.state;
    if (!canWalk || player.stunUntil>now || from.j || from.da) return {x:from.x,y:from.y};
    const {x,y}=traceWalk(canWalk,from.x,from.y,to.x-from.x,to.y-from.y,1);
    effect(player,now,'dao-step',{x,y,targetId:cast.targetId},cast);
    player.caveMotion?.relocate({x,y},now);
    Object.assign(from,{x,y,st:0,mt:undefined});
    player.stateAt=now;
    player.trail.push({x,y,at:now});
    (player.daoProcs??=[]).push({move:{x,y}});
    return {x,y};
  }

  function tick(player,now) {
    if (!player.daoState) return;
    if (!player.state || player.health.deadUntil) { resetDao(player); return; }
    if (player.daoMoveUntil<=now) player.daoMoveUntil=undefined;
    if (daoActive(player.daoState,now)) {
      tickDao(player.daoState,{...options(player,now),origin:{x:player.state.x,y:player.state.y},
        targets:cast=>targets(player,cast,now),hit:event=>hit(player,now,event),move:(to,cast)=>move(player,to,now,cast)});
    } else if (!player.daoDirty && !player.daoState.guard && !player.daoState.shield) return;
    sync(player,now);
  }

  function start(player,input,sample,now) {
    const {action:id,phase,x,y,c,targetId}=input, skill=skills.get(id);
    if (!skill || !player.state || !player.map || player.health.deadUntil || player.mapChanging ||
        player.swordLunge || player.riftDash || !player.learnedSkills.includes(id)) return;
    if (c!=null && (!Number.isSafeInteger(c) || c<1)) return;
    const event={t:'dao',m:player.map,a:player.id,action:id,at:now,c,scale:swordAreaScale(player)};
    if (phase!==undefined) {
      if (phase!=='release' || id!=='ban-thach-kiem-the' || !player.daoState || !releaseDaoGuard(player.daoState,now)) return;
      for (const [ws] of inPlayerRoom(player)) send(ws,{...event,phase});
      sync(player,now);
      return;
    }
    const key=lockKey(player,id), origin={x:sample.state.x,y:sample.state.y};
    if (locks.get(key)>now || player.daoBusyUntil>now || ![x,y,origin.x,origin.y].every(Number.isFinite) ||
        (targetId!=null && (typeof targetId!=='string' || targetId.length>96)) ||
        moves.has(id) &&
        (sample.state.da || sample.state.j || player.craneFlight || !terrainFor(player))) return;
    const form=swordForm(player.sword,id);
    const cast=startDaoCast(stateOf(player),{...options(player,now),id,origin,aim:{x,y},targetId,
      form,targets:cast=>targets(player,cast,now)});
    if (!cast) return;
    cast.guardKey=id+':'+player.id+':'+now;
    locks.set(key,now+skill.cooldown*1000);
    player.daoBusyUntil=now+200;
    // Prediction sends the future endpoint as a movement sample. Do not add
    // that movement once more to the three authoritative steps.
    if (moves.has(id)) player.daoMoveUntil=cast.until;
    markCombat(player,now);
    for (const [ws] of inPlayerRoom(player)) send(ws,{...event,origin,x:cast.aim.x,y:cast.aim.y,targetId:cast.targetId,form});
    tick(player,now);
  }

  return {start,tick,defense};
}
