import {directions} from './directions.js';
import {deerAtlasNames} from './mounts.js';
import {deerMountIds} from './deer.js';
import {deerSpriteFrames} from './deer-sprite-frames.js';
import {drawMountedRider} from './mounted-rider.js';
import {ellipse} from '../engine/pixels.js';

const views=[2,3,1,4,-2,-3,-1,-4];
const tienLocRank=deerMountIds.indexOf('tien-loc');
const poses=new WeakMap();
const strides=[.52,.49,.46,.45,.43];
const keys=[1,2,3];
const backKeys=[1,2,3,2];
const effectLife=.62;
const effectWidth=160, effectHeight=128;

function choosePose(actor,time,rank,row,moving,reduced) {
  let state=poses.get(actor);
  if (!state || state.rank!==rank || time-state.time>.65) {
    state={rank,time,start:time,stop:time-.10,moving,steps:[],nextStep:time,paw:1};
    poses.set(actor,state);
  }
  if (moving!==state.moving) {
    state.moving=moving;
    if (moving) state.start=state.nextStep=time;
    else state.stop=time;
  }
  const period=strides[rank]/(actor.deerBoost>1?1.2:1);
  const cycle=(time-state.start)/period;
  const sequence=row===4?backKeys:keys;
  const key=moving?(reduced?3:sequence[Math.floor(cycle*sequence.length)%sequence.length])
    :reduced || time-state.stop>=.10 ? 0 : 3;
  state.time=time;
  return {state,key,period};
}

function snapPixel(position,scale,origin) {
  return (Math.round(position*scale+origin)-origin)/scale;
}

function paintFrame(ctx,art,rect,scale,mirrored) {
  if (!rect) return;
  const [sx,sy,w,h,x,y]=rect;
  if (mirrored) ctx.scale(-1,1);
  const {a,d,e,f}=ctx.getTransform();
  // Align both sprite edges with the backing canvas while the camera moves.
  const left=snapPixel(x,a,e),top=snapPixel(y,d,f);
  const right=snapPixel(x+w*scale,a,e),bottom=snapPixel(y+h*scale,d,f);
  // Keep narrow antlers and tassels continuous when reducing by more than half.
  ctx.imageSmoothingEnabled=Math.abs(a)*scale<.5;
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(art,sx,sy,w,h,left,top,right-left,bottom-top);
  if (mirrored) ctx.scale(-1,1);
}

function hoofEffects(ctx,art,actor,time,rank,state,period) {
  const axis=directions[actor.direction]??directions[2];
  const preview=!Number.isFinite(actor.x)||!Number.isFinite(actor.y);
  const x=preview?0:actor.x,y=preview?0:actor.y;
  const visualRank=Math.min(4,rank);
  if (state.moving && time>=state.nextStep) {
    const {paw}=state;
    state.steps.push({x:x-axis.x*15+axis.lx*5*paw,y:y-axis.y*12+axis.ly*4*paw,at:time});
    state.paw=-paw;
    state.nextStep=time+period/2;
  }
  state.steps=state.steps.filter(step=>time-step.at<effectLife && Math.hypot(step.x-x,step.y-y)<74);
  for (const step of state.steps) {
    const age=(time-step.at)/effectLife;
    const frame=Math.min(3,Math.floor(age*4));
    const width=(23+visualRank*4)*(1+age*.25);
    const height=width*effectHeight/effectWidth;
    const dx=step.x-x-(preview?axis.x*age*35:0);
    const dy=step.y-y-(preview?axis.y*age*23:0);
    ctx.save();
    ctx.translate(dx,dy);
    const transform=ctx.getTransform();
    ctx.imageSmoothingEnabled=Math.hypot(transform.a,transform.b)*width<effectWidth;
    ctx.globalAlpha*=1-age*.65;
    ctx.drawImage(art,frame*effectWidth,visualRank*effectHeight,effectWidth,effectHeight,-width/2,-height*.72,width,height);
    ctx.restore();
  }
}

export function deerNameplateHeight(hero) {
  return poses.get(hero)?.nameplate??70;
}

export function drawDeer(ctx,atlases,hero,time,reduced,withRider=true,rank=deerMountIds.indexOf(hero.mounted)) {
  const art=atlases[deerAtlasNames[rank]];
  if (!art) return;
  const row=Math.max(0,views.indexOf(hero.direction));
  const {state,key,period}=choosePose(hero,time,rank,row,hero.stride>0,reduced);
  // The high-tier head-on rear sheets share the same support foot in keys 1 and 3.
  // Mirror the second contact to keep the gallop alternating beneath the centered saddle.
  const alternateRear=row===4 && rank>=3 && key===3;
  const mirrored=row>4 || alternateRear;
  const view=row>4?8-row:row;
  // Tiên Lộc's reference and gallop on the front diagonal form one consistent profile.
  // Use it for both flanks, keeping the rider and travel direction independent.
  const profile=rank===tienLocRank && view===2 ? 1 : view;
  const [seat,scale,body,near]=deerSpriteFrames[rank][profile][alternateRear?1:key];
  state.nameplate=Math.max(-body[5]+11,-seat+48)-49;
  ctx.save();
  ellipse(ctx,'#17273365',0,1,20+rank*3,5+rank*.65);
  if (atlases.deerEffects && !reduced) hoofEffects(ctx,atlases.deerEffects,hero,time,rank,state,period);
  const transform=ctx.getTransform();
  ctx.setTransform(transform.a,transform.b,transform.c,transform.d,Math.round(transform.e),Math.round(transform.f));
  paintFrame(ctx,art,body,scale,mirrored);
  if (withRider) {
    drawMountedRider(ctx,atlases,hero.player,row,0,seat-(row===0?4:0),key===0?0:.085,.92,'deer');
    paintFrame(ctx,art,near,scale,mirrored);
  }
  ctx.restore();
}

export function drawDeerCompanion(ctx,atlases,hero,time,reduced) {
  const axis=directions[hero.direction]??directions[2];
  ctx.save();
  ctx.translate(-axis.x*30+axis.lx*24,9-axis.y*19+axis.ly*12);
  ctx.scale(.52,.52);
  drawDeer(ctx,atlases,hero,time,reduced,false,hero.deerCompanion-1);
  ctx.restore();
}

export function drawWildDeer(ctx,art,animal,time,reduced) {
  if (!art) return;
  const row=Math.max(0,views.indexOf(animal.d));
  const {key}=choosePose(animal,time,0,row,animal.moving,reduced);
  const [,scale,body]=deerSpriteFrames[0][row>4?8-row:row][key];
  const wildScale=.83;
  ctx.save();
  ctx.translate(animal.x,animal.y);
  ctx.scale(wildScale,wildScale);
  paintFrame(ctx,art,body,scale,row>4);
  ctx.restore();
  const [, ,w,h,x,y]=body;
  animal.hitBox={x:animal.x+(row>4?-x-w*scale:x)*wildScale,y:animal.y+y*wildScale,
    w:w*scale*wildScale,h:h*scale*wildScale};
}
