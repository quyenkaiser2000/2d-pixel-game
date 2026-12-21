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
export function createInvasion({hurt,reward,bonus=()=>{},multiplier=()=>1,wait=gatheringMs}){
  let run,status='ready',deadline=0,event,count=0,emptySince;
  const fighters=new Map(),scores=new Map(),units=new WeakMap();
  const kills=new Map(),names=new Map(),contributors=new Set();
  let ranking,frame;
  const mapUpdates=new WeakMap();
  function ranks(){
    if(ranking)return ranking;
    const order=[...kills].sort((a,b)=>b[1]-a[1]||a[0]-b[0]);
    let rank=0;
    ranking=order.map(([id,kills],i)=>{
      if(!i||kills!==order[i-1][1])rank=i+1;
      return {id,name:names.get(id),kills,rank};
    });
    return ranking;
  }
  function clear(){
    scores.clear();fighters.clear();names.clear();kills.clear();contributors.clear();
    ranking=frame=undefined;
  }
  function begin(now){
    event='tide:'+randomUUID();clear();
    status='gather';deadline=now+wait;
  }
  function finish(result,now){
    status=result;deadline=now+resetMs;
    if(result==='won'){
      const ids=[...scores].filter(([,n])=>n>0).map(([id])=>id);
      if(ids.length)reward(event,ids,now);
      const winners=ranks().filter(row=>row.rank<=10).map(row=>row.id);
      if(winners.length)bonus('tide-top',event+':top',winners,now);
    }
  }
  function tick(dt,now,visitors){
    frame=undefined;
    count=visitors.length;
    if(!count){
      emptySince??=now;
      if(status==='gather'||now-emptySince>=resetMs&&status==='running'){
        run=undefined;status='ready';deadline=0;clear();
      }
    }else emptySince=undefined;
    if((status==='lost'||status==='won')&&now>=deadline){
      if(!count){status='ready';run=undefined;clear();deadline=0;}
      // Never enrol an idle player in successive rounds.
      return;
    }
    if(status==='ready'&&count)begin(now);
    if(status==='gather'&&now>=deadline){run=createTide(battlefield.canWalk,()=>count);status='running';deadline=now+battleMs;}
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
    const wave=run.wave;
    run.tick(dt,active,(p,n,m,type)=>{
      const dealt=hurt(p.player,n,keyOf(m),m.kind,type,now);
      p.hp=p.player.health.hp;
      if(dealt>0)p.last={at:now,amount:Math.ceil(dealt),kind:m.kind,type};
      return dealt;
    });
    if(run.wave!==wave||run.status==='won'){
      if(contributors.size)bonus('tide-wave-'+wave,event+':'+wave,[...contributors],now);
      contributors.clear();
    }
    for(const p of active){
      if(p.stun)p.player.stunUntil=Math.max(p.player.stunUntil||0,now+p.stun*1000);
      p.player.tideSlowUntil=p.slow?now+p.slow*1000:0;
    }
    for(const m of run.mobs)if(!units.has(m)){
      const factor=1+Math.min(39,Math.max(0,count-1))*.08;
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
        frame=undefined;
        contributors.add(id);
        if(!m.hp){
          names.set(id,player.name??'Đạo hữu');
          kills.set(id,(kills.get(id)??0)+1);
          ranking=undefined;
        }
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
  // One shared view per simulation tick. Only send full attack data near the viewer.
  function worldView(){
    const lanes=[0,0,0],markers=[],views=[];
    for(const m of run?.mobs??[]){
      const x=Math.round(m.x),y=Math.round(m.y);
      if(m.hp){lanes[m.lane]++;markers.push({x,y,kind:m.kind});}
      const {master,call,track,step,called,cooldown,attack,...view}=m;
      const full={...view,x,y,id:keyOf(m),unit:m.id,species:m.kind,radius:radius(m)};
      const compact=m.state==='move'?[m.id,m.kind,x,y,m.hp,m.maxHp,Math.round(m.angle*100),Math.round(m.stride),m.flash>0?1:0]:full;
      views.push({x,y,full,compact});
    }
    const top=ranks().slice(0,10).map(({rank,name,kills})=>({rank,name,kills}));
    return {lanes,markers,views,top,points:markers.map(m=>[m.x,m.y,m.kind==='ma-quan'?1:0])};
  }
  function snapshot(player,now,wire=false){
    const id=Number(player.accountId),p=fighters.get(id);
    const {lanes,markers,views,top,points}=frame??=worldView(),mobs=[];
    const pos=player.state;
    for(const v of views){
      if(!pos||(pos.x-v.x)**2+(pos.y-v.y)**2>1100**2)continue;
      mobs.push(wire?v.compact:v.full);
    }
    // Distant dots only need a coarse refresh. Nearby combat stays at full tick rate.
    const updateMap=wire&&now>=(mapUpdates.get(player)??0);
    if(updateMap)mapUpdates.set(player,now+450);
    return {status,remaining:Math.max(0,deadline-now),count,lanes,mobs,
      markers:wire?(updateMap?points:undefined):markers,
      wave:run?.wave??0,total:run?.total,waiting:run?.waiting,hp:run?.altar.hp??12000,
      top,kills:kills.get(id)??0,rank:ranks().find(r=>r.id===id)?.rank,
      score:Math.floor(scores.get(id)??0),slow:p?.slow,mark:p?.mark,burn:!!p?.burn,bleed:!!p?.bleed,stun:p?.stun,
      last:p?.last&&now-p.last.at<700?p.last:undefined};
  }
  return {tick,snapshot,nearby,expired:now=>(status==="won"||status==="lost")&&now>=deadline,get running(){return status==='running';},
    summary:now=>({status,count,remaining:Math.max(0,deadline-now),wave:run?.wave??0})};
}
