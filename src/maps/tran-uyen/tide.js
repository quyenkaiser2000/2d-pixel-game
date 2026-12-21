import {approaches,core,pedestalContact} from './layout.js';
import {basics,roster} from './enemies.js';

const hound='huyet-nga',ghost='nhiep-hon',guard='thiet-giap',general='do-hon',lord='ma-quan';
const waves=[
  [hound],[hound,ghost],[guard,hound],[hound,ghost,guard],[general,hound],
  [ghost,hound,ghost],[guard,ghost,guard],[general,ghost,guard],[guard,general,hound,ghost],[lord]
];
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
    if(openDistance(m,z.angle,d,canWalk)<d)continue;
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
      const reach=openDistance(m,angle,155,canWalk);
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

// Summons inherit the current waypoint so they never turn back to the gate.
export function stepPack(mobs,dt,players,damage,nextId,hold=false,canWalk=free){
  for(const p of players)if(!p.altar)tickAfflictions(p,dt,damage);
  const pending=[];
  for(const m of mobs){
    if(m.master&&!m.master.hp)strike(m,m.hp);
    updateEnemy(m,dt,players,damage,hold,canWalk);
    if(!m.call)continue;
    for(const side of [-1,1]){
      const add=createEnemy(m.call,nextId(),m.lane,[m.x+side*48,m.y]);
      add.step=m.step;add.master=m;add.cooldown=.6;
      pending.push(add);
    }
    m.call=null;
  }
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
      const d=distance(m,aim);
      a.hit=valid&&distance(a,aim)<=spec.radius&&
        (spec.ranged||openDistance(m,Math.atan2(aim.y-m.y,aim.x-m.x),d,canWalk)>=d);
      if(a.hit){
        const power=m.kind===lord&&p.mark>0?1.25:1;
        damage(p,Math.round(spec.damage*power),m,'basic');
      }
    }
  }
  return m.timer>1e-6&&m.cooldown>1e-6;
}

export function updateEnemy(m,dt,players,damage,hold=false,canWalk=free){
  const spec=roster[m.kind];
  m.timer=Math.max(0,m.timer-dt);m.cooldown=Math.max(0,m.cooldown-dt);m.flash=Math.max(0,m.flash-dt);
  if(!m.hp)return;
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
  const hunting=m.kind===hound&&m.attack>0;
  let target,range=hunting?410:spec.range;
  for(const p of players){
    if(p.hp<=0)continue;
    const d=distance(m,p);
    if(d<=range){target=p;range=d;}
  }
  if(target&&!m.cooldown&&range<=spec.range)prepare(m,target,canWalk);
  else if(target&&m.cooldown>=.32&&range<=basics[m.kind].range)startBasic(m,target);
  else if(target&&hunting&&!hold)pursue(m,target,dt,canWalk);
  else if(target||hold)m.state='idle';
  else{
    m.state='move';
    advance(m,approaches[m.lane],spec.speed,dt);
  }
}

// An instance owns its units and clock. Callers supply defenders and damage handling.
export function createTide(canWalk=free){
  const altar={altar:true,x:core[0],y:core[1],hp:12000},mobs=[];
  let wave=0,id=0,queue=[],clock=0,status='running';
  function start(){
    const pack=waves[wave++];
    clock=0;
    queue=pack.flatMap((kind,i)=>(kind===lord?[1]:[0,1,2]).map(lane=>({kind,lane,at:i*1.7})));
  }
  start();
  return {mobs,altar,get wave(){return wave;},get status(){return status;},
    tick(dt,players,damage){
      if(status!=='running')return;
      clock+=dt;
      while(queue.length&&queue[0].at<=clock){
        const {kind,lane}=queue.shift();
        mobs.push(createEnemy(kind,++id,lane));
      }
      const targets=[...players,altar];
      stepPack(mobs,dt,targets,(p,n,source,type)=>{
        if(p===altar)altar.hp=Math.max(0,altar.hp-n);
        else return damage(p,n,source,type);
      },()=>++id,false,canWalk);
      for(let i=mobs.length-1;i>=0;i--)if(!mobs[i].hp&&!mobs[i].timer)mobs.splice(i,1);
      if(!altar.hp)status='lost';
      else if(!queue.length&&!mobs.length){
        if(wave===waves.length)status='won';
        else start();
      }
    }
  };
}
