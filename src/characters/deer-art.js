import {directions} from './directions.js';
import {deerAtlasNames} from './mounts.js';
import {deerMountIds} from './deer.js';
import {deerSpriteFrames} from './deer-sprite-frames.js';
import {drawMountedRider} from './mounted-rider.js';
import {ellipse} from '../engine/pixels.js';

const views=[2,3,1,4,-2,-3,-1,-4];
const tienLocRank=deerMountIds.indexOf('tien-loc');
// Painted front three-quarter keys, with hips registered to the blue saddle.
// Source tiles face down-right. The same hip anchors mirror for down-left.
const tienDownFrames=[
  [266,232,-68],[264,232,-71],[264,236,-72],[262,239,-69]
].map(([x,y,seat],key)=>{
  const size=627,scale=.194;
  return [seat,scale,[key%2*size,Math.floor(key/2)*size,size,size,-x*scale,seat-y*scale]];
});
const poses=new WeakMap();
const strides=[.52,.49,.46,.45,.43];
const keys=[1,2,3];
const backKeys=[1,2,3,2];
const effectLife=.62;
const effectWidth=160, effectHeight=128;
const formations={
  'bach-loc':{row:0,width:88,height:30,light:'#fff1fc'},
  'van-loc':{row:1,width:102,height:34,light:'#f5ccff'},
  'tien-loc':{row:2,width:116,height:40,light:'#fff3ac'}
};
let glint;

export function deerFormationDepth(id) {
  const seal=formations[id];
  return seal ? seal.height/2+2 : 0;
}

function drawFormation(ctx,art,{row,width,height,light},time,reduced) {
  // Each row contains the floor pattern and its matching, pre-blurred light.
  // Padding leaves space for the halo without a blur pass on every player.
  const sw=art.naturalWidth/2,sh=art.naturalHeight/3;
  const w=width*1.25,h=height*1.75;
  ctx.save();
  ctx.imageSmoothingEnabled=true;
  const opacity=ctx.globalAlpha;
  ctx.globalAlpha=opacity*.84;
  ctx.drawImage(art,0,row*sh,sw,sh,-w/2,-h/2,w,h);
  ctx.globalCompositeOperation='lighter';
  ctx.globalAlpha=opacity*(reduced ? .36 : .36+.09*Math.sin(time*2.4+row));
  ctx.drawImage(art,sw,row*sh,sw,sh,-w/2,-h/2,w,h);
  // Only the lights travel along the rim. The seal stays on the ground as
  // the deer turns or lifts its hooves during a gallop.
  if (!reduced) {
    glint??=new Path2D('M0 -1 L.22 -.22 L.82 0 L.22 .22 L0 1 L-.22 .22 L-.82 0 L-.22 -.22 Z');
    ctx.fillStyle=light;
    const count=3+row;
    for (let i=0;i<count;i++) {
      const angle=time*.72+i*2*Math.PI/count;
      const x=Math.cos(angle)*width*.46,y=Math.sin(angle)*height*.46;
      const glow=.5+.5*Math.sin(time*4+i*2.4);
      const size=1+glow*1.6;
      ctx.save();
      ctx.globalAlpha=opacity*glow*.72;
      ctx.translate(x,y);
      ctx.scale(size,size);
      ctx.fill(glint);
      ctx.restore();
    }
  }
  ctx.restore();
}

// The four frontal Tiên Lộc frames only contain the left streamers. Follow
// the saddle seam in each source frame to reflect just the silk behind the body.
const frontSilk=[
  {span:597,edge:[[214,278],[214,300],[192,325],[185,356],[171,406],[169,455],[177,480],[167,620]]},
  {span:638,edge:[[232,276],[230,306],[211,330],[203,364],[190,393],[176,451],[153,484],[150,603]]},
  {span:657,edge:[[144,256],[156,278],[224,278],[223,307],[211,331],[193,367],[180,400],[165,451],[151,529]]},
  {span:678,edge:[[240,278],[239,318],[221,340],[211,377],[203,404],[185,448],[176,544]]}
];

function drawRightSilk(ctx,art,body,scale,key) {
  const [sx,sy,w,h,x,y]=body;
  const silk=frontSilk[key];
  if (!silk.clip) {
    const path=new Path2D();
    path.moveTo(0,silk.edge[0][1]);
    for (const [u,v] of silk.edge) path.lineTo(u,v);
    path.lineTo(0,silk.edge.at(-1)[1]);
    path.closePath();
    silk.clip=path;
  }
  ctx.save();
  ctx.translate(x+silk.span*scale,y);
  ctx.scale(-scale,scale);
  ctx.clip(silk.clip);
  ctx.imageSmoothingEnabled=Math.abs(ctx.getTransform().a)<.5;
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(art,sx,sy,w,h,0,0,w,h);
  ctx.restore();
}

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
  const down=rank===tienLocRank && view===1 && atlases.tienDeerDown;
  // Keep the preferred original profile on both flanks.
  const profile=rank===tienLocRank && view===2 ? 1 : view;
  const [seat,scale,body,near]=down ? tienDownFrames[key]
    : deerSpriteFrames[rank][profile][alternateRear?1:key];
  state.nameplate=Math.max(-body[5]+11,-seat+48)-49;
  ctx.save();
  ellipse(ctx,'#17273365',0,1,20+rank*3,5+rank*.65);
  const seal=formations[deerMountIds[rank]];
  if (seal && atlases.deerFormations) drawFormation(ctx,atlases.deerFormations,seal,time,reduced);
  if (atlases.deerEffects && !reduced) hoofEffects(ctx,atlases.deerEffects,hero,time,rank,state,period);
  const transform=ctx.getTransform();
  ctx.setTransform(transform.a,transform.b,transform.c,transform.d,Math.round(transform.e),Math.round(transform.f));
  if (rank===tienLocRank && row===0) drawRightSilk(ctx,art,body,scale,key);
  paintFrame(ctx,down || art,body,scale,mirrored);
  if (withRider) {
    drawMountedRider(ctx,atlases,hero.player,row,0,seat-(row===0?4:0),state.moving ? .085 : 0,.92,'deer');
    paintFrame(ctx,art,near,scale,mirrored);
  }
  ctx.restore();
}

export function drawDeerCompanion(ctx,atlases,hero,time,reduced) {
  ctx.save();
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
