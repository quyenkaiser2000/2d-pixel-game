import {randomUUID} from 'node:crypto';
import {huntCamps} from '../src/maps/regional-hunts.js';
import {inStrikeArea} from '../src/net/pvp-rules.js';
import {traceWalk} from '../src/engine/walk-collision.js';
import {calculateHitDamage} from '../src/skills/combat-stats.js';
import {elementHit} from './five-elements.mjs';
import {mapLandings} from '../src/maps/travel.js';

const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const radiusFor=species=>species.elite?27:13;
const leash=155;
// Vùng an toàn quanh điểm chuyển bản đồ (máy chủ cho đổi bản đồ trong 64 px): quái vùng không nhắm
// người đứng đây, để vừa tới nơi không bị kéo vào giao tranh và luôn rời bản đồ được.
export const landingSafeRadius=72;
const atLanding=(map,state)=>{
  const point=mapLandings.get(map);
  return point && Math.hypot(state.x-point[0],state.y-point[1])<=landingSafeRadius;
};

function createHunt(species,home,index,canWalk,defeated,hitPlayer,awaitingReward) {
  const key=species.id+':'+(index+1), radius=radiusFor(species);
  const state={x:home.x,y:home.y,hp:species.hp,phase:'idle',dx:0,dy:1};
  let respawnAt=0, deadline=0, hitAt=0, sequence=0, generation=0;

  function reset() {
    Object.assign(state,home,{hp:species.hp,phase:'idle',dx:0,dy:1});
    generation++;
  }

  function move(to,speed,dt) {
    const gap=distance(state,to);
    if (gap<1) return;
    const step=Math.min(speed*dt,gap)/gap;
    const next=traceWalk(canWalk,state.x,state.y,(to.x-state.x)*step,(to.y-state.y)*step);
    Object.assign(state,{x:next.x,y:next.y});
  }

  function tick(players,now,dt) {
    if (!state.hp) { if (now>=respawnAt && !awaitingReward(key)) reset(); return; }
    if (state.phase==='windup') {
      if (now<deadline) return;
      for (const player of players) {
        const {x,y}=player.state, dx=x-state.x,dy=y-state.y;
        const distance=Math.hypot(dx,dy),forward=dx*state.dx+dy*state.dy;
        const inside=species.elite && sequence%2===0 ? distance<=105 :
          forward>=0 && forward<=(species.elite?127:30) && Math.abs(dx*state.dy-dy*state.dx)<=(species.elite?32:18);
        if (inside && !traceWalk(canWalk,state.x,state.y,dx,dy).blocked) hitPlayer(player,species);
      }
      state.phase='recovery';
      deadline=now+(species.elite?1200:760);
      return;
    }
    if (state.phase==='recovery' && now<deadline) return;
    const nearby=players.filter(player=>distance(player.state,home)<=leash)
      .sort((a,b)=>distance(a.state,state)-distance(b.state,state));
    const target=nearby[0]?.state;
    if (!target) {
      state.phase='idle';
      if (distance(state,home)>2) move(home,83,dt);
      else if (state.hp<species.hp) reset();
      return;
    }
    const gap=distance(state,target);
    if (gap>(species.elite?88:23)) {
      if (species.elite || gap<=85 || state.hp<species.hp) {
        state.phase='chase';
        move(target,species.elite?74:61,dt);
      }
      return;
    }
    if (gap>1) {
      state.dx=(target.x-state.x)/gap;
      state.dy=(target.y-state.y)/gap;
    }
    sequence++;
    state.phase='windup';
    deadline=now+(species.elite?850:455);
  }

  function hit(player,multiplier,now,{direct=true,opening=direct,from=player.state}={}) {
    if (!state.hp || !from || player.accountId==null || player.health.deadUntil ||
        distance(from,home)>leash+85 || distance(from,state)>320 ||
        traceWalk(canWalk,from.x,from.y,state.x-from.x,state.y-from.y).blocked) return false;
    const life=generation;
    const apply=(damage,at)=>{
      if (generation!==life || !state.hp || damage<=0) return;
      hitAt=at;
      state.hp=Math.max(0,state.hp-damage);
      if (!state.hp) {
        state.phase='down';
        respawnAt=at+(species.elite?75_000:18_000);
        defeated(species,key,Number(player.accountId),at);
      }
    };
    const damage=elementHit(player,apply,pierce=>calculateHitDamage(multiplier,player.stats.attack,species.defense*(1-pierce),{
      attackerRoots:player.spiritRoots,targetHp:state.hp,targetMaxHp:species.hp,direct,opening
    }));
    apply(damage,now);
    return true;
  }

  function melee(player,from,axis,technique,now) {
    const near=distance(from,state), edge=near?Math.min(.8,radius/near):0;
    const x=state.x+(from.x-state.x)*edge,y=state.y+(from.y-state.y)*edge;
    return inStrikeArea(from,axis,technique,x,y,5) && hit(player,technique.damageMultiplier,now,{from});
  }

  return {key,home,tick,hit,melee,lureReady:()=>!species.elite && !state.hp && !awaitingReward(key),lure:reset,generation:()=>generation,
    target:()=>state.hp?{x:state.x,y:state.y,radius}:undefined,
    snapshot:now=>({...state,id:key,species:species.id,maxHp:species.hp,radius,flash:now-hitAt<140,ring:sequence%2===0})};
}

export function createRegionalHunts(walkable,{store,notify,hitPlayer,delivered}) {
  const byMap=new Map();
  const pending=new Map();
  let saving,nextWrite=0;
  const defeated=(species,key,killer,now)=>{
    if (store) pending.set(key,{source:species.id,event:'hunt:'+randomUUID(),killer,now});
    notify(species,key,[killer]);
  };
  for (const [map,camps] of huntCamps) {
    const canWalk=walkable.get(map);
    if (!canWalk) continue;
    byMap.set(map,camps.flatMap(species=>species.points.flatMap(([x,y],index)=>canWalk(x,y)?
      [createHunt(species,{x,y},index,canWalk,defeated,hitPlayer,key=>pending.has(key))]:[])));
  }
  function tick(players,now,dt) {
    const groups=new Map();
    for (const player of players) {
      if (!byMap.has(player.map) || !player.state || player.health.deadUntil || player.accountId==null ||
          player.disconnectUntil || player.state.mt || atLanding(player.map,player.state)) continue;
      if (!groups.has(player.map)) groups.set(player.map,[]);
      groups.get(player.map).push(player);
    }
    for (const [map,hunts] of byMap) {
      const living=groups.get(map)??[];
      for (const hunt of hunts) hunt.tick(living,now,dt);
    }
    void flush(now);
  }
  function flush(now=Date.now()) {
    if (saving || !pending.size || now<nextWrite) return saving;
    saving=(async()=>{
      try {
        for (const [key,{source,event,killer,now}] of pending) {
          const results=await store(source,event,[killer],now);
          pending.delete(key);
          for (const {accountId,gifts} of results??[]) delivered?.({source,event,accountId,gifts});
        }
      } catch (error) {
        nextWrite=Date.now()+1000;
        console.error('Không lưu được thưởng săn quái',error);
      } finally { saving=undefined; }
    })();
    return saving;
  }
  const nearby=(map,position)=>(byMap.get(map)??[]).filter(hunt=>position && distance(hunt.home,position)<=430);
  return {tick,flush,nearby,lure:(map,position)=>nearby(map,position).find(hunt=>
    hunt.lureReady() && distance(hunt.home,position)<=100),snapshots:(map,position,now)=>nearby(map,position).map(hunt=>hunt.snapshot(now))};
}
