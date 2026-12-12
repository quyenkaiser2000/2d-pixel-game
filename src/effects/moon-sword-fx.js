import {Painter, Rng, TAU, WHITE, canvasViewport, outsideViewport, createCompositor, createFrame, ease, seg} from './pixel-fx/painter.js';
import {GOLD, JADE, WARN, dust, shards, sparks, spikesFor, star, sword} from './pixel-fx/sword-art.js';
import {moonSwordBladeAxes, moonSwordRecallStage, moonSwordSweepStages, moonSwordVolley} from '../skills/moon-sword.js';

const [firstSweep] = moonSwordSweepStages;
const lastSweep = moonSwordSweepStages.at(-1);
const recall = moonSwordRecallStage;
const blades = moonSwordBladeAxes.length;
const orbit = (firstSweep.inner + firstSweep.outer) / 2;
const release = .30;
const endOfSweep = lastSweep.at + .11;
const identity = (x,y,z=0) => [x,y-z];
const smooth = u => u*u*(3-2*u);
const spin = t => 1.45*t + 2.8*t*t;

function groundPoint(cast, project, radius, angle, z=0) {
  return project(cast.x+Math.cos(angle)*radius, cast.y+Math.sin(angle)*radius, z);
}

// Mỗi thanh đi từ kiếm luân đứng sang mặt phẳng quét, rồi chuyển hướng về tâm.
function bladePoint(cast, project, index, t) {
  const form = ease.outCubic(seg(t, index*.022, .27));
  const open = smooth(seg(t, release, firstSweep.at-.03));
  const inward = ease.inCubic(seg(t, endOfSweep, recall.at));
  const turning = seg(t, endOfSweep, recall.at);
  const radius = orbit * (1-inward);
  const angle = index*TAU/blades + spin(t) - .65*turning*turning;
  const coilRadius = 17+18*form;
  const lx = Math.cos(angle)*coilRadius, lz = 45+Math.sin(angle)*coilRadius;
  const x = cast.x+lx*(1-open)+Math.cos(angle)*radius*open;
  const y = cast.y-5*(1-open)+Math.sin(angle)*radius*open;
  const z = lz*(1-open)+(9+7*Math.sin(turning*Math.PI))*open;
  return project(x,y,z);
}

function drawWarning(p, cast, project) {
  const t = cast.age;
  if (t >= recall.at) return;
  const next = moonSwordSweepStages.find(stage => stage.at > t);
  const build = seg(t,(next?.at ?? recall.at)-.18,next?.at ?? recall.at);
  const fade = seg(t,0,.1);
  const boundaries = next ? [next.inner,next.outer] : [recall.outer];
  for (const radius of boundaries) {
    const marks = radius > recall.outer ? 72 : 36;
    for (let i=0;i<marks;i++) {
      const a = i*TAU/marks;
      const from = groundPoint(cast,project,radius,a);
      const to = groundPoint(cast,project,radius,a+TAU/marks*.81);
      p.line(...from,...to,build>.82 ? WARN[3] : WARN[2],fade*(.5+.35*build));
      if (i%4 === 0) {
        const tick = groundPoint(cast,project,radius+(next && radius===next.inner ? 4 : -4),a);
        p.line(...from,...tick,WARN[3],fade*(.3+.6*build));
      }
    }
  }
}

function drawSeal(p, cast, project) {
  const t = cast.age;
  if (t >= firstSweep.at) return;
  const strength = seg(t,0,.21)*(1-seg(t,release,firstSweep.at));
  const r = 32*ease.outCubic(seg(t,0,.27));
  const [x,y] = project(cast.x,cast.y-5,45);
  p.glow(x,y,42,JADE[4],.3*strength);
  p.glow(x,y,18,GOLD[5],.5*strength);
  p.arc(x,y,r,2,0,TAU,(u,v)=>v>.6 ? GOLD[5] : GOLD[3],strength);
  p.arc(x,y,r*.76,1.5,0,TAU,JADE[5],strength);
  p.circle(x,y,2,GOLD[6],strength);
  for (let i=0;i<24;i++) {
    const a = i*TAU/24-t*1.6, c = Math.cos(a), s = Math.sin(a);
    const outer = i%4===0 ? .94 : .86;
    p.line(x+c*r*.76,y+s*r*.76,x+c*r*outer,y+s*r*outer,i%4===0 ? GOLD[6] : JADE[4],strength);
    if (i%4===0) {
      p.line(x+c*4,y+s*4,x+c*r*.59,y+s*r*.59,JADE[6],u=>.8*strength*(1-u));
      p.dot(x+c*r*1.16,y+s*r*1.16,GOLD[6],strength);
    }
  }
}

function drawBlade(p, cast, project, index, reduced) {
  const t = cast.age, start = index*.022;
  const opacity = seg(t,start,start+.11);
  if (opacity <= 0 || t >= recall.at) return;
  const point = at => bladePoint(cast,project,index,at);
  const [x,y] = point(t);
  const [bx,by] = point(Math.max(start,t-.018));
  const [nx,ny] = point(t+.018);
  const [cx,cy] = project(cast.x,cast.y-5,45);
  const outward = Math.atan2(y-cy,x-cx), heading = Math.atan2(ny-by,nx-bx);
  const turn = Math.atan2(Math.sin(heading-outward),Math.cos(heading-outward));
  const angle = outward+turn*smooth(seg(t,release-.07,release+.085));

  // Cắt dải sáng theo quỹ đạo, đầu trắng dày và đuôi ngọc mảnh dần.
  const winding = t < release;
  const length = winding ? .095 : .17;
  const count = reduced ? 4 : 8;
  let from = [x,y];
  for (let i=1;i<=count;i++) {
    const at = t-i*length/count;
    if (at < start) break;
    const to = point(at);
    const u = (i-1)/count, fade = opacity*(1-u)**1.3*(winding ? .52 : 1);
    p.beam(...from,...to,1+(winding ? 2 : 4)*(1-u),(s,v)=>v<.36 && u<.25 ? WHITE : v<.64 ? JADE[5] : JADE[4],fade);
    if (!reduced && i<=3) p.glowLine(...from,...to,5,JADE[5],.20*fade);
    from = to;
  }
  if (!reduced && t > release+.09) {
    const [gx,gy] = point(t-.075);
    p.place(gx,gy,false,Math.atan2(y-gy,x-gx));
    sword(p,{a:opacity*.22,ghost:true,glow:0,k:.88});
  }
  p.place(x,y,false,angle);
  sword(p,{a:opacity,glow:reduced ? .28 : .85,k:1.08});
  p.place(0,0);
}

function drawSweep(p, cast, project, reduced) {
  const sweep = moonSwordSweepStages.findLast(stage => stage.at <= cast.age);
  if (!sweep) return;
  const age = cast.age-sweep.at;
  if (age >= .225) return;
  const [x,y] = project(cast.x,cast.y,9);
  const u = seg(age,0,.225), fade = (1-u)**1.45;
  const rotation = spin(cast.age)-.64;
  const outer = orbit+10+9*ease.outCubic(u), inner = outer-17;
  const section = TAU/blades;

  // Tô sáu cung trong một lượt để không quét lại bộ đệm lớn cho mỗi cung.
  p.shade(x-outer,y-outer,x+outer,y+outer,(px,py,ink)=>{
    const dx = px-x, dy = py-y;
    const distance2 = dx*dx+dy*dy;
    if (distance2 > outer*outer || distance2 < inner*inner) return;
    const angle = Math.atan2(dy,dx)-rotation;
    const blade = Math.floor((angle+.17)/section);
    const arc = angle-blade*section;
    const radius = outer-(blade%2===0 ? 0 : 3);
    const edge = radius-Math.sqrt(distance2);
    if (!reduced && arc >= -.17 && arc <= .45 && edge >= 4
        && edge <= 4+3*Math.sin(Math.PI*(arc+.17)/.62)) {
      ink.c = JADE[5];
      ink.a = fade*.62;
      return;
    }
    if (arc < 0 || arc > .76 || edge < 0) return;
    const fraction = arc/.76;
    const width = 13*Math.sin(Math.PI*fraction)**.8+.6;
    if (edge > width) return;
    const v = 1-edge/width;
    ink.c = v>.89 ? WHITE : v>.63 ? JADE[6] : v>.32 ? JADE[5] : JADE[3];
    ink.a = fade*(.45+.55*fraction);
  });
  for (let i=0;i<blades;i++) {
    const a = i*section+rotation;
    const [sx,sy] = groundPoint(cast,project,orbit,a+.72,5);
    sparks(p,37+i*11,reduced ? 2 : 5,sx,sy,age,{speed:[55,150],life:[.13,.27],aim:a+Math.PI/2,spread:.55});
    if (!reduced) p.glow(sx,sy,14,JADE[6],.46*fade);
  }
}

function drawRecallGround(p, cast, project) {
  const age = cast.age-recall.at;
  if (age < 0) return;
  const u = seg(age,0,.42), fade = (1-u)**1.2;
  const r = recall.outer*ease.outCubic(seg(age,0,.16));
  for (let i=0;i<36;i++) {
    const a = i*TAU/36;
    const from = groundPoint(cast,project,r,a);
    const to = groundPoint(cast,project,r,a+TAU/36*(1-.65*u));
    p.line(...from,...to,i%3===0 ? GOLD[6] : GOLD[4],fade);
    if (i%3===0) p.line(...from,...groundPoint(cast,project,r*.64,a),JADE[5],fade*.8);
  }
  const [x,y] = project(cast.x,cast.y);
  p.glow(x,y,r+9,GOLD[5],.43*fade);
}

function drawRecall(p, cast, project, reduced) {
  const age = cast.age-recall.at;
  if (age < 0) return;
  const [x,y] = project(cast.x,cast.y,9);
  const [, groundY] = project(cast.x,cast.y);
  const u = seg(age,0,.42), fade = (1-u)**1.3;
  const pop = Math.exp(-age/.055);
  p.glow(x,y,59,GOLD[5],.84*pop+.09*fade);
  p.glow(x,y,14,WHITE,.95*pop);
  const columns = new Rng(159);
  for (let i=0;i<(reduced ? 5 : 10);i++) {
    const a = columns.range(0,TAU), r = columns.range(5,recall.outer*.9);
    const delay = columns.range(0,.058), height = columns.range(16,53);
    const local = age-delay;
    if (local < 0 || local > .29) continue;
    const [bx,by] = groundPoint(cast,project,r,a);
    const top = by-height*ease.outCubic(seg(local,0,.075));
    const strength = 1-seg(local,.042,.29);
    p.line(bx,by,bx,top,k=>k>.7 ? GOLD[4] : k>.33 ? GOLD[5] : WHITE,k=>strength*(1-k*.7));
    if (!reduced) p.glowLine(bx,by,bx,top,3,GOLD[5],strength*.24);
  }
  if (age < .113) {
    const spikes = spikesFor(new Rng(194),12,14,34);
    const cols = age<.035 ? [GOLD[6],WHITE,WHITE,WHITE] : [GOLD[3],GOLD[4],GOLD[6],WHITE];
    star(p,x,y,spikes,age<.035 ? 1 : 1.2-seg(age,.035,.113)*.55,cols);
  }
  const flare = 38*Math.exp(-age/.12);
  p.beam(x-flare*1.45,y,x+flare*1.45,y,2,(s,v)=>s>.25 && s<.75 ? WHITE : GOLD[5],fade);
  p.beam(x,y-flare*1.35,x,y+flare,2,(s,v)=>s>.24 && s<.78 ? WHITE : GOLD[4],fade);
  const radius = 8+37*ease.outCubic(u);
  for (let i=0;i<blades;i++) {
    const a = i*TAU/blades+.18+u*.23;
    p.arc(x,y,radius,Math.max(1,3.7*fade),a,a+.98-u*.49,u<.18 ? WHITE : GOLD[5],fade);
  }
  sparks(p,501,reduced ? 10 : 26,x,y,age,{speed:[115,295],life:[.18,.42],colors:GOLD});
  shards(p,505,reduced ? 4 : 12,x,y,groundY,age,JADE,.66);
  if (!reduced) dust(p,507,8,x,groundY,age,recall.outer,.4);
}

function volleyPoint(cast, project, axis, distance, z=0, side=0) {
  return project(cast.x+axis.x*distance-axis.y*side,cast.y+axis.y*distance+axis.x*side,z);
}

function volleyDistance(age) {
  return moonSwordVolley.reach*seg(age,0,moonSwordVolley.duration);
}

// Sáu dấu dưới đất chỉ lối phóng khi kiếm đang thu về tâm.
function drawVolleyWarning(p, cast, project) {
  const {at, duration, inner, reach, lane} = moonSwordVolley;
  const age = cast.age-at;
  if (age < -.24 || age >= duration) return;
  const strength = .65*seg(age,-.24,0);
  const start = Math.max(inner,volleyDistance(age));
  for (const axis of moonSwordBladeAxes) {
    for (let distance=inner;distance<reach;distance+=16) {
      if (distance+8 < start) continue;
      for (const side of [-lane,lane]) {
        const from = volleyPoint(cast,project,axis,Math.max(start,distance),0,side);
        const to = volleyPoint(cast,project,axis,Math.min(distance+8,reach),0,side);
        p.line(...from,...to,WARN[2],strength);
      }
    }
    const tip = volleyPoint(cast,project,axis,reach);
    for (const side of [-lane,lane]) {
      p.line(...volleyPoint(cast,project,axis,reach-9,0,side),...tip,WARN[3],strength);
    }
  }
}

function drawVolley(p, cast, project, reduced) {
  const {at, duration, reach} = moonSwordVolley;
  const age = cast.age-at;
  const tailLife = .14;
  if (age < 0 || age >= duration+tailLife) return;
  const fade = 1-seg(age,duration,duration+tailLife);
  for (const [i,axis] of moonSwordBladeAxes.entries()) {
    const point = t => volleyPoint(cast,project,axis,volleyDistance(t),9-4*seg(t,0,duration));
    const head = point(age);
    let from = head;
    const segments = reduced ? 4 : 7;
    for (let j=1;j<=segments;j++) {
      const t = age-tailLife*j/segments;
      const to = point(t);
      if (from[0] !== to[0] || from[1] !== to[1]) {
        const u = (j-1)/segments;
        const strength = fade*(1-u)**1.45;
        p.beam(...from,...to,2+5*(1-u),(s,v)=>v<.27 && u<.6 ? WHITE : v<.65 ? JADE[6] : JADE[4],strength);
        if (!reduced) p.glowLine(...from,...to,6,JADE[5],.23*strength);
      }
      if (t <= 0) break;
      from = to;
    }

    if (age < duration+.055) {
      const behind = point(Math.min(age,duration)-.055);
      const end = volleyPoint(cast,project,axis,reach,5);
      const start = volleyPoint(cast,project,axis,reach-20,5);
      const angle = Math.atan2(end[1]-start[1],end[0]-start[0]);
      const k = 1.18;
      const opacity = seg(age,0,.045)*(1-seg(age,duration,duration+.055));
      if (!reduced && age >= .065) {
        p.place(behind[0]-Math.cos(angle)*9,behind[1]-Math.sin(angle)*9,false,angle);
        sword(p,{a:.23*opacity,ghost:true,glow:0,k:.92});
      }
      p.place(head[0]-Math.cos(angle)*13.5*k,head[1]-Math.sin(angle)*13.5*k,false,angle);
      sword(p,{a:opacity,glow:(reduced ? .38 : .95)*opacity,k});
      p.place(0,0);
    }
    if (age >= duration-.015) {
      const [x,y] = point(duration);
      const ageAtEnd = age-duration+.015;
      sparks(p,731+i*23,reduced ? 2 : 5,x,y,ageAtEnd,{speed:[40,112],life:[.07,.15],aim:Math.atan2(axis.y,axis.x),spread:.65});
      p.glow(x,y,15,JADE[6],.4*(1-seg(ageAtEnd,0,.13)));
    }
  }
}

// Cùng hai lớp màu và ánh sáng với Ngự Kiếm Phi Hồng, trong bộ đệm nhỏ quanh mỗi trận.
export function createMoonSwordFx(reducedEffects = {}) {
  const pad = moonSwordVolley.reach+32, heightAbove = pad+20;
  const frame = createFrame(pad*2+1,pad+heightAbove+1);
  const painter = new Painter(frame);
  const blit = createCompositor();

  function draw(ctx, project=identity, layer, casts) {
    if (!casts.length) return;
    const reduced = Boolean(reducedEffects.matches), view=canvasViewport(ctx);
    for (const cast of casts) {
      const [x,y] = project(cast.x,cast.y);
      if (outsideViewport(view,x,y,pad,heightAbove)) continue;
      frame.ox = Math.floor(x)-pad;
      frame.oy = Math.floor(y)-heightAbove;
      frame.color.fill(0);
      frame.light.fill(0);
      const p = painter.reset();
      if (layer === 'back') {
        drawWarning(p,cast,project);
        drawSeal(p,cast,project);
        drawVolleyWarning(p,cast,project);
        drawRecallGround(p,cast,project);
      } else {
        drawSweep(p,cast,project,reduced);
        for (let i=0;i<blades;i++) drawBlade(p,cast,project,i,reduced);
        drawRecall(p,cast,project,reduced);
        drawVolley(p,cast,project,reduced);
      }
      blit(ctx,frame,reduced ? .6 : 1);
    }
  }
  return {draw};
}
