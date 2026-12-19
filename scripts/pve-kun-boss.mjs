import {pveSwordOffense} from './sword-dao.mjs';
import {guardFor,drainGuard} from '../src/skills/boss-poise.js';
import {artifactStrike} from './artifact-combat.mjs';
import {elementHit} from './five-elements.mjs';
import {randomUUID} from 'node:crypto';
import {clamp} from '../src/engine/pixels.js';
import {inStrikeArea} from '../src/net/pvp-rules.js';
import {inKunWaters,kunArena,kunAttackContains,kunBoss} from '../src/maps/bac-minh/boss-rules.js';
import {calculateHitDamage} from '../src/skills/combat-stats.js';

const stats={attack:46,defense:19};
const leashMs=8500, respawnMs=180_000;
const rotation=['tail','surge','breach','tide'];

function nearest(players) {
  let victim, score=Infinity;
  for (const player of players) {
    const {x,y}=player.state;
    const distance=Math.hypot(x-kunBoss.focus.x,y-kunBoss.focus.y)+Math.max(0,x-kunBoss.focus.x)*3;
    if (distance>=score) continue;
    score=distance;
    victim=player;
  }
  return victim;
}

function attackGeometry(kind,point) {
  if (kind==='breach') {
    const pad=kunBoss.breach.radius*.48;
    return {
      x:clamp(point.x,kunArena.left+pad,kunBoss.mouth.x+72),
      y:clamp(point.y,kunArena.top+pad,kunArena.bottom-pad)
    };
  }
  if (kind==='tide') return kunBoss.focus;
  const origin=kind==='surge'?kunBoss.mouth:kunBoss.flank;
  const spread=kind==='surge'?.43:.76;
  const angle=clamp(Math.atan2(point.y-origin.y,Math.max(1,origin.x-point.x)),-spread,spread);
  return {...origin,dx:-Math.cos(angle),dy:Math.sin(angle),length:kunBoss[kind].range};
}

export function createKunBoss({onHitPlayer,onResult=()=>{},onDamage=()=>{},onDefeat,respawnAt=now=>now+respawnMs}) {
  let lifeId;
  let state, phaseAt, deadline, attack, registered, activeAt, flashAt, turn, lastProgress;
  let generation=0, attackSequence=0;

  function reset(now) {
    state={...guardFor(kunBoss.maxHp),...kunBoss.home,hp:kunBoss.maxHp,phase:'idle',direction:-1,target:''};
    phaseAt=now;
    deadline=turn=lastProgress=0;
    attack=registered=activeAt=flashAt=undefined;
    generation++;
    lifeId=randomUUID();
  }
  reset(0);

  // Khôi phục sau khi khởi động lại: máu còn lại, đời hiện tại và giờ hồi sinh nếu boss đang chết.
  function restore({lifeId:savedLife,hp,respawnAt=0},now) {
    if (!savedLife || !Number.isFinite(hp)) return false;
    if (hp<=0) {
      if (respawnAt<=now) return false;
      state={...kunBoss.home,hp:0,phase:'defeated',direction:-1,target:''};
      phaseAt=now;
      deadline=respawnAt;
      attack=registered=activeAt=flashAt=undefined;
    } else {
      reset(now);
      state.hp=Math.min(kunBoss.maxHp,hp);
    }
    lifeId=savedLife;
    return true;
  }

  function phase(next,now,duration=0) {
    if (state.phase!==next) phaseAt=now;
    state.phase=next;
    deadline=now+duration;
  }

  function release(progress,players,now) {
    const {kind}=attack;
    for (const player of players) {
      if (registered.has(player.health) || !kunAttackContains(attack,player.state,progress,lastProgress)) continue;
      registered.add(player.health);
      const damage=calculateHitDamage(kunBoss[kind].damage,stats.attack,player.stats.defense,{defenderRoots:player.spiritRoots});
      const verdict=onHitPlayer(player,damage,now,kind,attack.id);
      const result=verdict?.damage!=null ? 'hit' : verdict;
      onResult(player,{attackId:attack.id,kind,result,damage:result==='hit' ? verdict?.damage??damage : undefined});
    }
    lastProgress=progress;
  }

  function tick(_dt,now,players) {
    if (state.phase==='defeated') {
      if (now>=deadline) reset(now);
      return;
    }
    const victim=nearest(players);
    if (victim) activeAt=now;
    else if (activeAt!==undefined && now-activeAt>=leashMs) {
      reset(now);
      return;
    }
    if (state.phase==='broken') {
      if (now<deadline) return;
      state.poise=state.guard;
      phase('idle',now);
    }
    if (state.phase==='windup') {
      if (now>=deadline) phase('attack',now,kunBoss[attack.kind].duration);
      return;
    }
    if (state.phase==='attack') {
      const progress=clamp((now-phaseAt)/kunBoss[attack.kind].duration,0,1);
      release(progress,players,now);
      if (progress>=1) phase('recovery',now,kunBoss[attack.kind].recovery);
      return;
    }
    if (state.phase==='recovery' && now<deadline) return;
    attack=undefined;
    state.target=victim?.name ?? '';
    if (!victim) {
      phase('idle',now);
      return;
    }
    const kind=rotation[turn++%rotation.length];
    phase('windup',now,Math.round(kunBoss[kind].windup*(state.hp<kunBoss.maxHp*.36?.84:1)));
    attack={id:++attackSequence,kind,...attackGeometry(kind,victim.state),windupMs:deadline-now};
    registered=new Set();
    lastProgress=0;
  }

  function target() {
    if (state.hp>0) return {...kunBoss.focus,radius:kunBoss.hitRadius};
  }

  function hit(player,multiplier,now,{direct=true,opening=direct,from=player.state,reflected}={}) {
    if (!target() || !from || player.health.deadUntil || !inKunWaters(from.x,from.y)) return false;
    if (reflected) { applyDamage(player,reflected,now); return true; }
    const broken=direct && state.phase==='broken' && now<deadline;
    const strike=pveSwordOffense(player,{id:kunBoss.id,x:kunBoss.focus.x,y:kunBoss.focus.y,hp:state.hp,maxHp:kunBoss.maxHp},multiplier,broken);
    const critical=broken || strike.critical;
    multiplier=strike.multiplier*(broken ? 1.5 : 1);
    const life=generation;
    const damage=elementHit(player,(amount,at)=>{
      if (life===generation) applyDamage(player,amount,at);
    },pierce=>calculateHitDamage(multiplier,player.stats.attack,stats.defense*(1-pierce),{
      attackerRoots:player.spiritRoots,targetHp:state.hp,targetMaxHp:kunBoss.maxHp,direct,opening
    }));
    applyDamage(player,artifactStrike(player,state,now,damage,stats.defense,kunBoss.maxHp),now,critical);
    return true;
  }

  function applyDamage(player,damage,now,critical=false) {
    if (!state.hp) return;
    const dealt=Math.min(state.hp,damage);
    state.hp=Math.max(0,state.hp-damage);
    if (drainGuard(state,dealt*(1+(player.spiritLink?.poise??0)/100))) {
      attack=registered=undefined;
      phase('broken',now,2000);
    }
    flashAt=activeAt=now;
    onDamage(player,dealt,now,critical);
    if (!state.hp) {
      state.target='';
      attack=registered=undefined;
      phase('defeated',now,Math.max(0,respawnAt(now)-now));
      onDefeat?.(now);
    }

  }

  function melee(player,from,axis,technique,now) {
    if (!inKunWaters(from.x,from.y)) return false;
    const {focus,hitRadius}=kunBoss;
    const distance=Math.hypot(from.x-focus.x,from.y-focus.y);
    let contact;
    if (distance<=hitRadius) {
      const dx=focus.x-from.x, dy=focus.y-from.y;
      const length=Math.hypot(dx,dy);
      contact=length?{x:from.x+dx/length*16,y:from.y+dy/length*16}:{x:from.x+axis.x*16,y:from.y+axis.y*16};
    } else contact={x:focus.x+(from.x-focus.x)*hitRadius/distance,y:focus.y+(from.y-focus.y)*hitRadius/distance};
    return inStrikeArea(from,axis,technique,contact.x,contact.y,40) && hit(player,technique.damageMultiplier,now);
  }

  return {tick,hit,melee,target,restore,renew:reset,life:()=>lifeId,deadline:()=>deadline,snapshot:now=>({...state,generation,attack,phaseAgeMs:Math.max(0,now-phaseAt),
    respawnMs:state.phase==='defeated'?Math.max(0,deadline-now):undefined,
    flash:flashAt!==undefined && now-flashAt<160})};
}
