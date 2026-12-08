import {iceBoss, iceBossHits} from '../src/maps/dong-bang-mach/boss-rules.js';
import {canWalk,isBossRoom} from '../src/maps/dong-bang-mach/layout.js';
import {traceWalk} from '../src/engine/walk-collision.js';
import {inStrikeArea} from '../src/net/pvp-rules.js';
import {calculateHitDamage} from '../src/skills/combat-stats.js';

const stats={attack:32,defense:16};
const aggroRange=470, respawnMs=45_000, leashGraceMs=6500;

const stand=(x,y)=>isBossRoom(x,y) && canWalk(x,y);
const clear=(from,to)=>!traceWalk(canWalk,from.x,from.y,to.x-from.x,to.y-from.y).blocked;

function nearest(state, players) {
  let best, distance=aggroRange;
  for (const player of players) {
    const d=Math.hypot(player.state.x-state.x,player.state.y-state.y);
    if (d<distance) { best=player; distance=d; }
  }
  return best && {player:best,distance};
}

export function createIceBoss({onHitPlayer,onResult=()=>{}}) {
  let state, deadline, lastEnemyAt, attack, participants, lastHitAt, generation=0, attackSequence=0;

  function reset() {
    state={...iceBoss.home,hp:iceBoss.maxHp,phase:'idle',facing:1,target:''};
    deadline=lastEnemyAt=0;
    attack=participants=lastHitAt=undefined;
    generation++;
  }
  reset();

  function recovery(now, duration) {
    for (const {player,result} of participants.values()) {
      if (!result) onResult(player,{attackId:attack.id,kind:attack.kind,result:'dodge'});
    }
    state.phase='recovery';
    attack=participants=undefined;
    deadline=now+duration;
  }

  function track(players) {
    for (const player of players) {
      const entry=participants.get(player.health);
      if (entry) entry.player=player;
      else participants.set(player.health,{player});
    }
  }

  function applyAttack(players, now) {
    for (const player of players) {
      const entry=participants.get(player.health);
      if (entry.result || !iceBossHits(attack,player.state,state.x,state.y) ||
          !clear(state,player.state)) continue;
      const damage=calculateHitDamage(attack.kind==='swipe'?1.12:1.66,stats.attack,player.stats.defense,
        {defenderRoots:player.spiritRoots});
      const verdict=onHitPlayer(player,damage,now,attack.kind,attack.id);
      entry.result=verdict==='block' || verdict==='protected'?verdict:'hit';
      onResult(player,{attackId:attack.id,kind:attack.kind,result:entry.result,
        damage:entry.result==='hit'?damage:undefined});
    }
  }

  function moveToward(dx,dy,distance) {
    for (const angle of [0,.65,-.65,1.3,-1.3]) {
      const cos=Math.cos(angle), sin=Math.sin(angle);
      const x=dx*cos-dy*sin, y=dx*sin+dy*cos;
      if (!stand(state.x+x*distance*2,state.y+y*distance*2)) continue;
      const next=traceWalk(stand,state.x,state.y,x*distance,y*distance);
      if (Math.hypot(next.x-state.x,next.y-state.y)<distance*.5) continue;
      state.x=next.x; state.y=next.y;
      return;
    }
  }

  function tick(dt, now, players) {
    if (state.phase==='defeated') {
      if (now>=deadline) reset();
      return;
    }
    const nearestPlayer=nearest(state,players);
    if (nearestPlayer) lastEnemyAt=now;
    else if (lastEnemyAt && now-lastEnemyAt>=leashGraceMs) {
      reset();
      return;
    }
    if (state.phase==='windup') {
      track(players);
      if (now>=deadline) {
        if (attack.kind==='swipe') {
          applyAttack(players,now);
          recovery(now,950);
        } else state.phase='charge';
      }
      return;
    }
    if (state.phase==='charge') {
      track(players);
      const remaining=attack.length-Math.hypot(state.x-attack.x,state.y-attack.y);
      const distance=Math.min(Math.max(0,remaining),iceBoss.charge.speed*dt);
      const next=traceWalk(stand,state.x,state.y,attack.dx*distance,attack.dy*distance);
      state.x=next.x; state.y=next.y;
      applyAttack(players,now);
      if (next.blocked || remaining<=distance) recovery(now,1250);
      return;
    }
    if (state.phase==='recovery' && now<deadline) return;
    state.phase='idle';
    state.target=nearestPlayer?.player.name ?? '';
    if (!nearestPlayer) return;

    const {player,distance}=nearestPlayer;
    const dx=distance?(player.state.x-state.x)/distance:state.facing;
    const dy=distance?(player.state.y-state.y)/distance:0;
    if (Math.abs(dx)>.06) state.facing=Math.sign(dx);
    if (!clear(state,player.state) || distance>iceBoss.charge.range-18) {
      state.phase='chase';
      moveToward(dx,dy,105*dt);
      return;
    }
    const kind=distance<130?'swipe':'charge';
    const range=iceBoss.charge.range;
    const end=traceWalk(stand,state.x,state.y,dx*range,dy*range);
    attack={id:++attackSequence,kind,x:state.x,y:state.y,dx,dy,length:Math.hypot(end.x-state.x,end.y-state.y)};
    participants=new Map();
    track(players);
    state.phase='windup';
    deadline=now+iceBoss[kind].windup;
  }

  function hit(player, multiplier, now, {direct=true,opening=direct}={}) {
    if (!state.hp || !player.state || player.health.deadUntil || !stand(player.state.x,player.state.y)) return false;
    const damage=calculateHitDamage(multiplier,player.stats.attack,stats.defense,{
      attackerRoots:player.spiritRoots,targetHp:state.hp,targetMaxHp:iceBoss.maxHp,direct,opening
    });
    state.hp=Math.max(0,state.hp-damage);
    lastHitAt=lastEnemyAt=now;
    if (!state.hp) {
      state.phase='defeated';
      state.target='';
      attack=participants=undefined;
      deadline=now+respawnMs;
    }
    return true;
  }

  function melee(player, from, axis, technique, now) {
    if (!stand(from.x,from.y)) return false;
    const dx=from.x-state.x,dy=from.y-state.y, distance=Math.hypot(dx,dy);
    const ratio=distance?Math.min(.85,iceBoss.hitRadius/distance):0;
    const edge={x:state.x+dx*ratio,y:state.y+dy*ratio};
    return inStrikeArea(from,axis,technique,edge.x,edge.y,5) && clear(from,edge) &&
      hit(player,technique.damageMultiplier,now);
  }

  return {tick, hit, melee, target:()=>state.hp?{x:state.x,y:state.y,radius:iceBoss.hitRadius}:undefined,
    snapshot:now=>({...state,generation,attack,
      windupMs:state.phase==='windup'?Math.max(0,deadline-now):undefined,
      respawnMs:state.phase==='defeated'?Math.max(0,deadline-now):undefined,
      flash:lastHitAt!==undefined && now-lastHitAt<180})};
}
