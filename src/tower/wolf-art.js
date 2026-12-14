import {directionFromVector,directions} from '../characters/directions.js';
import {loadAtlases} from '../engine/assets.js';
import {clamp,ellipse} from '../engine/pixels.js';

const asset=name=>new URL('../../assets/tower/truc-lam-lang/'+name+'.webp',import.meta.url).href;
const files={side:asset('guardian'),angles:asset('directions'),court:asset('san-truc'),collapse:asset('collapse')};

export async function loadWolfPreview() {
  const {side}=await loadAtlases({side:files.side});
  return side;
}

export function loadWolfArt(){
  return loadAtlases(files);
}

// Paws, not sheet centres, anchor each hand-drawn pose. Long tails reach
// beyond the back legs and the extended leap has its own contact point.
const sideFeet=[
  [260,232],[252,232],[255,232],
  [254,211],[249,223],[269,224],
  [257,233],[251,233],[268,231],
  [244,237],[275,222],[269,237]
];
const angleFeet=[
  [[167,286],[164,279],[165,259],[164,281]],
  [[179,255],[174,255],[167,243],[163,249]],
  [[164,254],[157,253],[155,252],[154,258]],
  [[180,239],[175,238],[177,235],[175,241]]
];
const rowFor={2:0,3:1,'-4':1,'-2':2,'-3':3,4:3};
const rowStarts=[0,312,619,929,1254];

function sprite(ctx,art,direction,pose,scale,flash=0){
  const row=rowFor[direction];
  const side=row===undefined;
  const [ax,ay]=side?sideFeet[pose]:angleFeet[row][pose];
  const sx=side?(pose%3)*512:pose*313;
  const sy=side?Math.floor(pose/3)*256:rowStarts[row];
  const w=side?512:313,h=side?256:rowStarts[row+1]-sy;
  const image=side?art.side:art.angles;
  const flip=directions[direction].x<0;
  ctx.save();
  ctx.scale(flip?-1:1,1);
  ctx.imageSmoothingEnabled=true;
  const draw=()=>ctx.drawImage(image,sx,sy,w,h,-ax*scale,-ay*scale,w*scale,h*scale);
  draw();
  if(flash>0) {
    ctx.globalCompositeOperation='lighter';
    ctx.globalAlpha*=flash;
    draw();
  }
  ctx.restore();
}

// Online snapshots arrive about 66 ms apart. Sample the committed trajectory
// between packets without moving the authoritative target or predicting hits.
export function wolfFrame(state,seconds) {
  const dt=clamp(seconds,0,.066);
  if(!dt || !state.attacks.length) return state;
  const attacks=state.attacks.map(a=>({...a,age:a.age+dt}));
  const charge=attacks.find(a=>a.travel && !a.resolved && a.age>a.windup);
  if(!charge) return {...state,attacks};
  const t=Math.min(1,(charge.age-charge.windup)/charge.travel);
  const x=charge.x+(charge.tx-charge.x)*t;
  const y=charge.y+(charge.ty-charge.y)*t;
  return {...state,attacks,enemies:[{...state.enemies[0],x,y}]};
}

// Resolve the delayed second bite independently of the initial windup.
// Facing stays locked to the telegraphed path even after the wolf passes you.
export function wolfPose(enemy,hero,attacks,time,previous=2){
  const active=attacks.find(a=>a.owner===enemy.id && a.age>=0 &&
    a.age<a.windup+(a.travel??0)+.19);
  let dx=hero.x-enemy.x,dy=hero.y-enemy.y;
  if(active){
    dx=active.tx-(active.travel?active.x:enemy.x);
    dy=active.ty-(active.travel?active.y:enemy.y);
  }
  const direction=Math.hypot(dx,dy)>3?directionFromVector(dx,dy):previous;
  const side=Math.abs(direction)===1;
  let lift=0,pose=0;
  if(active){
    const after=active.age-active.windup;
    if(active.travel) {
      if(after<0) pose=side?(active.age<active.windup*.47?2:9):1;
      else if(after<active.travel){
        pose=side?10:2;
        lift=Math.sin(Math.PI*after/active.travel)*14;
      } else pose=side?11:1;
    } else {
      pose=after<-.08?(side?2:1):(side?8:2);
    }
  } else if(enemy.moving && !enemy.bound) {
    const step=Math.floor(time*11)%4;
    pose=side?[3,5,4,5][step]:[3,2,3,1][step];
  } else if(side && time%3>2.25) pose=1;
  return {direction,pose,lift};
}

function collapse(ctx,image,facing,fade){
  const axis=directions[facing];
  const row=axis.y===0?0:axis.y<0?3:axis.x===0?1:2;
  const cell=image.width/4;
  const size=[168,136,149,136][row];
  const frame=Math.min(3,Math.floor(fade*6.5));
  if(axis.x<0) ctx.scale(-1,1);
  ctx.imageSmoothingEnabled=true;
  ctx.drawImage(image,frame*cell,row*cell,cell,cell,-size/2,-size*.935,size,size);
}

export function createWolfRenderer(art) {
  let facing=2;
  return function draw(ctx,enemy,hero,state,reduced,fade=0){
    const motion=wolfPose(enemy,hero,state.attacks,state.elapsed,facing);
    if(!fade && enemy.hp!==0) facing=motion.direction;
    const side=Math.abs(facing)===1;
    let pose=enemy.hp===0?(side && state.elapsed%3>2.25?1:0):motion.pose;
    if(reduced && enemy.moving && !enemy.skill) pose=0;
    const lift=reduced?0:motion.lift;
    ctx.save();
    ctx.translate(enemy.x,enemy.y);
    ctx.globalAlpha*=clamp((1-fade)*2.5,0,1);
    ellipse(ctx,'#071e2590',0,0,side?49:38,12);
    ellipse(ctx,'#0619227a',0,0,side?34:27,8);
    ctx.translate(0,-lift);
    if(fade) collapse(ctx,art.collapse,facing,fade);
    else sprite(ctx,art,facing,pose,side ? .411 : .403,reduced?0:clamp(enemy.hurt*2.5,0,.65));
    ctx.restore();
  };
}
