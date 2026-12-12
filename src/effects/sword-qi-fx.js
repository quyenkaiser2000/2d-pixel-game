import {Painter, WHITE, createFrame, ease, ramp, seg, writeLightLayer} from './pixel-fx/painter.js';
import {GOLD, JADE} from './pixel-fx/sword-art.js';

// Short ribbons follow the original combo's three directions of motion.
const sweeps = [
  {x:20,y:-21,rx:30,ry:18,start:2.64,end:-.38,contact:.48,width:4},
  {x:14,y:-32,rx:23,ry:27,start:1.14,end:-1.35,contact:.68,width:4.5}
];
const frame = createFrame(214,124,-28,-99);
const brush = new Painter(frame);

const swordTrails = {
  'kiem-bach-nha': {colors:ramp(['#354772','#838bbe','#d6ddff','#fff8ee']),width:1.52,echo:6,mark:fang},
  'kiem-quang-bang-vu': {colors:ramp(['#164f88','#30a9e0','#84e7ff','#ebfdff']),width:1.78,echo:0,mark:iceShard},
  'kiem-truc-tap': {colors:ramp(['#3b5538','#7eaa4c','#c3dc79','#f5ebb0']),width:1.30,echo:4,mark:bamboo}
};

// Marks are drawn in the moving trail's local tangent and normal.
function fang(p, at, [shadow,body,shine,edge], age, index, reduced) {
  const length=(index%2===0?16:11)*(1-.38*age);
  p.poly([at(-7,-3),at(3,2),at(5,-4),at(1,-length),at(-2,-7)],shadow);
  p.poly([at(-5,-2),at(3,0),at(3,-4),at(1,-length+2),at(-2,-7)],shine);
  p.line(...at(3,-2),...at(1,-length+2),edge,.92);
  if (!reduced) p.line(...at(-5,-7),...at(-10,-10-age*6),body,.72);
}

function iceShard(p, at, [shadow,body,shine,edge], age, index, reduced) {
  const distance=4+age*13+(index%2)*4;
  const size=index%2===0?5:3;
  const crown=at(2,distance+size+3), tip=at(-1,distance-size);
  const left=at(-size,distance+1), right=at(size+2,distance);
  p.poly([crown,right,tip,left],body);
  p.poly([crown,tip,left],shine);
  p.line(...crown,...at(0,distance-2),edge);
  p.line(...right,...tip,shadow);
  if (!reduced) {
    p.poly([at(-7,distance-2),at(-4,distance-1),at(-6,distance+3)],edge,.83);
    p.dot(...at(8,distance+7),shine,.76);
    p.glow(...crown,4,shine,.45);
  }
}

function bamboo(p, at, [shadow,body,shine,edge], age, index, reduced) {
  p.beam(...at(0,-6),...at(0,2),1.7,shadow);
  p.line(...at(1,-5),...at(1,1),edge);
  if (index%2 || reduced) return;
  const drift=age*9;
  p.poly([at(-1,3+drift),at(2,9+drift),at(14,13+drift),at(10,6+drift),at(4,4+drift)],body);
  p.line(...at(0,4+drift),...at(11,11+drift),shine,.88);
  p.poly([at(1,-4),at(6,-9),at(13,-9),at(8,-5)],shadow,.82);
}

function trailMark(p, style, point, next, distance, age, index, reduced) {
  const dx=next.x-point.x, dy=next.y-point.y;
  const length=Math.hypot(dx,dy) || 1;
  const [x,y]=offset(point,distance);
  const at=(tangent,normal)=>[
    x+dx/length*tangent+point.nx*normal,
    y+dy/length*tangent+point.ny*normal
  ];
  style.mark(p,at,style.colors,age,index,reduced);
}

function sweepPoint(sweep, progress) {
  const angle = sweep.start+(sweep.end-sweep.start)*progress;
  const dx = Math.cos(angle), dy = Math.sin(angle);
  // The outward normal of an ellipse, shared by the edge and the ribbon.
  const length = Math.hypot(dx/sweep.rx,dy/sweep.ry);
  return {x:sweep.x+dx*sweep.rx, y:sweep.y+dy*sweep.ry, nx:dx/(sweep.rx*length), ny:dy/(sweep.ry*length)};
}

function offset(point, distance) {
  return [point.x+point.nx*distance, point.y+point.ny*distance];
}

for (const sweep of sweeps) sweep.tip=sweepPoint(sweep,sweep.contact);

function drawSweep(p, sweep, t, reduced, bright, style) {
  const start = .81*seg(t,.04,1);
  const end = sweep.contact+(1-sweep.contact)*ease.outCubic(seg(t,0,.62));
  const steps = 18;
  const profile = Array.from({length:steps+1}, (_, i) => {
    const u = i/steps;
    return {point:sweepPoint(sweep,start+(end-start)*u), width:sweep.width*(style?.width??1)*Math.sin(Math.PI*u)**.74};
  });
  const [shadow,body,shine,edge]=style?.colors??[JADE[2],JADE[4],JADE[5],JADE[6]];

  for (let i=0;i<steps;i++) {
    const {point:a,width:aw} = profile[i], {point:b,width:bw} = profile[i+1];
    const u = i/steps;
    const rimA = offset(a,aw*.36), rimB = offset(b,bw*.36);
    p.poly([rimA,rimB,offset(b,-bw*.64),offset(a,-aw*.64)],shadow,.8);
    const coreDepth=style ? .5 : .27;
    p.poly([rimA,rimB,offset(b,-bw*coreDepth),offset(a,-aw*coreDepth)],bright ? shine : body,.68+.32*u);
    p.line(...rimA,...rimB,u>.45 ? (t<.48 ? WHITE : edge) : shine,.56+.44*u);
    if (!reduced && i > steps/2) p.glowLine(...rimA,...rimB,3.5,shine,.21);
    if (style?.echo && (i%3!==2 || u>.45) && i>1 && i<steps-2) {
      const spread=style.echo*(.55+u*.45);
      p.beam(...offset(a,-aw-spread),...offset(b,-bw-spread),1.7,shine,.79);
    }
  }

  if (!reduced && t<.5) {
    const head=profile[steps-1].point;
    const edgeLength=4*(1-2*t);
    p.line(head.x,head.y-edgeLength,head.x,head.y+edgeLength,WHITE);
    p.glow(head.x,head.y,edgeLength+1,shine,.55);
  }

  if (style) {
    for (const [index,i] of (reduced ? [6,12] : [3,7,11,15]).entries()) {
      const {point,width}=profile[i];
      trailMark(p,style,point,profile[i+1].point,width*.36,t,index,reduced);
    }
  } else if (!reduced && t<.76) {
    const linger = 1-seg(t,.12,.76);
    for (let i=3;i<steps-4;i+=2) {
      const {point,width} = profile[i];
      const after = profile[i+1].point;
      const drift = -width*.7-4-t*7;
      p.line(...offset(point,drift),...offset(after,drift),JADE[5],.44*linger);
    }
  }
}

function drawThrust(p, t, reach, reduced, style) {
  const tip = reach*(.56+.5*ease.outCubic(seg(t,0,.62)));
  const tail = 20+(tip-20)*.80*seg(t,.23,1);
  const shoulder = tail+(tip-tail)*.67;
  const y = -31;
  const [shadow,body,shine,edge]=style?.colors??[JADE[3],GOLD[5],GOLD[5],JADE[6]];
  const span=style?.width??1;
  p.poly([[tail,y+2],[shoulder,y-4*span],[tip,y],[shoulder,y+4*span]],shadow);
  p.poly([[tail+3,y+1],[shoulder,y-2.5*span],[tip,y],[shoulder,y+2*span]],body);
  p.line(tail+3,y,tip,y,WHITE,.94);
  if (style) {
    const marks=reduced?[.46,.72]:[.22,.42,.62,.82];
    for (const [index,fraction] of marks.entries()) {
      const x=tail+(tip-tail)*fraction;
      trailMark(p,style,{x,y,nx:0,ny:-1},{x:x+1,y},2*span,t,index,reduced);
    }
  }
  if (reduced) return;
  p.glowLine(shoulder-9,y,tip,y,4,shine,.42);
  p.line(tail+8,y-6,shoulder+9,y-8,edge,.45);
  p.line(shoulder-5,y+6,tip-2,y+3,shine,.65);
}

// Allocate one small strip at a time. Uploading a new trail sample should
// never invalidate the entire combo texture. Actors share both layers.
// The fixed ring caps texture storage at 7.3 MiB even with many sword looks.
const stripSize=6;
const strips=[];
const tiles=Array.from({length:36},(_,i)=>({
  x:i%stripSize*frame.w, strip:Math.floor(i/stripSize)
}));
let ink, light, lightPixels, nextTile=0;

function paintTile(tile,technique,t,reduced,style) {
  const {w,h}=frame;
  const sheet=strips[tile.strip] ??= new OffscreenCanvas(w*stripSize,h*2).getContext('2d');
  if (!ink) {
    ink=new ImageData(new Uint8ClampedArray(frame.color.buffer),w,h);
    light=new ImageData(w,h);
    lightPixels=new Uint32Array(light.data.buffer);
  }
  frame.color.fill(0);
  frame.light.fill(0);
  const p = brush.reset();
  const sweep = sweeps[technique.spriteRow];
  p.fade = (1-t)**(style ? .58 : .84);
  if (sweep) drawSweep(p,sweep,t,reduced,technique.spriteRow===1,style);
  else drawThrust(p,t,technique.reach,reduced,style);
  sheet.putImageData(ink,tile.x,0);
  tile.lit=!reduced && writeLightLayer(lightPixels,frame.light);
  if (tile.lit) sheet.putImageData(light,tile.x,h);
}

export function drawSwordQiTrail(ctx, technique, age, reduced, swordLook, axis, tip) {
  const end=technique.release+.075;
  if (age < technique.strike || age >= end || typeof OffscreenCanvas==='undefined') return;
  const style=swordTrails[swordLook?.id];
  const sample=Math.round(seg(age,technique.strike,end)*12);
  if (sample===12) return;
  let tile=tiles.find(entry=>entry.technique===technique && entry.style===style &&
    entry.sample===sample && entry.reduced===reduced);
  if (!tile) {
    tile=tiles[nextTile];
    nextTile=(nextTile+1)%tiles.length;
    paintTile(tile,technique,sample/12,reduced,style);
    Object.assign(tile,{technique,style,sample,reduced});
  }
  const {w,h,ox,oy}=frame;
  ctx.save();
  const sweep=sweeps[technique.spriteRow];
  if (sweep && tip) {
    // Key to the drawn hand, then let the wave travel independently.
    // Rotating the entire sprite-space arc around the ankles displaces
    // diagonal attacks below the ground.
    const travel=18*(sample/12)**1.4;
    const mirror=(axis.x || tip[0])<0 ? -1:1;
    ctx.translate(Math.round(tip[0]-mirror*sweep.tip.x+axis.x*travel),
      Math.round(tip[1]-sweep.tip.y+axis.y*travel));
    if (mirror<0) ctx.scale(-1,1);
  }
  ctx.imageSmoothingEnabled=false;
  ctx.globalCompositeOperation='source-over';
  ctx.drawImage(strips[tile.strip].canvas,tile.x,0,w,h,ox,oy,w,h);
  if (tile.lit) {
    ctx.globalCompositeOperation='lighter';
    ctx.drawImage(strips[tile.strip].canvas,tile.x,h,w,h,ox,oy,w,h);
  }
  ctx.restore();
}
