import {regalia,swordWheel} from './beast-frames.js';
import {bodyFrame,rideMotion} from './ride-evolution.js';
import {directions} from './directions.js';
import {tigerMountIds} from './tiger.js';
import {tigerAtlasNames} from './mounts.js';
import {tigerSpriteFrames} from './tiger-sprite-frames.js';
import {drawTigerRider} from './tiger-rider.js';
import {tigerBounds} from './tiger-geometry.js';
import {ellipse} from '../engine/pixels.js';

const views=[2,3,1,4,-2,-3,-1,-4];
const strides=[.47,.44,.43,.42,.46];
const motion=new WeakMap();
const plateHeights=tigerSpriteFrames.map(rank=>Math.max(...rank.flat().map(frame=>Math.max(-frame[5]+10,-frame[6]+56)))-49);

export function tigerNameplateHeight(hero) {
  return plateHeights[tigerMountIds.indexOf(hero.mounted)]??72;
}

function pose(actor,rank,direction,moving,time,reduced) {
  const row=Math.max(0,views.indexOf(direction));
  const view=Math.min(row,8-row);
  const keys=tigerSpriteFrames[rank][view];
  let state=motion.get(actor);
  if (!state || state.rank!==rank || time-state.last>.65 || time<state.last) {
    state={rank,phase:0,last:time,stop:-1,moving,steps:[],next:time,paw:1};
    motion.set(actor,state);
  }
  const period=strides[rank]*(actor.ridePath===1 ? 1.08 : actor.ridePath===2 ? .88 : 1)/(actor.tigerBoost>1?1.23:1);
  if (moving!==state.moving) {
    state.moving=moving;
    state.phase=0;
    if (!moving) state.stop=time;
    else state.next=time;
  } else state.phase+=(time-state.last)/period;
  state.last=time;
  // Use full painted strides. In axial views the front and rear legs overlap in perspective.
  const phase=state.phase%1;
  const gait=actor.ridePath===1?[1,2,2,3,4]:actor.ridePath===2?[1,1,2,3,4,4]:[1,2,3,4];
  const run=keys[4]?gait[Math.floor(phase*gait.length)]:1+Math.floor(phase*3);
  const alert=keys[5] && (actor.ridePath===2 ? state.phase%7>6 : state.phase%11>9.65);
  const key=reduced?(moving?1:0):moving?run:time-state.stop<.085?3:alert?5:0;
  return {row,view,state,period,frame:keys[key],key};
}

function paint(ctx,art,frame,mirror,colors) {
  const [x,y,w,h,,,,scale]=frame;
  ctx.save();
  if (mirror) ctx.scale(-1,1);
  const transform=ctx.getTransform();
  ctx.imageSmoothingEnabled=Math.abs(transform.a*scale)<.55;
  ctx.imageSmoothingQuality='high';
  bodyFrame(ctx,colors,art,x,y,w,h,...tigerBounds(transform,frame));
  ctx.restore();
}

function seal(ctx,art,rank,frame,x,y,size,alpha) {
  ctx.save();
  ctx.globalAlpha*=alpha;
  ctx.imageSmoothingEnabled=true;
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(art,448*frame,288*rank,448,288,x-size/2,y-size*134/448,size,size*288/448);
  ctx.restore();
}

function pawMarks(ctx,art,actor,time,rank,{state,period}) {
  const axis=directions[actor.direction]??directions[1];
  const preview=!Number.isFinite(actor.x);
  const x=preview?0:actor.x,y=preview?0:actor.y;
  const boost=actor.tigerBoost>1;
  if (rank>=3 || boost) {
    const pulse=.5+.5*Math.cos(time*(boost?8:3.5));
    const width=(60+rank*14)*(boost?1.26:1)*(1+.04*pulse);
    seal(ctx,art,rank,2,0,0,width,(boost?.87:.48)+pulse*.12);
  }
  if (state.moving && time>=state.next) {
    const offset=9+rank*3;
    state.steps.push({x:x-axis.x*offset+axis.lx*6*state.paw,y:y-axis.y*offset*.58+axis.ly*4*state.paw,at:time});
    state.paw=-state.paw;
    state.next=time+period/2;
  }
  state.steps=state.steps.filter(p=>time-p.at<.55 && Math.hypot(p.x-x,p.y-y)<110);
  for (const step of state.steps) {
    const age=(time-step.at)/.55,trail=preview?age*62:0;
    seal(ctx,art,rank,Math.floor(age*4),step.x-x-axis.x*trail,step.y-y-axis.y*trail*.6,
      (34+rank*5)*(boost?1.4:1),1-age*.6);
  }
}

export function drawTiger(ctx,atlases,hero,time,reduced,withRider=true,rank=tigerMountIds.indexOf(hero.mounted)) {
  // The wings are baked into the high tier sheets. Use Linh Hổ's complete
  // wingless gait and matching rider pivots, at the evolved body size.
  const evolved=rank>=3 && (hero.ridePath===1 || hero.ridePath===2);
  const bodyRank=evolved?1:rank;
  const art=atlases[tigerAtlasNames[bodyRank]];
  if (!art) return;
  const current=pose(hero,bodyRank,hero.direction,hero.stride>0,time,reduced);
  if (evolved) {
    const scale=rank===4?1.65:1.38;
    current.frame=current.frame.map((v,i)=>i<4?v:v*scale);
  }
  const {row,frame}=current;
  const mirror=row>4;
  ctx.save();
  const {a,b,c,d,e,f}=ctx.getTransform();
  ctx.setTransform(a,b,c,d,Math.round(e),Math.round(f));
  ellipse(ctx,'#14253365',0,0,23+rank*4,5+rank);
  if (atlases.tigerEffects && !reduced) pawMarks(ctx,atlases.tigerEffects,hero,time,rank,current);
  const colors=rideMotion(ctx,hero,"tiger",time,reduced,frame[6],current.state.phase);
  if (evolved) swordWheel(ctx,atlases.branchRegalia,hero,rank+1,frame[6],time,reduced);
  const front=withRider && row===0;
  // Let the animal's actual silhouette cover the far leg, even as the shoulders move.
  if (withRider && current.view===1) drawTigerRider(ctx,atlases.tigerRiders,hero.player,bodyRank,current,true,atlases);
  // In front view the crest, ears and face pass in front of the rider.
  // Sơn Hổ and Linh Hổ have a raised tail which must stay behind the rider.
  if (!front || bodyRank<2) paint(ctx,art,frame,mirror,colors);
  if (!front) regalia(ctx,atlases.branchRegalia,hero,'tiger',rank+1,0,frame[6],time,reduced);
  if (withRider) drawTigerRider(ctx,atlases.tigerRiders,hero.player,bodyRank,current,false,atlases);
  if (front) {
    if (bodyRank<2) {
      const crest=frame[6]+(bodyRank===0?[4,4,4,4,4,0]:[-1,-2,0,-2,0,-5])[current.key];
      ctx.beginPath();
      ctx.moveTo(-50,crest+9);
      ctx.quadraticCurveTo(0,crest-10,50,crest+9);
      ctx.lineTo(50,50);
      ctx.lineTo(-50,50);
      ctx.clip();
    }
    paint(ctx,art,frame,false,colors);
    regalia(ctx,atlases.branchRegalia,hero,'tiger',rank+1,0,frame[6],time,reduced);
  }
  ctx.restore();
}

export function drawTigerCompanion(ctx,atlases,hero,time,reduced) {
  ctx.save();
  ctx.scale(.50,.50);
  drawTiger(ctx,atlases,hero,time,reduced,false,hero.tigerCompanion-1);
  ctx.restore();
}

export function drawWildTiger(ctx,art,animal,time,reduced) {
  if (!art) return;
  const {row,frame}=pose(animal,0,animal.d,animal.moving,time,reduced);
  const [,,w,h,x,y,,scale]=frame;
  const size=.82;
  ctx.save();
  ctx.translate(animal.x,animal.y);
  ctx.scale(size,size);
  paint(ctx,art,frame,row>4);
  ctx.restore();
  animal.hitBox={x:animal.x+(row>4?-x-w*scale:x)*size,y:animal.y+y*size,w:w*scale*size,h:h*scale*size};
}
