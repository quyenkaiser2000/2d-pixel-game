import {Painter, WHITE, createFrame, ease, mix, ramp, seg, writeLightLayer} from './pixel-fx/painter.js';
import {JADE} from './pixel-fx/sword-art.js';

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

// Trắng gắt ở mép cắt, ngả dần sang màu kiếm.
function edgeColor(d, body, shine, edge) {
  return d<.14 ? mix(WHITE,edge,d/.14) : d<.42 ? mix(edge,shine,(d-.14)/.28) : mix(shine,body,(d-.42)/.58);
}

function drawSweep(p, sweep, t, reduced, bright, style) {
  const start = .81*seg(t,.04,1), end = sweep.contact+(1-sweep.contact)*ease.outCubic(seg(t,0,.62));
  const [,body,shine,edge] = style?.colors ?? [JADE[2],JADE[4],JADE[5],JADE[6]];
  const small = Math.min(sweep.rx,sweep.ry), rim = 1+(7+5*t)/small, full = (bright ? 27 : 24)*(style ? 1.06 : 1)*(1-.25*t);
  const reachX = Math.ceil(sweep.rx*rim)+1, reachY = Math.ceil(sweep.ry*rim)+1;
  // Vầng trăng khuyết vẽ bằng độ trong suốt thật: dày ở hai phần ba đầu, đuôi thuôn, có sợi khí chạy theo cung.
  for (let y=sweep.y-reachY;y<=sweep.y+reachY;y++) for (let x=sweep.x-reachX;x<=sweep.x+reachX;x++) {
    const ex = (x+.5-sweep.x)/sweep.rx, ey = (y+.5-sweep.y)/sweep.ry, rho = Math.hypot(ex,ey);
    const v = ((sweep.start-Math.atan2(ey,ex))/(sweep.start-sweep.end)-start)/Math.max(.02,end-start);
    if (v<=0 || v>=1) continue;
    const depth = (rim-rho)*small, width = 2.4+full*Math.sin(Math.PI*v**1.35)**.85;
    if (depth<-.6 || depth>width) continue;
    const d = Math.max(0,depth)/width, strand = .74+.26*Math.sin(depth*2.1+v*4);
    const alpha = Math.min(1,v**.55*(1-d)**1.15*(d<.14 ? 1.25 : strand*1.15))*Math.min(1,(1-v)*9)*Math.min(1,depth+.9);
    p.blendPx(x,y,edgeColor(d,body,shine,edge),alpha);
    if (!reduced && d<.30) p.add(x,y,shine,alpha*.42);
  }
  if (!reduced && t<.5) {
    const head = sweepPoint(sweep,end), [hx,hy] = offset(head,4), size = 8*(1-2*t);
    p.line(hx,hy-size,hx,hy+size,WHITE);
    p.line(hx-size*.7,hy,hx+size*.7,hy,WHITE);
    p.glow(hx,hy,size+5,shine,.8);
  }
  if (style) {
    const steps = 18;
    for (const [index,i] of (reduced ? [6,12] : [3,7,11,15]).entries()) {
      const at = step => sweepPoint(sweep,start+(end-start)*step/steps);
      trailMark(p,style,at(i),at(i+1),6,t,index,reduced);
    }
  }
}

function drawThrust(p, t, reach, reduced, style) {
  const tip = Math.min(184,reach*(.60+.54*ease.outCubic(seg(t,0,.62)))), tail = 14+(tip-14)*.72*seg(t,.20,1), y0 = -31;
  const [,body,shine,edge] = style?.colors ?? [JADE[3],JADE[4],JADE[5],JADE[6]], span = style?.width ?? 1.25;
  // Mũi khí nhọn hoắt, bụng phình ở phần ba đầu, hai sợi gió xoắn bám theo thân.
  for (let x=Math.floor(tail);x<=tip;x++) {
    const v = (x+.5-tail)/(tip-tail);
    if (v<=0 || v>=1) continue;
    const half = 1+9.5*span*Math.sin(Math.PI*v**1.9)**.9*(1-.35*t);
    for (let y=Math.floor(y0-half-1);y<=y0+half+1;y++) {
      const d = Math.abs(y+.5-y0)/half;
      if (d>=1) continue;
      const alpha = Math.min(1,v**.7*(1-d)**.9*1.35);
      p.blendPx(x,y,edgeColor(d*.9,body,shine,edge),alpha);
      if (!reduced && d<.5) p.add(x,y,shine,alpha*.45);
    }
    if (reduced) continue;
    for (const side of [-1,1]) {
      const curl = side*(9+3*span)*Math.sin(v*7.2-t*5)*(1-v)**.35;
      p.blendPx(x,Math.round(y0+curl),shine,.75*Math.sin(Math.PI*v));
      p.blendPx(x,Math.round(y0+curl)+side,body,.45*Math.sin(Math.PI*v));
    }
  }
  if (!reduced) p.glow(tip-3,y0,13,shine,.9*(1-t));
  if (style) {
    const marks = reduced ? [.46,.72] : [.22,.42,.62,.82];
    for (const [index,fraction] of marks.entries()) {
      const x = tail+(tip-tail)*fraction;
      trailMark(p,style,{x,y:y0,nx:0,ny:-1},{x:x+1,y:y0},2*span,t,index,reduced);
    }
  }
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
  p.fade = (1-t)**.6;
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
