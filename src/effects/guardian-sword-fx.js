import {Painter, TAU, WHITE, canvasViewport, outsideViewport, createCompositor, createFrame, seg, smooth} from './pixel-fx/painter.js';
import {GOLD, JADE, sparks, sword} from './pixel-fx/sword-art.js';

const flatProjection = (x,y,z=0) => [x,y-z];
const sparkLife = .18;
const bladeLength = 1.2;
const birthTime = .34;

function drawAura(p, x, y, age, front, reduced) {
  const count = reduced ? 3 : 5;
  const bloom = 1-smooth(.07,.48,age);
  const turn = age*(reduced ? .48 : 1.27);
  for (let i=0;i<count;i++) {
    const phase = turn+i*TAU/count+Math.sin(age*1.9+i)*.15;
    const length = .57+(i%3)*.12;
    const radius = 27+(i%3)*2.8+4*bloom;
    const height = (i%3)*3.7+2*Math.sin(age*2+i);
    const segments = reduced ? 5 : 8;
    for (let j=0;j<segments;j++) {
      const a = j/segments, b = (j+1)/segments;
      const from = phase+(a-1)*length, to = phase+(b-1)*length;
      if ((Math.sin((from+to)*.5)>=0)!==front) continue;
      const shape = Math.sin((a+b)*Math.PI*.5);
      const x0 = x+Math.cos(from)*radius, y0 = y+Math.sin(from)*9-height-a*2.4;
      const x1 = x+Math.cos(to)*radius, y1 = y+Math.sin(to)*9-height-b*2.4;
      const width = .6+shape*(reduced ? 1.8 : 3.5);
      const opacity = (.19+shape*.26+bloom*.10)*(front ? .85 : 1);
      p.beam(x0,y0,x1,y1,width,(u,v)=>v<.38 ? JADE[6] : v<.68 ? JADE[5] : JADE[4],opacity);
      if (!reduced && shape>.78) p.glowLine(x0,y0,x1,y1,3.6,JADE[5],.085+bloom*.05);
    }
    if (reduced || (Math.sin(phase+.13)>=0)!==front) continue;
    const mx = x+Math.cos(phase+.13)*(radius+3);
    const my = y+Math.sin(phase+.13)*10-height-3.6;
    const flicker = .38+.23*Math.sin(age*5.2+i*2);
    p.dot(mx,my,JADE[6],flicker);
    p.light(mx,my,JADE[5],.18+bloom*.15);
  }
}

function birthSpark(p, age, scale, reduced) {
  const light = smooth(0,.044,age)*(1-smooth(.061,.18,age));
  if (light<=0) return;
  const tip = (19.5*bladeLength-6)*scale;
  p.line(tip-3*scale,0,tip+3*scale,0,WHITE,light*.8);
  p.line(tip,-2*scale,tip,2*scale,JADE[6],light*.55);
  if (!reduced) p.glow(tip,0,6*scale,JADE[5],light*.52);
}

function flyTrail(p, x, y, trail, scale, alpha, launching, reduced) {
  let fromX = x, fromY = y, traveled = 0;
  const length = (launching ? 62 : 34)*scale;
  for (const [nextX,nextY] of trail) {
    const segment = Math.hypot(nextX-fromX,nextY-fromY);
    if (segment<.25) continue;
    const distance = Math.min(length-traveled,segment);
    const portion = distance/segment;
    const toX = fromX+(nextX-fromX)*portion;
    const toY = fromY+(nextY-fromY)*portion;
    const u = traveled/length;
    const opacity = alpha*(1-u)**1.4;
    p.beam(fromX,fromY,toX,toY,scale*(.8+(launching ? 2.35 : 1.45)*(1-u)),
      (t,v)=>launching && u<.27 && v<.30 ? WHITE : v<.52 ? JADE[6] : JADE[5],opacity);
    if (!reduced && u<.72) {
      p.glowLine(fromX,fromY,toX,toY,4.7*scale,JADE[5],opacity*(launching ? .46 : .24));
    }
    traveled+=distance;
    if (traveled>=length) break;
    fromX=toX; fromY=toY;
  }
}

function hoverWake(p, x, y, age, scale, reduced) {
  const count = reduced ? 1 : 2;
  for (let i=0;i<count;i++) {
    const a = age*2.1+i*Math.PI;
    for (let j=0;j<7;j++) {
      const u = j/7;
      const start = a-u*.92, end = a-(u+.13)*.92;
      p.line(x+Math.cos(start)*17*scale,y+4*scale+Math.sin(start)*5.5*scale,
        x+Math.cos(end)*17*scale,y+4*scale+Math.sin(end)*5.5*scale,
        j===0 ? JADE[6] : JADE[4],(.61-.53*u)*(reduced ? .62 : 1));
    }
    if (!reduced) p.light(x+Math.cos(a)*17*scale,y+4*scale+Math.sin(a)*5.5*scale,JADE[5],.4);
  }
}

function drawStrike(p, x, y, age, scale, reduced) {
  const u = seg(age,0,sparkLife);
  const a = 1-u;
  const length = scale*(3+8*u);
  for (let i=0;i<4;i++) {
    const angle = .35+i*TAU/4;
    const vx=Math.cos(angle), vy=Math.sin(angle)*.8;
    p.line(x+vx*length*.27,y+vy*length*.27,x+vx*length,y+vy*length,JADE[6],a);
    p.dot(x+vx*length,y+vy*length,i%2 ? GOLD[6] : WHITE,a);
  }
  p.circle(x,y,2*scale*(1-u),WHITE,a*a);
  if (!reduced) {
    sparks(p,681,5,x,y,age,{speed:[40,105],life:[.08,.16],gravity:66,spread:2.4});
    p.glow(x,y,12*scale,JADE[5],a*a*.47);
  }
}

export function createGuardianSwordFx(reducedEffects={}) {
  // A fixed canvas per draw type keeps the summon cheap even while several swords are active.
  const buffers = new Map();
  function getBuffer(radius) {
    const size = Math.ceil(radius/8)*16+1;
    let buffer = buffers.get(size);
    if (!buffer) {
      const frame = createFrame(size,size);
      buffer = {frame,painter:new Painter(frame),blit:createCompositor()};
      buffers.set(size,buffer);
    }
    return buffer;
  }
  function paint(ctx, view, x, y, radius, reduced, draw) {
    if (outsideViewport(view,x,y,radius+9)) return;
    const {frame,painter,blit} = getBuffer(radius);
    frame.ox=Math.floor(x-frame.w/2);
    frame.oy=Math.floor(y-frame.h/2);
    frame.color.fill(0);
    frame.light.fill(0);
    draw(painter.reset());
    blit(ctx,frame,reduced ? .53 : 1);
  }
  function draw(ctx, project=flatProjection, layer, casts) {
    if (layer!=='front' && layer!=='back') return;
    const front = layer==='front', view=canvasViewport(ctx);
    const reduced = Boolean(reducedEffects.matches);
    for (const {owner,heading,age,profile,blades} of casts) {
      const fade = 1-smooth(profile.duration-.38,profile.duration,age);
      if (age<=0 || fade<=0) continue;
      const jump = owner.jumpHeight ?? 0;
      const [cx,cy] = project(owner.x,owner.y,jump+9);
      paint(ctx,view,cx,cy,44,reduced,p=>{
        p.fade = fade*smooth(0,.095,age);
        drawAura(p,cx,cy,age,front,reduced);
      });
      const neckX = owner.x-Math.cos(heading)*7, neckY = owner.y-Math.sin(heading)*7;
      const neckZ = 33+jump;
      const {scale} = profile;
      for (const [index,blade] of blades.entries()) {
        const hovering = blade.phase==='hover', launching = blade.phase==='out';
        const entry = age-Math.min(index*.047,.16);
        const emerging = hovering && entry<birthTime;
        if (entry>0 && front!==emerging) {
          const glide = emerging ? smooth(.036,birthTime,entry) : 1;
          const [x,y] = emerging ? project(neckX+(blade.x-neckX)*glide,
            neckY+(blade.y-neckY)*glide,neckZ+(blade.z-neckZ)*glide) : project(blade.x,blade.y,blade.z);
          const radius = (hovering ? 25 : launching ? 69 : 43)*scale;
          paint(ctx,view,x,y,radius,reduced,p=>{
            const visibility = fade*smooth(0,.084,entry);
            p.fade = visibility;
            if (hovering && !emerging) {
              p.fade *= smooth(birthTime,birthTime+.22,entry);
              hoverWake(p,x,y,age+index*.68,scale,reduced);
              p.fade = visibility;
            } else if (!hovering) {
              const points = blade.trail.map(({x,y,z})=>project(x,y,z));
              flyTrail(p,x,y,points,scale,launching ? .99 : .46,launching,reduced);
            }
            p.place(x,y,false,blade.angle);
            sword(p,{k:scale,bladeLength,glow:reduced ? .32 : launching ? 1 : .52});
            if (emerging) birthSpark(p,entry,scale,reduced);
          });
        }
        if (front && blade.impact && blade.impact.age < sparkLife) {
          const {x,y,age} = blade.impact;
          const [sx,sy] = project(x,y,8);
          paint(ctx,view,sx,sy,21*scale,reduced,p=>drawStrike(p,sx,sy,age,scale,reduced));
        }
      }
    }
  }
  return {draw};
}
