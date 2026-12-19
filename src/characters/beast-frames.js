import {ornamentTime} from './ride-evolution.js';
import {models,trains} from './beast-models.js';

const views=[2,3,1,4,-2,-3,-1,-4];
// Keep the attachment in saddle space; the parent renderer owns the gait,
// flight and turn. Only fins and plumes flutter independently.
export function regalia(ctx,art,actor,kind,tier,x,y,time,reduced) {
  const path=actor.ridePath;
  if (!art || tier<4 || !(path===1||path===2)) return;
  const model=models[kind];
  const row=Math.max(0,views.indexOf(actor.direction));
  const view=Math.min(row,8-row);
  const [dx,dy,width]=model.anchors[view];
  const [sx,sy,sw,sh]=model.crops[path-1];
  const symmetric=kind==='deer';
  const pair=!symmetric && (view===0 || view===4);
  const scale=tier===4 ? .79 : 1;
  const w=width*scale*(pair ? .79 : 1);
  const h=w*sh/sw;
  const flutter=kind==='kun'||kind==='crane';
  const angle=flutter&&!reduced ? Math.sin(ornamentTime(actor,time,reduced)*6+path)*.065 : 0;
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(row>4?1:-1,1);
  ctx.translate(dx*scale,dy*scale);
  ctx.imageSmoothingEnabled=w<sw;
  ctx.imageSmoothingQuality='medium';
  for(let i=0;i<(pair?2:1);i++) {
    ctx.save();
    if(i) ctx.scale(-1,1);
    if(kind==='tiger' && view===0) ctx.translate(20*scale,4*scale);
    ctx.rotate(symmetric ? 0 : angle+[.48,.21,-.09,-.37,-.55][view]);
    piece(ctx,art,[sx,sy,sw,sh],0,-w*(symmetric ? .5 : .13),-h*(symmetric ? .55 : .66),w,h);
    ctx.restore();
  }
  ctx.restore();
}

function piece(ctx,art,[x,y,w,h],sheet,...destination) {
  const scale=art.width/1254;
  ctx.drawImage(art,x*scale,(sheet*1254+y)*scale,w*scale,h*scale,...destination);
}

// Tier V gains a second layer. A profile shows a single flank. From the
// front and back the two halves open around the spine, behind the saddle.
export function train(ctx,art,actor,kind,tier,x,y,time,reduced) {
  const path=actor.ridePath;
  if (!art || tier!==5 || !(path===1||path===2)) return;
  const row=Math.max(0,views.indexOf(actor.direction));
  const view=Math.min(row,8-row);
  const {crops,size:[back,drop,span]}=trains[kind];
  const crop=crops[path-1];
  const wing=kind==='kun';
  const axial=view===0||view===4;
  const t=ornamentTime(actor,time,reduced)*5;
  const pulse=Math.sin(t*(path===1?1:.75))* .075;
  const width=span*(axial ? .69 : view===2?1:.85);
  const height=width*crop[3]/crop[2];
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(row>4?1:-1,1);
  ctx.translate(back*[0,.7,1,.7,0][view],drop-back*[.46,.32,0,-.32,-.46][view]);
  ctx.imageSmoothingEnabled=true;
  ctx.imageSmoothingQuality='high';
  const angle=wing ? [-.18,-.42,-.28,-.1,.04] : [-.42,-.34,-.07,.32,.52];
  for(let side=0;side<(axial?2:1);side++) {
    ctx.save();
    if(side) ctx.scale(-1,1);
    ctx.rotate(angle[view]+pulse);
    piece(ctx,art,crop,1,-width*.07,-height*(wing ? .72 : .30),width,height);
    ctx.restore();
  }
  ctx.restore();
}

// Single sword wheel, suspended behind the cantle. Keep the centre clear
// in axial views so it cannot replace the rider's face or the tiger's head.
export function swordWheel(ctx,art,actor,tier,seat,time,reduced) {
  if (!art || tier<4 || !actor.ridePath) return;
  const row=Math.max(0,views.indexOf(actor.direction));
  const view=Math.min(row,8-row);
  const size=tier===5?46:36;
  const bob=reduced?0:2*Math.sin(time*3.4);
  ctx.save();
  ctx.scale(row>4?1:-1,1);
  ctx.translate([31,35,39,35,31][view],seat-19+bob);
  ctx.imageSmoothingEnabled=true;
  ctx.imageSmoothingQuality='high';
  if (!reduced) ctx.rotate(.14*Math.sin(time*2));
  piece(ctx,art,[323+(actor.ridePath-1)*304,585,304,304],1,-size/2,-size/2,size,size);
  ctx.restore();
}
