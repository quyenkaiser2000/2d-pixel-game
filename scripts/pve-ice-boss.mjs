import {difficultyModes,bossHpScale} from '../src/maps/dungeons.js';
import {pveSwordOffense} from './sword-dao.mjs';
import {guardFor,drainGuard} from '../src/skills/boss-poise.js';
import {artifactStrike} from './artifact-combat.mjs';
import {elementHit} from './five-elements.mjs';
import {iceBoss, iceBossHits} from '../src/maps/dong-bang-mach/boss-rules.js';
import {canWalk,isBossRoom} from '../src/maps/dong-bang-mach/layout.js';
import {traceWalk} from '../src/engine/walk-collision.js';
import {inStrikeArea} from '../src/net/pvp-rules.js';
import {calculateHitDamage} from '../src/skills/combat-stats.js';

const stats={attack:50,defense:16};
const aggroRange=610, respawnMs=45_000, leashGraceMs=6500;
const chaseSpeed=151, biteTrigger=91, specialPauseMs=6500, ragePauseMs=3000;

function leapLanding(from,to) {
  const distance=Math.hypot(to.x-from.x,to.y-from.y);
  const dx=distance?(to.x-from.x)/distance:from.facing, dy=distance?(to.y-from.y)/distance:0;
  const reach=Math.min(Math.max(distance,148),iceBoss.leap.range);
  for (let setback=0;setback<=108;setback+=18) {
    for (const offset of [0,-32,32]) {
      const forward=reach-setback;
      if (forward<100 || Math.hypot(forward,offset)>iceBoss.leap.range) continue;
      const x=from.x+dx*forward-dy*offset, y=from.y+dy*forward+dx*offset;
      if (stand(x,y)) return {x,y};
    }
  }
}

const stand=(x,y)=>isBossRoom(x,y) && canWalk(x,y);
const clear=(from,to)=>!traceWalk(canWalk,from.x,from.y,to.x-from.x,to.y-from.y).blocked;

function nearest(state, players, radius) {
  let best, distance=radius;
  for (const player of players) {
    const d=Math.hypot(player.state.x-state.x,player.state.y-state.y);
    if (d<distance) { best=player; distance=d; }
  }
  return best && {player:best,distance};
}

export function createIceBoss({mode=0,size=1,onHitPlayer,onResult=()=>{},onDamage=()=>{},onDefeat,onReset=()=>{},respawns=!onDefeat}) {
  const {speed,armor}=difficultyModes[mode], defense=stats.defense*armor;
  const maxHp=Math.round(iceBoss.maxHp*bossHpScale(mode,size));
  const enraged=()=>mode===2 && state.hp>0 && state.hp<=maxHp/2;
  let state, deadline, phaseAt, lastEnemyAt, attack, participants, lastHitAt, victim, generation=0, attackSequence=0;
  let cooldowns, bites, chaseMs, specialAt, previousSpecial;

  let nextRitual,ritualAt;
  function reset() {
    nextRitual='shelter';
    ritualAt=Infinity;
    state={...guardFor(maxHp),...iceBoss.home,stage:1,hp:maxHp,phase:'idle',facing:1,target:'',gait:0,lift:0};
    deadline=lastEnemyAt=phaseAt=bites=chaseMs=specialAt=0;
    attack=participants=lastHitAt=victim=previousSpecial=undefined;
    cooldowns=new Map();
    generation++;
    onReset();
  }
  reset();

  function setPhase(phase, now, duration=0) {
    if (phase!==state.phase) phaseAt=now;
    state.phase=phase;
    deadline=now+duration;
  }

  function recovery(now) {
    for (const {player,result} of participants.values()) {
      if (!result) onResult(player,{attackId:attack.id,kind:attack.kind,result:'dodge'});
    }
    const kind=attack.kind;
    if (kind!=='bite') specialAt=now+(enraged()?ragePauseMs:specialPauseMs);
    setPhase('recovery',now,iceBoss[kind].recovery/(attack.marks || kind==='shelter' ? 1 : speed));
    state.lift=0;
    participants=undefined;
  }

  function track(players) {
    for (const player of players) {
      if (attack.kind==='bite' && player.health!==victim) continue;
      const entry=participants.get(player.health);
      if (entry) entry.player=player;
      else participants.set(player.health,{player});
    }
  }

  function applyAttack(players, now) {
    for (const player of players) {
      if (attack.kind==='bite' && player.health!==victim) continue;
      const entry=participants.get(player.health);
      if (!entry || entry.result || !iceBossHits(attack,player.state,state.x,state.y) ||
          (attack.kind!=='shelter' && attack.kind!=='shards' && !clear(state,player.state))) continue;
      const damage=calculateHitDamage(iceBoss[attack.kind].multiplier*difficultyModes[mode].damage,stats.attack,player.stats.defense,
        {defenderRoots:player.spiritRoots});
      const verdict=onHitPlayer(player,damage,now,attack.kind,attack.id);
      entry.result=verdict==='block' || verdict==='protected'?verdict:'hit';
      onResult(player,{attackId:attack.id,kind:attack.kind,result:entry.result,
        damage:entry.result==='hit' ? verdict?.damage??damage : undefined});
    }
  }

  function moveToward(dx,dy,distance) {
    for (const angle of [0,.65,-.65,1.3,-1.3]) {
      const cos=Math.cos(angle), sin=Math.sin(angle);
      const x=dx*cos-dy*sin, y=dx*sin+dy*cos;
      if (!stand(state.x+x*distance*2,state.y+y*distance*2)) continue;
      const next=traceWalk(stand,state.x,state.y,x*distance,y*distance);
      if (Math.hypot(next.x-state.x,next.y-state.y)<distance*.5) continue;
      state.gait+=Math.hypot(next.x-state.x,next.y-state.y);
      state.x=next.x; state.y=next.y;
      return;
    }
  }

  function begin(kind,player,dx,dy,players,now,landing) {
    const rule=iceBoss[kind];
    const end=kind==='charge' && traceWalk(stand,state.x,state.y,dx*rule.range,dy*rule.range);
    attack={id:++attackSequence,kind,x:state.x,y:state.y,dx,dy,
      length:end?Math.hypot(end.x-state.x,end.y-state.y):undefined,landing};
    victim=player.health;
    participants=new Map();
    track(players);
    cooldowns.set(kind,now+rule.cooldown*(enraged() ? .7 : 1));
    if (kind==='bite') bites++;
    else {
      bites=chaseMs=0;
      previousSpecial=kind;
    }
    setPhase('windup',now,rule.windup/speed);
  }

  function ritual(players,now) {
    const advance=state.stage===1 ? state.hp*10<=maxHp*7 : state.stage===2 && state.hp*10<=maxHp*3;
    if (!advance && now<ritualAt) return false;
    if (advance) {
      state.stage++;
      nextRitual=state.stage===2?'shelter':'shards';
    }
    const kind=nextRitual;
    attack={id:++attackSequence,kind,x:state.x,y:state.y};
    // Freeze the cast positions. Overlapping marks are a single hit per player.
    if (kind==='shards') attack.marks=players.map(({state:{x,y}})=>({x,y}));
    nextRitual=state.stage===2 || kind==='shards'?'shelter':'shards';
    state.target='';
    participants=new Map();
    track(players);
    setPhase('windup',now,iceBoss[kind].windup);
    ritualAt=deadline+[Infinity,28000,22000][mode];
    return true;
  }

  function resolveRitual(players,now) {
    const success=players.length>0 && players.length===participants.size &&
      players.every(p=>!iceBossHits(attack,p.state));
    applyAttack(players,now);
    recovery(now);
    if (success) {
      state.poise=0;
      setPhase('broken',now,2000);
    }
  }

  function selectSpecial(distance, player, now, lineOfSight) {
    if (now<specialAt || (!enraged() && bites<(mode?2:3) && chaseMs<3300)) return;
    const ready=kind=>now>=(cooldowns.get(kind)??0);
    const landing=ready('leap') && distance<=iceBoss.leap.range+65
      ? leapLanding(state,player.state) : undefined;
    const candidates=[];
    if (distance<230 && ready('swipe') && lineOfSight) candidates.push({kind:'swipe'});
    const canCharge=distance>=185 && ready('charge') && lineOfSight;
    if (distance>=300 && canCharge) candidates.push({kind:'charge'});
    if (landing) candidates.push({kind:'leap',landing});
    if (distance<300 && canCharge) candidates.push({kind:'charge'});
    return candidates.find(choice=>choice.kind!==previousSpecial) ?? candidates[0];
  }

  function tick(dt, now, players) {
    if (state.phase==='defeated') {
      if (respawns && now>=deadline) reset();
      return;
    }
    const nearestPlayer=nearest(state,players,lastEnemyAt?Infinity:aggroRange);
    if (nearestPlayer) lastEnemyAt=now;
    else if (lastEnemyAt && now-lastEnemyAt>=leashGraceMs) {
      reset();
      return;
    }
    if (state.phase==='broken') {
      if (now<deadline) return;
      state.poise=state.guard;
      setPhase('idle',now);
    }
    if (state.phase==='windup') {
      track(players);
      if (now<deadline) return;
      if (attack.kind==='shelter' || attack.kind==='shards') return resolveRitual(players,now);
      if (attack.kind==='charge') setPhase('charge',now);
      else if (attack.kind==='leap') setPhase('pounce',now,iceBoss.leap.duration);
      else {
        applyAttack(players,now);
        recovery(now);
      }
      return;
    }
    if (state.phase==='charge') {
      track(players);
      const remaining=attack.length-Math.hypot(state.x-attack.x,state.y-attack.y);
      const distance=Math.min(Math.max(0,remaining),iceBoss.charge.speed*dt);
      const next=traceWalk(stand,state.x,state.y,attack.dx*distance,attack.dy*distance);
      state.gait+=Math.hypot(next.x-state.x,next.y-state.y);
      state.x=next.x; state.y=next.y;
      applyAttack(players,now);
      if (next.blocked || remaining<=distance) recovery(now);
      return;
    }
    if (state.phase==='pounce') {
      track(players);
      const progress=Math.min(1,(now-phaseAt)/iceBoss.leap.duration);
      state.x=attack.x+(attack.landing.x-attack.x)*progress;
      state.y=attack.y+(attack.landing.y-attack.y)*progress;
      state.lift=4*iceBoss.leap.height*progress*(1-progress);
      if (progress===1) {
        applyAttack(players,now);
        recovery(now);
      }
      return;
    }
    if (state.phase==='recovery' && now<deadline) return;
    attack=undefined;
    state.target=nearestPlayer?.player.name ?? '';
    if (!nearestPlayer) {
      setPhase('idle',now);
      chaseMs=0;
      return;
    }

    if (ritual(players,now)) return;
    const {player,distance}=nearestPlayer;
    const dx=distance?(player.state.x-state.x)/distance:state.facing;
    const dy=distance?(player.state.y-state.y)/distance:0;
    if (Math.abs(dx)>.06) state.facing=Math.sign(dx);
    const lineOfSight=clear(state,player.state);
    const special=selectSpecial(distance,player,now,lineOfSight);
    if (special) {
      begin(special.kind,player,dx,dy,players,now,special.landing);
    } else if (distance<=biteTrigger && lineOfSight) {
      if (now>=(cooldowns.get('bite')??0)) begin('bite',player,dx,dy,players,now);
      else setPhase('idle',now);
    } else {
      setPhase('chase',now);
      chaseMs+=dt*1000;
      const travel=lineOfSight?distance-biteTrigger+8:distance;
      moveToward(dx,dy,Math.min(chaseSpeed*dt,travel));
    }
  }

  function hit(player, multiplier, now, {direct=true,opening=direct,from=player.state,reflected}={}) {
    if (!state.hp || !from || player.health.deadUntil || !stand(from.x,from.y)) return false;
    if (reflected) { applyDamage(player,reflected,now); return true; }
    const broken=direct && state.phase==='broken' && now<deadline;
    const strike=pveSwordOffense(player,{id:iceBoss.id,x:state.x,y:state.y,hp:state.hp,maxHp},multiplier,broken);
    const critical=broken || strike.critical;
    multiplier=strike.multiplier*(broken ? 1.5 : 1);
    const life=generation;
    const damage=elementHit(player,(amount,at)=>{
      if (life===generation) applyDamage(player,amount,at);
    },pierce=>calculateHitDamage(multiplier,player.stats.attack,defense*(1-pierce),{
      attackerRoots:player.spiritRoots,targetHp:state.hp,targetMaxHp:maxHp,direct,opening
    }));
    applyDamage(player,artifactStrike(player,state,now,damage,defense,maxHp),now,critical);
    return true;
  }

  function applyDamage(player,damage,now,critical=false) {
    if (!state.hp) return;
    const dealt=Math.min(state.hp,damage);
    state.hp=Math.max(0,state.hp-damage);
    if (drainGuard(state,dealt)) {
      attack=participants=undefined; state.lift=0;
      setPhase('broken',now,2000);
    }
    if (dealt>0) onDamage(player,dealt,now,critical);
    lastHitAt=lastEnemyAt=now;
    if (!state.hp) {
      setPhase('defeated',now,respawnMs);
      onDefeat?.(now);
      state.target='';
      state.lift=0;
      attack=participants=undefined;
    }

  }

  function melee(player, from, axis, technique, now) {
    if (!stand(from.x,from.y) || state.lift>58) return false;
    const dx=from.x-state.x,dy=from.y-state.y, distance=Math.hypot(dx,dy);
    const ratio=distance?Math.min(.85,iceBoss.hitRadius/distance):0;
    const edge={x:state.x+dx*ratio,y:state.y+dy*ratio};
    return inStrikeArea(from,axis,technique,edge.x,edge.y,36) && clear(from,edge) &&
      hit(player,technique.damageMultiplier,now);
  }

  return {tick, hit, melee, target:()=>state.hp?{x:state.x,y:state.y,radius:iceBoss.hitRadius}:undefined,
    snapshot:now=>({...state,maxHp,enraged:enraged(),generation,attack,phaseAgeMs:Math.max(0,now-phaseAt),
      windupMs:state.phase==='windup'?Math.max(0,deadline-now):undefined,
      respawnMs:state.phase==='defeated'?Math.max(0,deadline-now):undefined,
      flash:lastHitAt!==undefined && now-lastHitAt<180})};
}
