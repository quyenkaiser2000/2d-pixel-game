import {approaches,core} from './layout.js';
import {roster} from './enemies.js';

const hound='huyet-nga',ghost='nhiep-hon',guard='thiet-giap',general='do-hon',lord='ma-quan';
const waves=[
  [hound],[hound,ghost],[guard,hound],[hound,ghost,guard],[general,hound],
  [ghost,hound,ghost],[guard,ghost,guard],[general,ghost,guard],[guard,general,hound,ghost],[lord]
];
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function createEnemy(kind,id,lane,position=approaches[lane][0]){
  const spec=roster[kind];
  return {kind,id,lane,x:position[0],y:position[1],step:1,hp:spec.hp,maxHp:spec.hp,
    state:'move',timer:0,cooldown:0,angle:Math.PI/2,stride:0,flash:0,attack:0,phase:1,zones:[]};
}

export function strike(m,amount){
  if(!m.hp||!Number.isFinite(amount)||amount<=0)return;
  m.hp=Math.max(0,m.hp-amount);m.flash=.09;
  if(!m.hp){m.state='dead';m.timer=.35;m.zones=[];}
}

// Telegraph and damage use the same locked coordinates, including the cone direction.
export function covers(zone,p){
  const dx=p.x-zone.x,dy=p.y-zone.y;
  const u=dx*Math.cos(zone.angle)+dy*Math.sin(zone.angle);
  if(zone.shape==='rush')return u>=-15&&u<=zone.r&&Math.abs(dx*Math.sin(zone.angle)-dy*Math.cos(zone.angle))<=34;
  const d=Math.hypot(dx,dy);
  return d<=zone.r&&(zone.shape!=='fan'||u>=d*.26);
}

function prepare(m,target){
  const spec=roster[m.kind],angle=Math.atan2(target.y-m.y,target.x-m.x);
  m.angle=angle;m.state='cast';m.skill=spec.skill;
  m.phase=spec.boss?(m.hp<=m.maxHp*.3?3:m.hp<=m.maxHp*.7?2:1):1;
  m.timer=m.duration=spec.windup-(m.phase-1)*.12;
  const area=(p,r,shape='disk')=>({x:p.x,y:p.y,r,angle,shape});
  switch(m.kind){
    case hound:m.zones=[area(m,155,'rush')];break;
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

export function updateEnemy(m,dt,players,damage,hold=false){
  const spec=roster[m.kind];
  m.timer=Math.max(0,m.timer-dt);m.cooldown=Math.max(0,m.cooldown-dt);m.flash=Math.max(0,m.flash-dt);
  if(!m.hp)return;
  if(m.state==='cast'){
    if(m.timer)return;
    for(const p of players){
      if(p.hp>0&&m.zones.some(zone=>covers(zone,p)))damage(p,Math.round(spec.damage*(1+.2*(m.phase-1))),m);
    }
    m.state='hit';m.timer=.32;m.cooldown=spec.delay/m.phase;return;
  }
  if(m.state==='hit'&&m.timer)return;
  m.zones=[];
  let target,range=spec.range;
  for(const p of players){
    if(p.hp<=0)continue;
    const d=distance(m,p);
    if(d<=range){target=p;range=d;}
  }
  if(target&&!m.cooldown)prepare(m,target);
  else if(target||hold)m.state='idle';
  else{
    m.state='move';
    advance(m,approaches[m.lane],spec.speed,dt);
  }
}

// An instance owns its units and clock. Callers supply defenders and damage handling.
export function createTide(){
  const altar={x:core[0],y:core[1],hp:12000},mobs=[];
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
      for(const m of mobs)updateEnemy(m,dt,targets,(p,n,source)=>{
        if(p===altar)altar.hp=Math.max(0,altar.hp-n);
        else damage(p,n,source);
      });
      for(let i=mobs.length-1;i>=0;i--)if(!mobs[i].hp&&!mobs[i].timer)mobs.splice(i,1);
      if(!altar.hp)status='lost';
      else if(!queue.length&&!mobs.length){
        if(wave===waves.length)status='won';
        else start();
      }
    }
  };
}
