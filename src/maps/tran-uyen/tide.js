import {strikeBlocked} from '../../engine/walk-collision.js';
import {approaches,core,pedestalContact} from './layout.js';
import {basics,bodyRadius,roster} from './enemies.js';

const hound='huyet-nga',ghost='nhiep-hon',guard='thiet-giap',general='do-hon',lord='ma-quan';
export const laneLimit=25;
const quotas=[10,15,20,25,30,30,35,40,45,30];
const types=[
  [hound],[hound,ghost],[guard,hound],[hound,ghost,guard],[hound,guard],
  [ghost,hound,ghost],[guard,ghost,guard],[hound,ghost,guard],[guard,ghost,hound],[hound,guard,ghost]
];
// Lock the roster when the wave starts. Late joiners affect the next wave.
export function wavePlan(wave,count=30){
  const scaled=Math.round(quotas[wave-1]*Math.min(1,.5+Math.max(0,count-1)/58));
  // Nine cannot split into groups of five to eight.
  const n=scaled===9?10:scaled;
  const pattern=types[wave-1];
  const ranks=wave===5?1:wave===9?2:0;
  return approaches.map((_,lane)=>{
    const kinds=Array.from({length:n},(_,i)=>pattern[i%pattern.length]);
    for(let i=0;i<ranks;i++)kinds.splice(Math.floor(n*(i+1)/(ranks+1)),0,general);
    if(wave===10&&lane===1)kinds.push(lord);
    const queue=[];
    // Balanced groups of 5–8 with three staggered files per gate.
    const groups=Math.ceil(kinds.length/8);
    for(let g=0;g<groups;g++){
      const pack=kinds.slice(Math.floor(g*kinds.length/groups),Math.floor((g+1)*kinds.length/groups));
      pack.forEach((kind,i)=>queue.push({kind,file:kind===lord?0:[0,-1,1][(i+Math.floor(i/3)+g)%3],
        at:g*2.6+Math.floor(i/3)*.78+(i%3)*.1}));
    }
    return queue;
  });
}

const tracks=new WeakMap();
function formation(canWalk){
  if(!tracks.has(canWalk))tracks.set(canWalk,approaches.map(path=>[-1,0,1].map(file=>
    path.map(([x,y],i)=>{
      if(!file)return [x,y];
      const [a,b]=path[Math.max(0,i-1)], [c,d]=path[Math.min(path.length-1,i+1)];
      const length=Math.hypot(c-a,d-b)||1;
      for(let width=i<2?54:82;width>0;width-=10){
        const u=x+file*width*(d-b)/length,v=y-file*width*(c-a)/length;
        if(canWalk(u,v))return [u,v];
      }
      return [x,y];
    }))));
  return tracks.get(canWalk);
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function createEnemy(kind,id,lane,position=approaches[lane][0]){
  const spec=roster[kind];
  return {kind,id,lane,x:position[0],y:position[1],step:1,hp:spec.hp,maxHp:spec.hp,
    state:'move',timer:0,cooldown:0,angle:Math.PI/2,stride:0,flash:0,called:1,attack:0,phase:1,zones:[]};
}

export function strike(m,amount){
  if(!m.hp||!Number.isFinite(amount)||amount<=0)return;
  m.hp=Math.max(0,m.hp-amount);m.flash=.09;
  if(!m.hp){m.state='dead';m.timer=.35;m.zones=[];m.call=null;m.basic=null;}
}

// Telegraph and damage use the same locked coordinates, including the cone direction.
export function covers(zone,p){
  const point=zone.shape==='rush'&&p.altar?pedestalContact(zone):p;
  const dx=point.x-zone.x,dy=point.y-zone.y;
  const u=dx*Math.cos(zone.angle)+dy*Math.sin(zone.angle);
  if(zone.shape==='rush')return u>=-15&&u<=zone.r&&Math.abs(dx*Math.sin(zone.angle)-dy*Math.cos(zone.angle))<=34;
  const d=Math.hypot(dx,dy);
  return d<=zone.r&&(zone.shape!=='fan'||u>=d*.26);
}

// Trace the same terrain for the warning, the leap and pursuit. Sampling the
// segment prevents a long frame from carrying a hound through a bridge rail.
function openDistance(m,angle,length,canWalk){
  const dx=Math.cos(angle),dy=Math.sin(angle);
  let d=0;
  while(d<length){
    const next=Math.min(length,d+3);
    if(!canWalk(m.x+dx*next,m.y+dy*next))break;
    d=next;
  }
  return d;
}
const free=()=>true;
// Cùng phép xét với lúc người chơi đánh quái: người đánh trúng được nó thì nó cũng đánh trúng được người.
const canReach=(m,p,canWalk)=>!strikeBlocked(canWalk,p,m,bodyRadius(m.kind));
const biteReach=40;
function rush(m,players,damage,canWalk){
  const z=m.zones[0],dx=Math.cos(z.angle),dy=Math.sin(z.angle);
  const travelled=Math.hypot(m.x-z.x,m.y-z.y);
  const end=z.r*(1-m.timer/m.leap);
  const step=openDistance(m,z.angle,Math.max(0,end-travelled),canWalk);
  let contact=Infinity;
  const candidates=[];
  for(const p of players){
    if(p.hp<=0||!covers(z,p))continue;
    const point=p.altar?pedestalContact(z):p;
    const d=(point.x-m.x)*dx+(point.y-m.y)*dy;
    if(d< -1e-6||d>step+biteReach)continue;
    if(!canReach(m,point,canWalk))continue;
    candidates.push([p,d]);
    contact=Math.min(contact,Math.max(0,d-biteReach));
  }
  const move=Math.min(contact,step);
  m.x+=dx*move;m.y+=dy*move;
  if(!candidates.length&&m.timer&&step>=end-travelled-1e-6)return;
  // Stop at first contact. A miss ends at the actual landing point.
  z.r=Math.min(z.r,travelled+move+(candidates.length?biteReach+1e-6:0));
  resolve(m,candidates.filter(([,d])=>d<=contact+biteReach+1e-6).map(([p])=>p),damage);
}

function pursue(m,target,dt,canWalk){
  const gap=distance(m,target)-biteReach;
  m.angle=Math.atan2(target.y-m.y,target.x-m.x);
  const step=openDistance(m,m.angle,Math.min(gap,roster[hound].speed*dt),canWalk);
  m.state=step?'move':'idle';
  m.x+=Math.cos(m.angle)*step;m.y+=Math.sin(m.angle)*step;
  m.stride+=step;
}

function prepare(m,target,canWalk){
  const spec=roster[m.kind],angle=Math.atan2(target.y-m.y,target.x-m.x);
  m.follow=false;
  m.angle=angle;m.state='cast';m.skill=spec.skill;
  m.phase=spec.boss?(m.hp<=m.maxHp*.3?3:m.hp<=m.maxHp*.7?2:1):1;
  m.timer=m.duration=spec.windup-(m.phase-1)*.12;
  const area=(p,r,shape='disk')=>({x:p.x,y:p.y,r,angle,shape});
  switch(m.kind){
    case hound:{
      const gap=distance(m,target);
      // Vướng chân cờ thì không lao được, nhưng người đã trong tầm cắn thì vẫn cắn.
      const bite=gap<=biteReach&&canReach(m,target,canWalk)?gap+1:0;
      const reach=Math.max(openDistance(m,angle,155,canWalk),bite);
      m.leap=.18;
      m.zones=[area(m,reach,'rush')];
      break;
    }
    case ghost:m.zones=[area(target,69)];break;
    case guard:m.zones=[area(m,145)];break;
    case general:m.zones=[area(m,205,'fan')];break;
    case lord:{
      const pattern=m.phase===3?2:m.phase===2?1:0;
      m.skill=['Ma Nhãn','Tam Sát Ấn','Vạn Ma Diệt Thế'][pattern];
      m.zones=[area(target,96)];
      if(pattern)for(const s of [-1,1])m.zones.push(area({
        x:target.x+s*148*Math.sin(angle),y:target.y-s*148*Math.cos(angle)
      },84));
      if(pattern===2)m.zones.push(area(m,205));
      break;
    }
  }
  m.attack++;
}

function advance(m,path,speed,dt){
  let left=speed*dt;
  while(left>0&&m.step<path.length){
    const [x,y]=path[m.step],dx=x-m.x,dy=y-m.y;
    const d=Math.hypot(dx,dy),travel=Math.min(d,left);
    if(d){
      m.angle=Math.atan2(dy,dx);
      m.x+=dx*travel/d;m.y+=dy*travel/d;
      m.stride+=travel;
    }
    if(d<=left)m.step++;
    left-=travel;
  }
}

// Status clocks belong to the defender, never to each attacker. Reapplication
// refreshes the remaining ticks without postponing an imminent tick.
export function tickAfflictions(p,dt,damage){
  for(const key of ['stun','slow','ward','mark'])p[key]=Math.max(0,(p[key]||0)-dt);
  for(const key of ['burn','bleed']){
    const a=p[key];
    if(!a)continue;
    a.next-=dt;
    while(a.next<=0&&a.ticks&&p.hp>0){
      damage(p,a.damage,a.source,key);
      a.next+=.6;a.ticks--;
    }
    if(!a.ticks||p.hp<=0)delete p[key];
  }
}

export function movementRate(p){return p.stun?0:p.slow?.55:1;}

function resolve(m,players,damage){
  const spec=roster[m.kind];
  m.drain=0;
  for(const p of players){
    if(p.hp<=0||!m.zones.some(zone=>covers(zone,p)))continue;
    const marked=m.kind===lord&&p.mark>0;
    const n=Math.round(spec.damage*(1+.2*(m.phase-1))*(marked?1.25:1)*(m.follow?1.35:1));
    const before=p.hp;
    if(damage(p,n,m,'hit')===0)continue;
    if(p.altar)continue;
    const dot=(key,amount,ticks)=>{p[key]={next:p[key]?.next??.6,damage:amount,ticks,source:m};};
    if(m.kind===hound){
      const heal=Math.min(m.maxHp-m.hp,Math.ceil((before-p.hp)*.45));
      if(heal>0){m.hp+=heal;m.drain+=heal;}
      dot('bleed',15,3);
    }else if(m.kind===ghost){
      dot('burn',28,4);p.slow=2.4;
    }else if(m.kind===guard&&!p.ward){
      p.stun=.65;p.ward=3;
    }else if(m.kind===general){
      if(m.follow)dot('bleed',34,3);
      else p.slow=Math.max(p.slow||0,.8);
    }else if(m.kind===lord){
      p.mark=3.8;
      if(m.phase===3)dot('burn',45,4);
    }
  }
  if(m.kind===lord&&m.phase>1&&m.phase>m.called){
    m.called=m.phase;
    m.call=m.phase===2?hound:ghost;
  }
  m.state='hit';m.timer=m.recovery=m.kind===lord&&m.phase===3?.24:.44;m.cooldown=spec.delay/m.phase+.16;
}

// Keep moving files apart. An active telegraph, leap or swing stays anchored.
function separate(mobs,dt,canWalk){
  for(let i=0;i<mobs.length;i++){
    const m=mobs[i];
    if(!m.hp||m.state!=='move')continue;
    // Never cancel a slow unit's forward progress at a crowded waypoint.
    let budget=dt*roster[m.kind].speed*.55;
    for(let j=0;j<mobs.length&&budget>0;j++){
      const other=mobs[j];
      if(i===j||!other.hp||Math.abs(m.y-other.y)>86||Math.abs(m.x-other.x)>86)continue;
      const dx=m.x-other.x,dy=m.y-other.y,d=Math.hypot(dx,dy);
      const space=Math.min(86,(roster[m.kind].size+roster[other.kind].size)*.31);
      if(d>=space)continue;
      const offset=Math.min(budget,space-d);
      const x=m.x+offset*(d?dx/d:i>j?1:-1),y=m.y+offset*(d?dy/d:0);
      if(m.step===1&&Math.abs(x-approaches[m.lane][0][0])>70)continue;
      if(canWalk(x,y)){m.x=x;m.y=y;budget-=offset;}
    }
  }
}

export function stepPack(mobs,dt,players,damage,nextId,hold=false,canWalk=free){
  for(const p of players)if(!p.altar)tickAfflictions(p,dt,damage);
  const pending=[];
  for(const m of mobs){
    if(m.master&&!m.master.hp)strike(m,m.hp);
    updateEnemy(m,dt,players,damage,hold,canWalk);
    if(!m.call)continue;
    // Summons inherit the current waypoint and also count against the lane cap.
    if(mobs.filter(other=>other.hp&&other.lane===m.lane).length>laneLimit-2)continue;
    for(const side of [-1,1]){
      const add=createEnemy(m.call,nextId(),m.lane,[m.x+side*48,m.y]);
      add.step=m.step;add.master=m;add.cooldown=.6;
      pending.push(add);
    }
    m.call=null;
  }
  if(!hold)separate(mobs,dt,canWalk);
  mobs.push(...pending);
}

// Lock one defender per swing. The clock is bounded by the skill cooldown;
// consuming a missed or interrupted swing never postpones the next cast.
const defender=new WeakMap();
function startBasic(m,p){
  const spec=basics[m.kind];
  const aim=p.altar?pedestalContact(m):p;
  const duration=m.cooldown/Math.max(1,Math.round(m.cooldown/spec.cycle));
  m.state='basic';m.timer=duration;
  m.angle=Math.atan2(p.y-m.y,p.x-m.x);
  m.hand=-(m.hand??1);
  m.basic={x:aim.x,y:aim.y,duration,progress:0,spent:false,hit:false};
  defender.set(m.basic,p);
}

function advanceBasic(m,players,damage,canWalk){
  const a=m.basic,p=defender.get(a),spec=basics[m.kind];
  a.progress=Math.min(1,1-m.timer/a.duration);
  if(!a.spent){
    const valid=p.hp>0&&players.includes(p)&&distance(m,p)<=spec.range+1e-6;
    if(!valid&&(!spec.ranged||a.progress<.25))return false;
    if(a.progress>=.65){
      a.spent=true;
      const aim=p.altar?pedestalContact(m):p;
      a.hit=valid&&distance(a,aim)<=spec.radius&&
        (spec.ranged||canReach(m,aim,canWalk));
      if(a.hit){
        const power=m.kind===lord&&p.mark>0?1.25:1;
        damage(p,Math.round(spec.damage*power),m,'basic');
      }
    }
  }
  return m.timer>1e-6&&m.cooldown>1e-6;
}

// Choáng cắt đòn đang vận và giữ quái đứng yên. Boss không bị choáng.
export function stunEnemy(m,seconds){
  if(!m.hp||roster[m.kind].boss)return false;
  m.zones=[];m.basic=null;m.follow=false;m.state='idle';m.timer=0;
  m.stun=Math.max(m.stun??0,seconds);
  return true;
}

// Chậm chân, không kéo dài đòn đánh. Boss không bị chậm.
export function slowEnemy(m,seconds,fraction){
  if(!m.hp||roster[m.kind].boss)return false;
  m.chill={left:Math.max(m.chill?.left??0,seconds),rate:1-fraction};
  return true;
}

export function updateEnemy(m,dt,players,damage,hold=false,canWalk=free){
  const spec=roster[m.kind];
  m.timer=Math.max(0,m.timer-dt);m.cooldown=Math.max(0,m.cooldown-dt);m.flash=Math.max(0,m.flash-dt);
  if(!m.hp)return;
  const pace=m.chill?.rate??1;
  if(m.chill&&(m.chill.left-=dt)<=0)m.chill=undefined;
  if(m.stun>0){m.stun=Math.max(0,m.stun-dt);return;}
  if(m.state==='basic'){
    if(advanceBasic(m,players,damage,canWalk))return;
    m.basic=null;
  }
  if(m.state==='cast'){
    if(m.kind===hound&&m.timer<=m.leap){
      rush(m,players,damage,canWalk);
      return;
    }
    if(m.timer)return;
    resolve(m,players,damage);return;
  }
  if(m.state==='hit'){
    if(m.timer)return;
    if(m.kind===general&&!m.follow&&m.cooldown>0){
      m.follow=true;m.state='cast';m.duration=m.timer=.68;m.skill='Hồi Phong Trảm';
      m.zones=[{x:m.x,y:m.y,r:185,angle:m.angle,shape:'disk'}];
      return;
    }
  }
  m.zones=[];
  // Mất dấu người rồi quay lại đường cũ có thể băng qua chân cờ, gốc cây. Ra hẳn khỏi đó
  // rồi mới đánh tiếp, nếu không sẽ đứng kẹt bên trong.
  const track=m.track??approaches[m.lane];
  if(!hold&&m.step<track.length&&!canWalk(m.x,m.y)){
    m.state='move';
    advance(m,track,spec.speed*pace,dt);
    return;
  }
  const hunting=m.kind===hound&&m.attack>0;
  let target,range=hunting?410:spec.range;
  for(const p of players){
    if(p.hp<=0)continue;
    const d=distance(m,p);
    if(d<=range){target=p;range=d;}
  }
  if(target&&!m.cooldown&&range<=spec.range)prepare(m,target,canWalk);
  else if(target&&m.cooldown>=.32&&range<=basics[m.kind].range)startBasic(m,target);
  else if(target&&hunting&&!hold)pursue(m,target,dt*pace,canWalk);
  else if(target||hold)m.state='idle';
  else{
    m.state='move';
    advance(m,track,spec.speed*pace,dt);
  }
}

// An instance owns its units and clock. Callers supply defenders and damage handling.
export function createTide(canWalk=free,playersOnline=()=>30){
  const altar={altar:true,x:core[0],y:core[1],hp:12000},mobs=[];
  let wave=0,id=0,queue=[],clock=0,status='running';
  const paths=formation(canWalk);
  let total;
  function start(){
    queue=wavePlan(++wave,playersOnline());
    total=queue.reduce((sum,q)=>sum+q.length,0);
    clock=0;
  }
  start();
  return {mobs,altar,get wave(){return wave;},get status(){return status;},get total(){return total;},
    get waiting(){return queue.reduce((sum,q)=>sum+q.length,0);},
    tick(dt,players,damage){
      if(status!=='running')return;
      clock+=dt;
      const alive=[0,0,0];
      for(const m of mobs)if(m.hp)alive[m.lane]++;
      queue.forEach((q,lane)=>{
        while(q.length&&q[0].at<=clock&&alive[lane]<laneLimit){
          const {kind,file,at}=q.shift(),track=paths[lane][file+1];
          const unit=createEnemy(kind,++id,lane,track[0]);
          unit.track=track;
          mobs.push(unit);
          alive[lane]++;
          // A blocked gate must resume in formation rather than dump its backlog.
          if(clock-at>dt+.001)for(const next of q)next.at+=clock-at;
        }
      });
      const targets=[...players,altar];
      stepPack(mobs,dt,targets,(p,n,source,type)=>{
        if(p===altar)altar.hp=Math.max(0,altar.hp-n);
        else return damage(p,n,source,type);
      },()=>++id,false,canWalk);
      for(let i=mobs.length-1;i>=0;i--)if(!mobs[i].hp&&!mobs[i].timer)mobs.splice(i,1);
      if(!altar.hp)status='lost';
      else if(queue.every(q=>!q.length)&&!mobs.length){
        if(wave===quotas.length)status='won';
        else start();
      }
    }
  };
}
