import {randomUUID} from 'node:crypto';
import {tideId,battlefield,gatheringMs,battleMs,resetMs} from '../src/maps/tran-uyen/event.js';
import {createTide,strike} from '../src/maps/tran-uyen/tide.js';
import {roster} from '../src/maps/tran-uyen/enemies.js';
import {inStrikeArea} from '../src/net/pvp-rules.js';
import {traceWalk} from '../src/engine/walk-collision.js';
import {pveSwordOffense} from './sword-dao.mjs';
import {artifactStrike} from './artifact-combat.mjs';
import {elementHit} from './five-elements.mjs';
import {calculateHitDamage} from '../src/skills/combat-stats.js';
import {recordImpact} from '../src/effects/battle-readout.js';
import {kunHit} from './mount-combat.mjs';

const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const keyOf=m=>'uyen:'+m.id;
const radius=m=>Math.round(roster[m.kind].size*.28);
export function createInvasion({hurt,reward,multiplier=()=>1,wait=gatheringMs}){
  let run,status='ready',deadline=0,event,count=0,emptySince;
  const fighters=new Map(),scores=new Map(),units=new WeakMap();
  function begin(now){
    event='tide:'+randomUUID();run=createTide(battlefield.canWalk);
    status='gather';deadline=now+wait;scores.clear();fighters.clear();
  }
  function finish(result,now){
    status=result;deadline=now+resetMs;
    if(result==='won'){
      const ids=[...scores].filter(([,n])=>n>0).map(([id])=>id);
      if(ids.length)reward(event,ids,now);
    }
  }
  function tick(dt,now,visitors){
    count=visitors.length;
    if(!count){
      emptySince??=now;
      if(status==='gather'||now-emptySince>=resetMs&&status==='running'){
        run=undefined;status='ready';deadline=0;fighters.clear();scores.clear();
      }
    }else emptySince=undefined;
    if((status==='lost'||status==='won')&&now>=deadline){
      if(!count){status='ready';run=undefined;scores.clear();fighters.clear();deadline=0;}
      // Never enrol an idle player in successive rounds.
      return;
    }
    if(status==='ready'&&count)begin(now);
    if(status==='gather'&&now>=deadline){status='running';deadline=now+battleMs;}
    if(status!=='running')return;
    if(now>=deadline)return finish('lost',now);
    const active=[];
    for(const player of visitors){
      const id=Number(player.accountId);
      if(player.health.deadUntil||player.health.hp<=0){fighters.delete(id);continue;}
      const p=fighters.get(id)??{};
      Object.assign(p,{player,x:player.state.x,y:player.state.y,hp:player.health.hp});
      fighters.set(id,p);active.push(p);
    }
    run.tick(dt,active,(p,n,m,type)=>{
      const dealt=hurt(p.player,n,keyOf(m),m.kind,type,now);
      p.hp=p.player.health.hp;
      if(dealt>0)p.last={at:now,amount:Math.ceil(dealt),kind:m.kind,type};
      return dealt;
    });
    for(const p of active){
      if(p.stun)p.player.stunUntil=Math.max(p.player.stunUntil||0,now+p.stun*1000);
      p.player.tideSlowUntil=p.slow?now+p.slow*1000:0;
    }
    for(const m of run.mobs)if(!units.has(m)){
      const factor=1+Math.min(39,Math.max(0,count-1))*.35;
      m.hp=m.maxHp=Math.round(m.maxHp*factor);
      units.set(m,encounter(m,run));
    }
    if(run.status!=='running')finish(run.status,now);
  }
  function encounter(m,owner){
    const key=keyOf(m),r=radius(m),defense=roster[m.kind].boss?36:12;
    function hit(player,power,now,{direct=true,opening=direct,from=player.state,reflected}={}){
      if(!m.hp||owner!==run||status!=='running'||player.map!==tideId||player.health.deadUntil||
        !from||distance(from,m)>380+r||traceWalk(battlefield.canWalk,from.x,from.y,m.x-from.x,m.y-from.y).blocked)return false;
      const id=Number(player.accountId);
      function apply(amount,at,critical){
        if(!m.hp||owner!==run||status!=='running'||!Number.isFinite(amount)||amount<=0)return;
        const n=Math.min(m.hp,amount);
        strike(m,n);recordImpact(player,at,n,critical);kunHit(player,n,at);
        scores.set(id,(scores.get(id)??0)+n);
      }
      if(reflected){apply(reflected,now);return true;}
      const offense=pveSwordOffense(player,{id:key,x:m.x,y:m.y,hp:m.hp,maxHp:m.maxHp},power);
      const damage=elementHit(player,apply,pierce=>calculateHitDamage(offense.multiplier*multiplier(player,key),
        player.stats.attack,defense*(1-pierce),{attackerRoots:player.spiritRoots,targetHp:m.hp,targetMaxHp:m.maxHp,direct,opening}));
      apply(artifactStrike(player,m,now,damage,defense,m.maxHp),now,offense.critical);
      return true;
    }
    return {key,hit,target:()=>m.hp?{x:m.x,y:m.y,radius:r}:undefined,
      melee(player,from,axis,technique,now){
        const edge=Math.min(.8,r/(distance(m,from)||1));
        return inStrikeArea(from,axis,technique,m.x+(from.x-m.x)*edge,m.y+(from.y-m.y)*edge,5)
          &&hit(player,technique.damageMultiplier,now,{from});
      }};
  }
  function* nearby(point){
    if(status!=='running')return;
    for(const m of run.mobs)if(m.hp&&distance(point,m)<720)yield units.get(m);
  }
  function snapshot(player,now){
    const id=Number(player.accountId),p=fighters.get(id);
    const lanes=[0,0,0],mobs=[],markers=[];
    for(const m of run?.mobs??[]){
      if(m.hp){lanes[m.lane]++;markers.push({x:Math.round(m.x),y:Math.round(m.y),kind:m.kind});}
      if(!player.state||distance(player.state,m)>1100)continue;
      // Never serialize the summon owner, controller or target references.
      const {master,call,...view}=m;
      mobs.push({...view,id:keyOf(m),unit:m.id,species:m.kind,radius:radius(m)});
    }
    return {status,remaining:Math.max(0,deadline-now),count,lanes,mobs,markers,wave:run?.wave??0,hp:run?.altar.hp??12000,
      score:Math.floor(scores.get(id)??0),slow:p?.slow,mark:p?.mark,burn:!!p?.burn,bleed:!!p?.bleed,stun:p?.stun,
      last:p?.last&&now-p.last.at<700?p.last:undefined};
  }
  return {tick,snapshot,nearby,expired:now=>(status==="won"||status==="lost")&&now>=deadline,get running(){return status==='running';},
    summary:now=>({status,count,remaining:Math.max(0,deadline-now),wave:run?.wave??0})};
}
