import {Painter, TAU, WHITE, canvasViewport, outsideViewport, createCompositor, createFrame, smooth, clearFrame} from './pixel-fx/painter.js';
import {GOLD, JADE} from './pixel-fx/sword-art.js';
import {directions} from '../characters/directions.js';
import {swordGuardEffect} from '../skills/sword-guard.js';
import {drawSwordSprite} from './sword-sprite.js';

const breakLife = .39;
const auraBands = [
  {height:-25,radius:28,depth:7,count:2,span:1.08,phase:.32},
  {height:-14,radius:32,depth:8,count:3,span:.95,phase:1.28},
  {height:-3,radius:28,depth:5,count:2,span:1.18,phase:2.34}
];

function curve(points, t) {
  const [a,b,c,d] = points;
  const u = 1-t;
  return [
    a[0]*u**3+3*b[0]*u*u*t+3*c[0]*u*t*t+d[0]*t**3,
    a[1]*u**3+3*b[1]*u*u*t+3*c[1]*u*t*t+d[1]*t**3
  ];
}

function sourceRibbon(p, points, age, opacity) {
  const steps = 11;
  let from = points[0];
  for (let index=0;index<steps;index++) {
    const u = (index+.5)/steps;
    const to = curve(points,(index+1)/steps);
    const taper = Math.sin(Math.PI*u);
    const current = .77+.23*Math.cos(age*5.6-u*8);
    const width = .55+taper*2.8;
    p.beam(...from,...to,width,(s,v)=>v<.42 ? JADE[6] : v<.76 ? JADE[5] : JADE[4],
      opacity*taper*current);
    if (taper>.74) p.glowLine(...from,...to,3.2,JADE[5],opacity*.13);
    from = to;
  }
}

function drawCirculatingAura(p, age, bloom, front, reduced) {
  const segments = reduced ? 6 : 9;
  for (const [level,band] of auraBands.entries()) {
    const count = reduced ? 1 : band.count;
    const turn = age*(reduced ? .66+level*.10 : 2.35+level*.22)+band.phase;
    for (let index=0;index<count;index++) {
      const phase = turn+index*TAU/count;
      const radius = band.radius+3*bloom+(index%2)*2;
      const span = band.span+(index%2)*.16;
      const lift = index%2 ? -2.2 : 2.2;
      for (let j=0;j<segments;j++) {
        const u = j/segments, v = (j+1)/segments, middle = (u+v)*.5;
        const from = phase-(1-u)*span, to = phase-(1-v)*span;
        const center = (from+to)*.5;
        if ((Math.sin(center)>=0)!==front) continue;
        const taper = Math.sin(middle*Math.PI);
        const rim = smooth(9,25,Math.abs(Math.cos(center)*radius));
        const x0 = Math.cos(from)*radius, y0 = band.height+Math.sin(from)*band.depth+u*lift;
        const x1 = Math.cos(to)*radius, y1 = band.height+Math.sin(to)*band.depth+v*lift;
        const width = .65+taper*(reduced ? 1.7 : 2.85+.55*rim);
        const strength = (.58+.15*bloom)*taper*(front ? .41+.59*rim : .69+.31*rim);
        const core = rim>.69 ? WHITE : JADE[6];
        p.beam(x0,y0,x1,y1,width,(s,d)=>d<.35 ? core : d<.65 ? JADE[6] : JADE[5],
          (s,d)=>strength*(1-d*.53));
        if (!reduced && taper>.68 && rim>.48) p.glowLine(x0,y0,x1,y1,3.5,JADE[5],strength*.19);
      }
      if (reduced || index!==0) continue;
      const drift = (age*1.3+level*.37)%1;
      const angle = phase+.16+drift*.24;
      if ((Math.sin(angle)>=0)!==front) continue;
      const x = Math.cos(angle)*(radius+3+4*drift);
      const y = band.height+Math.sin(angle)*band.depth-drift*4;
      const shine = Math.sin(drift*Math.PI);
      p.dot(x,y,JADE[6],shine*.72);
      p.light(x,y,JADE[5],shine*.35);
    }
  }
}

function drawGuard(p, project, who, age, front, reduced) {
  const axis = directions[who.direction] ?? directions[2];
  const jump = who.jumpHeight ?? 0;
  const rise = smooth(0,.21,age);
  const bob = reduced ? 0 : Math.sin(age*2.7)*1.25;
  const [x,y] = project(who.x,who.y,jump);
  const [sx,sy] = project(who.x-axis.x*7,who.y-axis.y*7,jump+31+4*rise+bob,who.x,who.y);
  const side = axis.x<0 ? -1 : 1;
  const bloom = 1-smooth(.06,.48,age);
  p.place(x,y);
  drawCirculatingAura(p,age,bloom,front,reduced);
  if (front) return;

  const anchorX = sx-x, anchorY = sy-y;
  if (!reduced) {
    const drift = Math.sin(age*2.5)*1.8;
    sourceRibbon(p,[[anchorX,anchorY],[anchorX-20*side,anchorY+1],[-39*side,-18+drift],[-12*side,-11]],
      age,.45+.13*bloom);
  }
  const angle = -Math.PI/2+.19+.23*axis.x+(reduced ? 0 : .044*Math.sin(age*2.1));
  drawSwordSprite(p,sx,sy,angle,{scale:guardSwordScale,tipCut:21*(1-rise),glow:reduced ? .27 : .43+.15*bloom});
  if (!reduced) {
    const catchLight = .23+.26*Math.max(0,Math.sin(age*3.7));
    p.dot(anchorX-Math.cos(angle)*3,anchorY-Math.sin(angle)*3,GOLD[5],catchLight);
    p.light(anchorX-Math.cos(angle)*3,anchorY-Math.sin(angle)*3,GOLD[6],catchLight*.46);
  }
}

function drawBreak(p, age, reduced) {
  const fade = 1-smooth(.045,breakLife,age);
  const flare = 1-smooth(.012,.16,age);
  const length = 10+29*smooth(0,.26,age);
  const count = reduced ? 3 : 5;
  for (let index=0;index<count;index++) {
    const spread = index-(count-1)/2;
    const reach = length-Math.abs(spread)*3;
    const side = spread*(2.8+age*24);
    const tail = Math.max(2.5,reach-(5+flare*7-Math.abs(spread)));
    const color = spread===0 ? WHITE : index%2===0 ? JADE[6] : JADE[5];
    p.beam(tail,side*.56,reach,side,1.1+flare*1.7,color,fade*(.68+.25*flare));
    p.dot(reach+2,side,GOLD[5],fade*.78);
    if (!reduced) p.light(reach,side,color,fade*.44);
  }
  if (!reduced) p.glow(12,0,8,JADE[6],flare*.50);
}

export const guardSwordScale = .54;

export function createSwordGuardFx(reducedEffects = {}) {
  // Reuse one actor-sized buffer for the aura and its short directional break.
  const frame = createFrame(113,113);
  const painter = new Painter(frame);
  const blit = createCompositor();
  const bursts = [];

  function addBreak(x,y,aim,time,jumpHeight=0) {
    bursts.push({x,y,aim,at:time,jumpHeight});
    if (bursts.length>8) bursts.shift();
  }

  function paint(ctx, x, y, reduced, draw) {
    frame.ox = Math.floor(x-frame.w/2);
    frame.oy = Math.floor(y-frame.h/2);
    clearFrame(frame);
    draw(painter.reset());
    blit(ctx,frame,reduced ? .56 : .86);
  }

  function draw(ctx, project, layer, guards, time) {
    if (layer!=='back' && layer!=='front') return;
    if (!guards.length && !bursts.length) return;
    const front = layer==='front', view=canvasViewport(ctx);
    const reduced = Boolean(reducedEffects.matches);
    for (const who of guards) {
      const left = who.until-time;
      const age = swordGuardEffect.duration-left;
      if (left<=0 || age<=0) continue;
      const [x,y] = project(who.x,who.y,(who.jumpHeight ?? 0)+21);
      if (outsideViewport(view,x,y,frame.w/2+1)) continue;
      paint(ctx,x,y,reduced,p=>{
        p.fade = smooth(0,.14,age)*smooth(0,.33,left);
        drawGuard(p,project,who,age,front,reduced);
      });
    }
    if (!front) return;
    for (let index=bursts.length-1;index>=0;index--) {
      const burst = bursts[index];
      const age = time-burst.at;
      if (age>=breakLife) {
        bursts.splice(index,1);
      } else if (age>=0) {
        const [x,y] = project(burst.x,burst.y,burst.jumpHeight+22);
        if (outsideViewport(view,x,y,frame.w/2+1)) continue;
        paint(ctx,x,y,reduced,p=>{
          p.place(x,y,false,burst.aim);
          drawBreak(p,age,reduced);
        });
      }
    }
  }

  return {draw, addBreak};
}
