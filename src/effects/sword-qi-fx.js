import {Painter, WHITE, createCompositor, createFrame, ease, seg} from './pixel-fx/painter.js';
import {GOLD, JADE} from './pixel-fx/sword-art.js';

// Short ribbons follow the original combo's three directions of motion.
const sweeps = [
  {x:19,y:-27,rx:80,ry:29,start:1.90,end:-.79,width:6.5},
  {x:11,y:-35,rx:85,ry:51,start:1.34,end:-1.22,width:7.5}
];
const frame = createFrame(214,124,-28,-99);
const brush = new Painter(frame);
const blit = createCompositor();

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

function drawSweep(p, sweep, t, reduced, bright) {
  const start = .69*seg(t,.27,1);
  const end = .43+.57*ease.outCubic(seg(t,0,.54));
  const steps = 18;
  const profile = Array.from({length:steps+1}, (_, i) => {
    const u = i/steps;
    return {point:sweepPoint(sweep,start+(end-start)*u), width:sweep.width*Math.sin(Math.PI*u)**.74};
  });

  for (let i=0;i<steps;i++) {
    const {point:a,width:aw} = profile[i], {point:b,width:bw} = profile[i+1];
    const u = i/steps;
    const rimA = offset(a,aw*.36), rimB = offset(b,bw*.36);
    p.poly([rimA,rimB,offset(b,-bw*.64),offset(a,-aw*.64)],JADE[2],.8);
    p.poly([rimA,rimB,offset(b,-bw*.27),offset(a,-aw*.27)],bright ? JADE[5] : JADE[4],.68+.32*u);
    p.line(...rimA,...rimB,u>.45 ? (t<.48 ? WHITE : JADE[6]) : JADE[5],.56+.44*u);
    if (!reduced && i > steps/2) p.glowLine(...rimA,...rimB,3.5,JADE[5],.21);
  }

  if (!reduced && t<.76) {
    const linger = 1-seg(t,.12,.76);
    for (let i=3;i<steps-4;i+=2) {
      const {point,width} = profile[i];
      const after = profile[i+1].point;
      const drift = -width*.7-4-t*7;
      p.line(...offset(point,drift),...offset(after,drift),JADE[5],.44*linger);
    }
  }
}

function drawThrust(p, t, reach, reduced) {
  const tip = reach*(.56+.5*ease.outCubic(seg(t,0,.62)));
  const tail = 20+(tip-20)*.80*seg(t,.23,1);
  const shoulder = tail+(tip-tail)*.67;
  const y = -31;
  p.poly([[tail,y+2],[shoulder,y-4],[tip,y],[shoulder,y+4]],JADE[3]);
  p.poly([[tail+3,y+1],[shoulder,y-2.5],[tip,y],[shoulder,y+2]],GOLD[5]);
  p.line(tail+3,y,tip,y,WHITE,.94);
  if (reduced) return;
  p.glowLine(shoulder-9,y,tip,y,4,GOLD[5],.42);
  p.line(tail+8,y-6,shoulder+9,y-8,JADE[6],.45);
  p.line(shoulder-5,y+6,tip-2,y+3,GOLD[5],.65);
}

export function drawSwordQiTrail(ctx, technique, age, reduced) {
  if (age < technique.strike || age >= technique.release+.075) return;
  const t = seg(age,technique.strike,technique.release+.075);
  frame.color.fill(0);
  frame.light.fill(0);
  const p = brush.reset();
  p.fade = ctx.globalAlpha*(1-t)**.84;
  const sweep = sweeps[technique.spriteRow];
  if (sweep) drawSweep(p,sweep,t,reduced,technique.spriteRow===1);
  else drawThrust(p,t,technique.reach,reduced);
  blit(ctx,frame);
}
