import {directionFromVector,directions} from '../characters/directions.js';
import {loadAtlases} from '../engine/assets.js';
import {clamp,ellipse} from '../engine/pixels.js';
import {elitePose} from './elite-art.js';
import {isSerpent,leapPosition} from './enemies.js';
import {beastPose,beastColumns} from './beast-art.js';

const paths={
  2:['thanh-doc-xa','san-xa'],3:['thiet-bi-hung','san-hung'],
  4:['bach-vien','san-tuyet'],5:['thanh-moc-thu-yeu','san-moc'],
  6:['huyet-nha-lang-vuong','san-truc','truc-lam-lang'],
  7:['doc-giac-te','san-hung','thiet-bi-hung'],
  8:['tat-phong-bao','san-moc','thanh-moc-thu-yeu'],
  9:['song-xa/thanh-xa','san-xa','thanh-doc-xa']
};
export const hasGuardianSheet=id=>Object.hasOwn(paths,id);
export const guardianSize={cobra:110,bear:118,ape:130,treant:146,alpha:139,rhino:149,cub:78,panther:149,jade:129,ivory:129};
const elite=kind=>kind==='panther' || isSerpent(kind);
const asset=(folder,name)=>new URL('../../assets/tower/'+folder+'/'+name+'.webp',import.meta.url).href;

// The panel only needs the lateral poses. Load the other sheets and court
// together before asking the server to start the timer.
function guardianFiles(folder,id,preview) {
  // Invalidate the old joint-based images cached for the early floors.
  const files={side:asset(folder,'guardian')+'?v=2'};
  if(!preview) Object.assign(files,{
    turns:asset(folder,'directions'),stride:asset(folder,'stride'),attacks:asset(folder,'attacks'),idle:asset(folder,'idle'),
    ...(id===6 && {pack:asset(folder,'pack')}),
    ...(id<6 && {reaction:asset(folder,'reaction'),recovery:asset(folder,'recovery')})
  });
  return files;
}

export async function loadGuardianArt(id,preview=false) {
  const [folder,court,courtFolder=folder]=paths[id];
  const files=guardianFiles(folder,id,preview);
  if(!preview) files.court=asset(courtFolder,court);
  if(id!==9) return loadAtlases(files);
  const [jade,ivory]=await Promise.all([loadAtlases(files),
    loadAtlases(guardianFiles('song-xa/bach-xa',id,preview))]);
  return {...jade,ivory};
}

// Interpolate the walk and windup between packets. A slam or splash can
// only enter its impact frames once the server has confirmed the hit.
export function guardianFrame(state,seconds,previous) {
  const dt=clamp(seconds,0,.066);
  const attacks=state.attacks.map(a=>({...a,age:a.resolved?a.age+dt:
    Math.min(a.age+dt,a.windup+(a.travel??0))}));
  // Match by id: wolves can enter or leave the pack between two packets.
  const enemies=state.enemies.map(actor=>{
    const cast=attacks.find(a=>a.owner===actor.id && !a.resolved && (a.travel || a.skill==='leap'));
    if(cast?.skill==='leap') return {...actor,...leapPosition(cast)};
    if(cast && cast.age>cast.windup) {
      const t=(cast.age-cast.windup)/cast.travel;
      return {...actor,x:cast.x+(cast.tx-cast.x)*t,y:cast.y+(cast.ty-cast.y)*t};
    }
    if(!actor.moving) return actor;
    const prev=Array.isArray(previous)?previous.find(e=>e.id===actor.id):previous;
    if(prev?.id!==actor.id) return actor;
    const t=dt/.066;
    return {...actor,x:prev.x+(actor.x-prev.x)*t,y:prev.y+(actor.y-prev.y)*t};
  });
  return {...state,elapsed:state.elapsed+dt,enemies,attacks};
}

const row={2:0,3:1,'-4':1,'-2':2,'-3':3,4:3};
const idle={
  cobra:[0,0,0,1,1,2,1,1,0,0,1,1,2,3,2,1],
  bear:[0,0,1,1,2,2,1,0,3,3],
  ape:[0,0,1,1,1,0,0,3,3,0,0,1,2,2,1,0],
  treant:[0,0,1,1,2,2,1,1,0,0,3,3,0,0]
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

// A skill has one clock for its illustration, warning and flight. The boulder
// leaves the hand at release. Landings wait for a confirmed server hit.
export const rockRelease=.49;
const sequences={
  leap:  ['attacks',0,[.14,.29,.48,.62,.85],6],
  rock:  ['attacks',8,[.08,.16,.26,.38,rockRelease,.61,.8],7],
  root:  ['side',8,[.32],2],
  vine:  ['side',12,[.29,.87],3],
  mend:  ['attacks',0,[.08,.22,.39,.58,.92],6],
  briar: ['attacks',8,[.13,.34,.53,.91],5]
};
function mountainStrike({skill,age,windup,resolved},side,offset) {
  const t=age/windup,after=age-windup;
  if(side) {
    const [sheet,start,times,hit]=sequences[skill];
    let index=0;
    while(index<times.length && t>=times[index]) index++;
    if(resolved) index=Math.min(sheet==='side'?3:7,hit+Math.floor(after/.115));
    return {sheet,pose:start+index};
  }
  const turns=i=>({sheet:'turns',pose:offset+i});
  const extra={sheet:'recovery',pose:offset};
  const rest={sheet:'idle',pose:offset};
  if(skill==='rock') return t<.15?turns(0):t<rockRelease?turns(3):t<.85?extra:rest;
  if(skill==='mend') return resolved?rest:extra;
  if(skill==='vine' && (resolved || t>.88)) return after>.19?rest:turns(3);
  if(resolved) return after>.22?rest:turns(2);
  return turns(t<(skill==='leap'?.48:.29)?0:1);
}

// Each frame is a complete drawing registered on its supporting feet or
// coils. The cast direction is locked, even if the player crosses behind it.
export function guardianPose(enemy,hero,state,previous=1,reduced=false,fade=0) {
  const {kind,x,y,moving,bound,hurt}=enemy;
  const attack=state.attacks.find(a=>a.owner===enemy.id && !a.cancelled && !a.secondary &&
    !(a.skill==='veil' && a.resolved) && a.age>=0 && a.age<a.windup+(a.travel??0)+(a.skill==='bite'?.17:.32));
  const target=Math.hypot(hero.x-x,hero.y-y)>4?directionFromVector(hero.x-x,hero.y-y):previous;
  const heading=(kind==='cub' || isSerpent(kind)) && moving?enemy.direction:undefined;
  const direction=fade || enemy.hp===0?previous:attack?.direction??heading??target;
  const side=Math.abs(direction)===1;
  if(elite(kind)) return {direction,...elitePose(enemy,state.elapsed,attack,side?undefined:row[direction],reduced,fade)};
  if(beastColumns[kind]) return {direction,...beastPose(enemy,state.elapsed,attack,side?undefined:row[direction],reduced,fade)};
  const offset=side?0:row[direction]*4;
  if(fade) return side?{direction,sheet:'reaction',pose:4+Math.min(3,Math.floor(fade*6.5))}:
    {direction,sheet:'recovery',pose:offset+(fade<.16?1:fade<.41?2:3)};
  if(attack && (kind==='ape' || kind==='treant')) return {direction,...mountainStrike(attack,side,offset)};
  if(attack) return side?{direction,sheet:'attacks',pose:sideStrike(attack)}:
    {direction,...turnStrike(attack,offset)};
  if(!reduced && moving && !bound) {
    const step=Math.floor(state.elapsed*(kind==='ape'?10:kind==='bear'?9:7))%4;
    return {direction,sheet:side?'side':'stride',pose:(side?4:offset)+step};
  }
  if(!reduced && hurt>0) {
    return side?{direction,sheet:'reaction',pose:clamp(Math.floor((.15-hurt)*24),0,3)}:
      {direction,sheet:'recovery',pose:offset+1};
  }
  const beat=idlePose(kind,reduced?0:state.elapsed);
  return {direction,sheet:side?'side':'idle',pose:offset+beat};
}

function sprite(g,image,kind,sheet,pose,flip,flash,lift) {
  const columns=elite(kind)?5:beastColumns[kind] && sheet==='idle'?2:sheet==='attacks'?4:beastColumns[kind]??4;
  const cell=image.width/columns;
  const size=guardianSize[kind];
  const sx=(pose%columns)*cell,sy=Math.floor(pose/columns)*cell;
  const shadow=(kind==='cub'?23:kind==='bear'?42:kind==='treant'?52:47)*(1-lift/280);
  ellipse(g,'#04172280',0,0,shadow,11);
  ellipse(g,'#04162069',0,0,shadow*.72,7);
  if(lift) g.translate(0,-lift);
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

export function createGuardianRenderer(art) {
  const facings=new Map();
  return (g,enemy,hero,state,reduced,fade=0)=>{
    const {direction,sheet,pose}=guardianPose(enemy,hero,state,facings.get(enemy.id)??enemy.facing,reduced,fade);
    facings.set(enemy.id,direction);
    g.save();
    g.translate(enemy.x,enemy.y);
    g.globalAlpha*=clamp((1-fade)*2.5,0,1);
    const atlas=enemy.kind==='ivory'?art.ivory:art;
    sprite(g,atlas[sheet],enemy.kind,sheet,pose,directions[direction].x<0,
      reduced?0:clamp(fade*.5+enemy.hurt*2,0,.6),enemy.lift??0);
    g.restore();
  };
}
