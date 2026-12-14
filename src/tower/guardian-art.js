import {directionFromVector,directions} from '../characters/directions.js';
import {loadAtlases} from '../engine/assets.js';
import {clamp,ellipse} from '../engine/pixels.js';

const paths={2:['thanh-doc-xa','san-xa'],3:['thiet-bi-hung','san-hung']};
const asset=(folder,name)=>new URL('../../assets/tower/'+folder+'/'+name+'.webp',import.meta.url).href;

// The panel only needs the lateral poses. Load the other sheets and court
// together before asking the server to start the timer.
export function loadGuardianArt(id,preview=false) {
  const [folder,court]=paths[id];
  // The previous guardian.webp contained individual joints, not a 4x4 sheet.
  const files={side:asset(folder,'guardian')+'?v=2'};
  if(!preview) Object.assign(files,{
    turns:asset(folder,'directions'),stride:asset(folder,'stride'),attacks:asset(folder,'attacks'),idle:asset(folder,'idle'),
    reaction:asset(folder,'reaction'),recovery:asset(folder,'recovery'),court:asset(folder,court)
  });
  return loadAtlases(files);
}

// Interpolate the walk and windup between packets. A slam or splash can
// only enter its impact frames once the server has confirmed the hit.
export function guardianFrame(state,seconds,previous) {
  const dt=clamp(seconds,0,.066);
  const actor=state.enemies[0];
  const moving=actor.moving && previous?.id===actor.id;
  const t=dt/.066;
  const enemies=moving?[{...actor,x:previous.x+(actor.x-previous.x)*t,
    y:previous.y+(actor.y-previous.y)*t}]:state.enemies;
  const attacks=state.attacks.map(a=>({...a,age:a.resolved?a.age+dt:Math.min(a.age+dt,a.windup)}));
  return {...state,elapsed:state.elapsed+dt,enemies,attacks};
}

const row={2:0,3:1,'-4':1,'-2':2,'-3':3,4:3};
const idle={
  cobra:[0,0,0,1,1,2,1,1,0,0,1,1,2,3,2,1],
  bear:[0,0,1,1,2,2,1,0,3,3]
};
function idlePose(kind,time) {
  const frames=idle[kind];
  return frames[Math.floor(time*(kind==='cobra'?4:5))%frames.length];
}

// Hold the raised paws / open hood, then accelerate into the strike.
// The last frames follow the confirmed impact, except for the airborne lob.
const windups={
  quake:[.16,.3,.44,.78,.89],
  claw:[.17,.34,.68,.84],
  spit:[.2,.36,.52,.87],
  venom:[.17,.34,.46,.57,.7,.83,.96]
};
function sideStrike({skill,age,windup,resolved}) {
  const first=skill==='claw' || skill==='venom'?8:0;
  const frames=windups[skill];
  if(resolved && skill!=='venom') {
    const elapsed=age-windup;
    const hit=frames.length+1;
    return first+Math.min(7,hit+Math.floor(elapsed/.115));
  }
  const t=age/windup;
  let pose=0;
  while(pose<frames.length && t>=frames[pose]) pose++;
  return first+pose;
}

function turnStrike(attack,offset) {
  const {skill,age,windup,resolved}=attack;
  const t=age/windup;
  const poison=skill==='venom' || skill==='spit';
  if(!resolved && ((skill==='claw' && t>.22) || (poison && t>.12 && t<.34))) {
    return {sheet:'recovery',pose:offset};
  }
  let frame=0;
  if(resolved) {
    if(age-windup<.19) frame=skill==='claw' || skill==='venom'?3:2;
  } else if(skill==='venom' && t>=.57) frame=3;
  else if(t>=.3) frame=1;
  return {sheet:'turns',pose:offset+frame};
}

// Each frame is a complete drawing registered on its supporting feet or
// coils. The cast direction is locked, even if the player crosses behind it.
export function guardianPose(enemy,hero,state,previous=1,reduced=false,fade=0) {
  const {kind,x,y,moving,bound,hurt}=enemy;
  const attack=state.attacks.find(a=>a.owner===enemy.id && a.age>=0 && a.age<a.windup+.32);
  const target=Math.hypot(hero.x-x,hero.y-y)>4?directionFromVector(hero.x-x,hero.y-y):previous;
  const direction=fade?previous:attack?.direction??target;
  const side=Math.abs(direction)===1;
  const offset=side?0:row[direction]*4;
  if(fade) return side?{direction,sheet:'reaction',pose:4+Math.min(3,Math.floor(fade*5))}:
    {direction,sheet:'recovery',pose:offset+(fade<.12?1:fade<.4?2:3)};
  if(attack) return side?{direction,sheet:'attacks',pose:sideStrike(attack)}:
    {direction,...turnStrike(attack,offset)};
  if(!reduced && moving && !bound) {
    const step=Math.floor(state.elapsed*(kind==='bear'?9:7))%4;
    return {direction,sheet:side?'side':'stride',pose:(side?4:offset)+step};
  }
  if(!reduced && hurt>0) {
    return side?{direction,sheet:'reaction',pose:clamp(Math.floor((.15-hurt)*24),0,3)}:
      {direction,sheet:'recovery',pose:offset+1};
  }
  const beat=idlePose(kind,reduced?0:state.elapsed);
  return {direction,sheet:side?'side':'idle',pose:offset+beat};
}

function sprite(g,image,kind,pose,flip,flash) {
  const cell=image.width/4;
  const size=kind==='bear'?118:110;
  const sx=(pose%4)*cell,sy=Math.floor(pose/4)*cell;
  const shadow=kind==='bear'?42:47;
  ellipse(g,'#04172280',0,0,shadow,11);
  ellipse(g,'#04162069',0,0,shadow*.72,7);
  if(flip) g.scale(-1,1);
  g.imageSmoothingEnabled=true;
  g.imageSmoothingQuality='medium';
  const draw=()=>g.drawImage(image,sx,sy,cell,cell,-size/2,-size*.935,size,size);
  draw();
  if(flash>0) {
    g.globalCompositeOperation='lighter';
    g.globalAlpha*=flash;
    draw();
  }
}

export function drawGuardianPreview(g,art,kind,x,y,time) {
  g.save();
  g.translate(x,y);
  g.scale(1.94,1.94);
  // Alternate the two short skill demonstrations with the breathing loop.
  const phase=time%8;
  const beat=phase%4;
  const pose=beat<3?idlePose(kind,beat):(phase<4?8:12)+Math.min(3,Math.floor((beat-3)*4));
  sprite(g,art.side,kind,pose,false,0);
  g.restore();
}

export function createGuardianRenderer(art) {
  let facing=1;
  return (g,enemy,hero,state,reduced,fade=0)=>{
    const {direction,sheet,pose}=guardianPose(enemy,hero,state,facing,reduced,fade);
    facing=direction;
    g.save();
    g.translate(enemy.x,enemy.y);
    g.globalAlpha*=clamp((1-fade)*2.5,0,1);
    sprite(g,art[sheet],enemy.kind,pose,directions[facing].x<0,
      reduced?0:clamp(fade*.5+enemy.hurt*2,0,.6));
    g.restore();
  };
}
