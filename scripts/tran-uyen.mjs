import {tideId,battlefield,gatheringMs,battleMs,resetMs,tideSchedule} from '../src/maps/tran-uyen/event.js';
import {vietnamTime} from '../src/maps/bac-minh/boss-schedule.js';
import {scrollRules} from '../src/skills/tuyet-hoc.js';
import {createTide,slowEnemy,strike,stunEnemy} from '../src/maps/tran-uyen/tide.js';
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
export function createInvasion({hurt,reward,bonus=()=>{},scrolls=()=>{},announce=()=>{},multiplier=()=>1,wait=gatheringMs,schedule=tideSchedule}){
  // closed: ngoài giờ, hoặc khung giờ này đã đánh xong. gather: tập kết từ đầu khung giờ.
  // ready: hết giờ tập kết mà chưa có ai, người đầu tiên vào là khai chiến.
  let run,status='closed',deadline=0,event,count=0,emptySince,slot,played;
  const fighters=new Map(),scores=new Map(),units=new WeakMap();
  const kills=new Map(),names=new Map(),contributors=new Set();
  let ranking,frame,startAt,waveAt,bossAt,ending,breach;
  const participants=new Map(),crossed=new Set();
  const reports=new WeakMap();
  let ledger;
  // Track actual loot receipts, including daily limits and storage failures.
  function grant(source,ids,now){
    const book=ledger;
    for(const id of ids){
      if(!book.has(id))book.set(id,{});
      book.get(id)[source]='pending';
    }
    const payment=source==='tide-scroll'?scrolls(event+':scroll',ids,now):source===tideId?reward(event,ids,now):
      bonus(source,event+':'+source.replace('tide-wave-','').replace('tide-top','top'),ids,now);
    Promise.resolve(payment).then(rows=>{
      const result=new Map((rows??[]).map(r=>[Number(r.accountId),r.gifts??'limited']));
      for(const id of ids)book.get(id)[source]=result.get(id)??'unknown';
    }).catch(()=>{
      for(const id of ids)book.get(id)[source]='error';
    });
  }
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
    ranking=frame=startAt=waveAt=bossAt=ending=breach=undefined;
    participants.clear();crossed.clear();ledger=new Map();
  }
  // Khung giờ đang mở mà chưa có trận nào kết thúc.
  function openSlot(now){
    const current=schedule(now);
    return current.open&&current.windowStart!==played?current:undefined;
  }
  function begin(now,start){
    // Mã trận theo khung giờ: máy chủ khởi động lại giữa giờ cũng không trả thưởng hai lần.
    slot=start;event='tide:'+start;clear();
    status='gather';deadline=start+wait;
    const minutes=Math.ceil((deadline-now)/60_000);
    if(minutes>0)announce('Ma Uyên dị động! Thú Triều sẽ bắt đầu sau '+minutes+' phút. Mở Thú Triều để tập kết tại Trấn Uyên.');
  }
  function close(){status='closed';run=undefined;deadline=0;clear();}
  function finish(result,now){
    const reason=result==='won'?'victory':run.altar.hp<=0?'altar':'timeout';
    const order=ranks(),ranked=order.map(({id,rank,kills})=>({...participants.get(id),kills,rank}));
    for(const [id,person] of participants)if(!kills.has(id))ranked.push({...person,kills:0});
    const podium=order.slice(0,3).map(r=>r.name+' ('+r.kills+')').join(', ');
    ending={reason,elapsed:Math.min(battleMs,now-startAt),completed:run.wave-(result==='won'?0:1),ranked};
    announce(result==='won'?'Trấn Uyên đại thắng! Phong ấn đã khôi phục.'+(podium?' Dẫn đầu · '+podium:''):
      reason==='altar'?'Trấn Uyên thất thủ! Trận nhãn đã bị phá hủy.':'Phong ấn sụp đổ! Đã hết thời gian đẩy lùi Thú Triều.');
    status=result;deadline=now+resetMs;played=slot;
    if(result==='won'){
      const ids=[...scores].filter(([,n])=>n>0).map(([id])=>id);
      if(ids.length)grant(tideId,ids,now);
      const winners=ranks().filter(row=>row.rank<=10).map(row=>row.id);
      if(winners.length)grant('tide-top',winners,now);
      const hunters=ranks().filter(row=>row.kills>=scrollRules.kills).map(row=>row.id);
      if(hunters.length)grant('tide-scroll',hunters,now);
    }
  }
  function tick(dt,now,visitors){
    frame=undefined;
    count=visitors.length;
    if(!count){
      emptySince??=now;
      if(status==='running'&&now-emptySince>=resetMs){
        const current=openSlot(now);
        close();
        if(current){status='ready';deadline=current.closesAt;}
        announce('Thú Triều đã khép lại vì không còn đạo hữu trên chiến trường.'+
          (current?' Có thể vào lại trước '+vietnamTime(current.closesAt)+'.':''));
      }
    }else emptySince=undefined;
    if((status==='lost'||status==='won')&&now>=deadline){
      if(!count)close();
      // Never enrol an idle player in successive rounds.
      return;
    }
    if(status==='closed'||status==='ready'){
      const current=openSlot(now);
      if(!current){if(status==='ready')close();return;}
      if(status==='closed')begin(now,current.windowStart);
    }
    if(status==='gather'&&now>=deadline&&!count){status='ready';deadline=schedule(now).closesAt;}
    if(count&&(status==='ready'||status==='gather'&&now>=deadline)){
      startAt=waveAt=now;
      announce('Thú Triều giáng lâm! Ba Ma Môn đã mở. Các đạo hữu có thể tiếp viện tại Trấn Uyên.');
      run=createTide(battlefield.canWalk,()=>count);status='running';deadline=now+battleMs;}
    if(status!=='running')return;
    if(now>=deadline)return finish('lost',now);
    const active=[];
    for(const player of visitors){
      const id=Number(player.accountId);
      if(!participants.has(id))participants.set(id,{name:player.name??'Đạo hữu',appearance:player.appearance,
        skin:player.skin,title:player.achievement?.name});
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
      waveAt=now;crossed.clear();breach=undefined;
      if(contributors.size)grant('tide-wave-'+wave,[...contributors],now);
      contributors.clear();
    }
    for(const p of active){
      if(p.stun)p.player.stunUntil=Math.max(p.player.stunUntil||0,now+p.stun*1000);
      p.player.tideSlowUntil=p.slow?now+p.slow*1000:0;
    }
    for(const m of run.mobs){
      if(m.kind==='ma-quan')bossAt??=now;
      if(m.hp&&m.y>=4500&&!crossed.has(m.lane)){
        crossed.add(m.lane);breach={at:now,lanes:[...crossed]};
      }
      if(units.has(m))continue;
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
    return {key,hit,stun:(now,ms)=>{frame=undefined;return stunEnemy(m,ms/1000);},slow:(now,ms,fraction)=>slowEnemy(m,ms/1000,fraction),target:()=>m.hp?{x:m.x,y:m.y,radius:r}:undefined,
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
      const {master,call,track,step,called,cooldown,attack,chill,...view}=m;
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
    // The immutable roster is sent once per connection, not at combat tick rate.
    const result=ending&&(!wire||reports.get(player)!==ending)?ending:undefined;
    if(result&&wire)reports.set(player,ending);
    return {event,deadline,waveAt,bossAt,breach,result,reason:ending?.reason,
      receipts:ending?ledger.get(id):undefined,status,remaining:Math.max(0,deadline-now),count,lanes,mobs,
      markers:wire?(updateMap?points:undefined):markers,
      wave:run?.wave??0,total:run?.total,waiting:run?.waiting,hp:run?.altar.hp??12000,
      top,kills:kills.get(id)??0,rank:ranks().find(r=>r.id===id)?.rank,
      score:Math.floor(scores.get(id)??0),slow:p?.slow,mark:p?.mark,burn:!!p?.burn,bleed:!!p?.bleed,stun:p?.stun,
      last:p?.last&&now-p.last.at<700?p.last:undefined};
  }
  const over=()=>status==='won'||status==='lost';
  const shut=now=>status==='closed'&&!openSlot(now);
  function summary(now){
    // Khi đã đóng, đếm ngược tới khung giờ kế tiếp.
    const opensAt=over()||status==='closed'?schedule(now).nextStart:undefined;
    const until=status==='closed'?opensAt:deadline;
    return {event:status==='closed'?undefined:event,deadline:until,opensAt,reason:ending?.reason,status,count,
      remaining:Math.max(0,until-now),wave:run?.wave??0};
  }
  // Lý do chưa vào được, hoặc undefined nếu cửa đang mở.
  function refusal(now){
    if(over())return 'Trận đã kết thúc. Trấn Uyên mở lại lúc '+vietnamTime(schedule(now).nextStart)+'.';
    if(shut(now))return 'Trấn Uyên chưa mở. Trận kế tiếp lúc '+vietnamTime(schedule(now).nextStart)+'.';
  }
  return {tick,snapshot,nearby,summary,refusal,expired:now=>over()&&now>=deadline||shut(now),get running(){return status==='running';}};
}
