import {basics} from './enemies.js';

const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{const t=clamp(x);return t*t*(3-2*t);};
const strideLength={'huyet-nga':94,'nhiep-hon':96,'thiet-giap':76,'do-hon':82,'ma-quan':82};
const flying=k=>k==='nhiep-hon'||k==='ma-quan';
export const gait=m=>(m.stride/strideLength[m.kind])%1;

// Render between two authoritative samples. Combat, collision, targeting and the
// minimap all continue to use the latest server positions.
export function trackEnemies(state,previous,now){
  state.receivedAt=now;
  if(!previous||state.event!==previous.event)return;
  const interval=now-previous.receivedAt;
  if(!(interval>0&&interval<180))return;
  const last=new Map(previous.mobs.map(m=>[m.unit,m]));
  for(const m of state.mobs){
    const old=last.get(m.unit);
    if(!old||old.kind!==m.kind||old.state!==m.state)continue;
    const rush=m.kind==='huyet-nga'&&m.state==='cast'&&m.timer<=m.leap;
    if(!rush&&m.state!=='move')continue;
    if(Math.hypot(m.x-old.x,m.y-old.y)>(rush?145:48))continue;
    const from=sample(old,interval);
    m.origin={x:from.x,y:from.y,stride:from.stride,ms:Math.min(85,Math.max(32,interval))};
  }
}
function sample(m,age){
  const a=m.origin;
  if(!a||age>=a.ms)return m;
  const p=clamp(age/a.ms);
  return {...m,x:a.x+(m.x-a.x)*p,y:a.y+(m.y-a.y)*p,stride:a.stride+(m.stride-a.stride)*p};
}
export function renderEnemies(state,lockedId,now){
  if(!state)return;
  const age=Math.max(0,now-(state.receivedAt??now));
  const dt=state.status==='running'?Math.min(age,75)/1000:0;
  return state.mobs.map(m=>{
    const view={...sample(m,age),id:m.unit,selected:lockedId===m.id};
    if(m.timer>0)view.timer=Math.max(0,m.timer-dt);
    if(m.basic)view.basic={...m.basic,progress:Math.min(1,m.basic.progress+dt/m.basic.duration)};
    return view;
  });
}

// All timings are fractions of the current swing. Basic hit detection is at
// .65; spell impact is the cast -> hit transition, except for the hound leap.
function beats(m){
  if(m.basic){
    const p=m.basic.progress,ranged=basics[m.kind].ranged;
    const start=ranged ? .17 : .39,peak=ranged ? .30 : .65;
    return [ease(p/start)*(1-ease((p-start)/(peak-start))),
      ease((p-start)/(peak-start))*(1-ease((p-peak)/(1-peak)))];
  }
  if(m.state==='cast'){
    const leap=m.kind==='huyet-nga'?m.leap:0;
    const p=1-(m.timer-leap)/(m.duration-leap);
    const release=ease((p-.79)/.21);
    return [ease(p/.64)*(1-release),release];
  }
  if(m.state==='hit')return [0,1-ease((1-m.timer/m.recovery-.13)/.87)];
  return [0,0];
}
export function animationFrame(m){
  const dir=(Math.round(m.angle*4/Math.PI)+8)%8;
  const row=[1,4,0,4,1,3,2,3][dir],side=row===1||row===3;
  let flip=dir===0||dir===1||dir===7,col=0;
  const k=m.kind;
  if(m.state==='move'){
    if(k!=='nhiep-hon'){
      // Retrace the upstroke so the folded wings never snap open.
      col=k==='ma-quan'?[0,1,2,3,4,3,2,1][Math.floor(gait(m)*8)]:Math.floor(gait(m)*6);
      if((row===0||row===2)&&col>=3&&k==='thiet-giap')flip=!flip;
      return {row,col,flip,travel:true};
    }
    const step=Math.floor(gait(m)*4);
    col=row===4?step%2:[0,1,0,2][step];
  }else if(m.basic||m.state==='cast'||m.state==='hit'){
    const [wind,strike]=beats(m);
    const lead=m.hand>0?1:2;
    if(k==='thiet-giap'&&m.basic){
      if(strike>.18)col=row===4?1:lead;
    }else if(strike>.19){
      if(k==='do-hon'&&side)return {row:row===1?4:2,col:3,flip:row===3?!flip:flip};
      col=3;
    }else if(wind>.09){
      col=row===4?2:k==='do-hon'&&side?3:m.basic?lead:1;
      if(!m.basic&&wind>.72&&k==='thiet-giap'&&row!==2&&row!==3)return {row:4,col:2,flip};
      if(!m.basic&&wind>.72&&k==='do-hon'&&row===0)return {row:4,col:2,flip:false};
    }else if(strike>.035)col=1;
  }
  if(col===2&&side&&(k==='ma-quan'||k==='thiet-giap'))flip=!flip;
  return {row,col,flip};
}

// Offsets are relative to the planted feet. Shadows, labels and warning areas
// stay in world space; no scaling or shearing of the sprite.
export function bodyMotion(m,t,reduced){
  const k=m.kind,hover=flying(k),boss=k==='ma-quan';
  if(reduced)return {x:0,y:hover?-9:0};
  const [wind,strike]=beats(m),moving=m.state==='move',heavy=k==='thiet-giap';
  const dog=k==='huyet-nga',axe=k==='do-hon',p=gait(m)*Math.PI*2;
  let lift=0,forward=0,side=0;
  if(moving&&k!=='nhiep-hon'){
    // The feet already lift inside each frame. Only leave the ground
    // during the hound's suspension phase or the boss's wing beat.
    lift=boss?14-7*Math.sin(p):dog?5*Math.max(0,Math.cos(p)):0;
  }else if(hover){
    const cycle=t*(boss?2.45:3.65);
    lift=(boss?14:10)+Math.sin(cycle)*(boss?6:4);
    side=Math.cos(cycle*.5)*(boss?4:2);
    lift+=(wind*(boss?18:10)-strike*(boss?6:4))*(m.basic ? .58 : 1);
    forward=-(boss?9:5)*wind+(boss?13:8)*strike;
  }else{
    const power=m.basic ? .72 : 1;
    forward=power*((dog?10:heavy?17:21)*strike-(dog?6:heavy?7:11)*wind);
    lift=power*((dog?-4:heavy?5:8)*wind+(dog?3:heavy?-3:-4)*strike);
    if(dog&&!m.basic){
      forward=-5*wind;
      if(m.state==='cast'&&m.timer<=m.leap)lift=14*Math.sin(Math.PI*m.timer/m.leap);
    }
    if(axe&&m.follow&&m.state==='cast')side=7*Math.sin(2*Math.PI*m.timer/m.duration);
    if(heavy&&m.basic)side=4*m.hand*strike;
    if(m.state==='idle')lift=Math.sin(t*3)*1.3;
  }
  const c=Math.cos(m.angle),s=Math.sin(m.angle);
  return {x:forward*c-side*s,y:forward*s*.58+side*c*.25-lift};
}

// A planted foot sheds grit away from the direction of travel. A caster's
// particles spiral in towards the body, then scatter on release.
export function drawMotionAccents(g,m,size,color,offset){
  const k=m.kind;
  if(m.state==='move'&&!flying(k)){
    const cycle=gait(m)*2,age=cycle%1;
    if(age>.56)return;
    const c=Math.cos(m.angle),s=Math.sin(m.angle);
    const foot=cycle<1?-1:1,spread=foot*size*.16;
    const heavy=k==='thiet-giap';
    g.save();
    g.translate(-s*spread-c*age*strideLength[k]*.5,c*spread*.33-s*age*strideLength[k]*.5);
    g.globalAlpha=(1-age/.56)*.42;
    for(let i=0;i<(heavy?6:3);i++){
      const a=2.4*i,r=(heavy?38:23)*age;
      g.fillStyle=i===0?color:'#b49a9b';
      g.fillRect(Math.round(r*Math.cos(a)),Math.round(r*.45*Math.sin(a)-Math.sin(age*5)*i),2+i%2,2);
    }
    g.restore();
  }
  if(m.state!=='cast')return;
  const p=1-m.timer/m.duration,air=flying(k);
  const count=k==='ma-quan'?20:8;
  g.save();g.translate(offset.x,offset.y-size*(air ? .48 : .4));
  g.globalAlpha=Math.sin(p*Math.PI)*.93;
  for(let i=0;i<count;i++){
    const f=(p*1.5+i/count)%1;
    const a=i*2.4+p*(air?4:1);
    const r=size*(air ? .78 : .61)*(1-f*.63);
    g.fillStyle=i%4?color:'#fff1cb';
    const x=r*Math.cos(a),y=air?r*Math.sin(a)*.64:size*(.34-f*.89);
    g.fillRect(Math.round(x),Math.round(y),2,air?3:5);
  }
  g.restore();
}
