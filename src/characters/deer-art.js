import {regalia,train} from './beast-frames.js';
import {bodyFrame,rideMotion} from './ride-evolution.js';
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

function drawRightSilk(ctx,art,body,scale,key,colors) {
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
  bodyFrame(ctx,colors,art,sx,sy,w,h,0,0,w,h);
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
  const period=strides[rank]*(actor.ridePath===1 ? .94 : actor.ridePath===2 ? 1.14 : 1)/(actor.deerBoost>1?1.2:1);
  const cycle=(time-state.start)/period;
  const sequence=row===4?backKeys:actor.ridePath===1?[1,2,3,3]:actor.ridePath===2?[1,2,2,3]:keys;
  const key=moving?(reduced?3:sequence[Math.floor(cycle*sequence.length)%sequence.length])
    :reduced || time-state.stop>=.10 ? 0 : 3;
  state.time=time;
  return {state,key,period};
}

function snapPixel(position,scale,origin) {
  return (Math.round(position*scale+origin)-origin)/scale;
}

// Tile-local outlines of the near antler. The breaks between its three
// pendants expose the rider, while the tail and saddle stay behind them.
const antlerEdges=[
  [[166,45],[154,67],[156,91],[177,109],[188,128],[171,146],[150,149],[127,140],[116,124],[115,107],[125,122],[142,130],[159,128],[166,121],[143,109],[136,93],[140,70],[152,54]],
  [[195,0],[418,0],[418,193],[370,180],[340,192],[313,187],[326,177],[305,165],[294,165],[292,185],[268,189],[246,183],[232,171],[204,171],[185,166],[173,150],[198,155],[184,135],[168,118],[173,104],[195,86],[189,66],[192,46]]
];
// Local offsets of the outer tine, broad beam and each jade drop per key.
const antlerOffsets=[
  [0,0,0,0,163,219,297],
  [11,4,-1,0,166,222,298],
  [0,3,-1,3,163,219,297],
  [-2,14,-4,7,163,216,299]
];

function clipAntler(ctx,key,left,top,unitX,unitY) {
  const [tx,ty,bx,by,outer,middle,inner]=antlerOffsets[key];
  ctx.beginPath();
  function outline(points,dx,dy) {
    for (const [i,[x,y]] of points.entries()) {
      const u=left+(x+dx)*unitX,v=top+(y+dy)*unitY;
      if (i===0) ctx.moveTo(u,v);
      else ctx.lineTo(u,v);
    }
    ctx.closePath();
  }
  outline(antlerEdges[0],tx,ty);
  outline(antlerEdges[1],bx,by);
  const drop=[[0,0],[-4,4],[-3,10],[-12,21],[-3,31],[-8,39],[-8,65],[0,73],[8,65],[8,39],[3,31],[12,21],[3,10],[4,4]];
  outline(drop,outer,147+ty);
  outline(drop,middle,172+by);
  outline([[3,0],[-3,0],[-4,10],[-8,16],[-8,62],[0,70],[8,62],[8,16],[4,10]],inner,161+by);
  ctx.clip();
}

function paintFrame(ctx,art,rect,scale,mirrored,antlerKey,colors) {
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
  if (antlerKey!==undefined) {
    ctx.save();
    clipAntler(ctx,antlerKey,left,top,(right-left)/w,(bottom-top)/h);
  }
  bodyFrame(ctx,colors,art,sx,sy,w,h,left,top,right-left,bottom-top);
  if (antlerKey!==undefined) ctx.restore();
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

// Nguyệt Lộc uses complete poses. The second half of each row is a
// gallop. Seat offsets track the vertical displacement of the painted back.
function drawMoonDeer(ctx,atlases,hero,time,reduced,withRider,rank,row) {
  const {state,period}=choosePose(hero,time,rank,row,hero.stride>0,reduced);
  const view=Math.min(row,8-row);
  const dt=Math.min(.1,Math.max(0,time-(state.moonTime??time)));
  state.moonTime=time;
  if (state.gallop!==state.moving) {
    state.gallop=state.moving;
    state.phase=0;
  } else if (!reduced) state.phase=(state.phase+dt/(state.moving?period:1.9))%1;
  const pose=reduced?0:Math.floor(state.phase*8)+(state.moving?8:0);
  const bob=[0,1,1,1,0,-1,-1,-1,3,1,-1,-3,-3,-1,1,3][pose];
  const unit=rank===4 ? .85 : .77;
  const seat=([-69,-70,-70,-70,-71][view]+bob)*unit;
  state.nameplate=Math.ceil([107,134,141,138,132][view]*unit)-38;
  ctx.save();
  ellipse(ctx,'#17273365',0,1,30,7);
  if (atlases.deerFormations) drawFormation(ctx,atlases.deerFormations,formations['van-loc'],time,reduced);
  if (atlases.deerEffects && !reduced) hoofEffects(ctx,atlases.deerEffects,hero,time,3,state,period);
  const {a,b,c,d,e,f}=ctx.getTransform();
  ctx.setTransform(a,b,c,d,Math.round(e),Math.round(f));
  ctx.save();
  if (row>4) ctx.scale(-1,1);
  ctx.imageSmoothingEnabled=Math.abs(a)*unit<1;
  ctx.drawImage(atlases.moonDeer,pose*192,view*156,192,156,-96*unit,-140*unit,192*unit,156*unit);
  ctx.restore();
  if (withRider) {
    if (view===0) {
      // Hide only the rider's lap behind the forehead, keeping the shoulders visible.
      ctx.beginPath();
      ctx.moveTo(-50,seat-55);
      ctx.lineTo(50,seat-55);
      ctx.lineTo(50,seat+16);
      ctx.lineTo(20*unit,seat-1);
      ctx.lineTo(12*unit,seat-6);
      ctx.quadraticCurveTo(0,seat+2,-12*unit,seat-6);
      ctx.lineTo(-20*unit,seat-1);
      ctx.lineTo(-50,seat+16);
      ctx.closePath();
      ctx.clip();
    }
    drawMountedRider(ctx,atlases,hero.player,row,0,seat,state.moving ? .055 : 0,.96,'deer');
  }
  ctx.restore();
}

export function drawDeer(ctx,atlases,hero,time,reduced,withRider=true,rank=deerMountIds.indexOf(hero.mounted)) {
  if (rank>=3 && hero.ridePath===2) {
    if (!atlases.moonDeer) return;
    return drawMoonDeer(ctx,atlases,hero,time,reduced,withRider,rank,Math.max(0,views.indexOf(hero.direction)));
  }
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
  const colors=rideMotion(ctx,hero,'deer',time,reduced,seat,(time-state.start)/period);
  train(ctx,atlases.branchRegalia,hero,'deer',rank+1,0,seat,time,reduced);
  if (rank===tienLocRank && row===0) drawRightSilk(ctx,art,body,scale,key,colors);
  paintFrame(ctx,down || art,body,scale,mirrored,undefined,colors);
  regalia(ctx,atlases.branchRegalia,hero,'deer',rank+1,0,seat,time,reduced);
  if (withRider) {
    drawMountedRider(ctx,atlases,hero.player,row,0,seat-(row===0?4:0),state.moving ? .085 : 0,.92,'deer');
    // Let the antlers frame the face while the chest still covers the far leg.
    if (colors && (view===0 || down)) {
      ctx.beginPath();
      ctx.rect(-150,seat-15,300,200);
      ctx.clip();
    }
    if (down) paintFrame(ctx,down,body,scale,mirrored,key,colors);
    else paintFrame(ctx,art,near,scale,mirrored,undefined,colors);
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
