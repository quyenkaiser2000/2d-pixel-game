import {Painter, TAU, WHITE, createCompositor, createFrame, seg} from './pixel-fx/painter.js';
import {GOLD, JADE, sparks, sword} from './pixel-fx/sword-art.js';

const flatProjection = (x,y,z=0) => [x,y-z];
const sparkLife = .18;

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
  if (!reduced && age<.4) {
    const u = seg(age,0,.4);
    p.ellipseRing(x,y+9*scale,(5+15*u)*scale,(1.7+4.6*u)*scale,1.5*scale,JADE[6],.6*(1-u));
    p.glow(x,y,19*scale,JADE[6],(1-u)*.49);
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
  function paint(ctx, x, y, radius, reduced, draw) {
    const {frame,painter,blit} = getBuffer(radius);
    frame.ox=Math.floor(x-frame.w/2);
    frame.oy=Math.floor(y-frame.h/2);
    frame.color.fill(0);
    frame.light.fill(0);
    draw(painter.reset());
    blit(ctx,frame,reduced ? .53 : 1);
  }
  function draw(ctx, project=flatProjection, layer, casts) {
    if (layer!=='front') return;
    const reduced = Boolean(reducedEffects.matches);
    for (const {age,profile,blades} of casts) {
      const fade = seg(age,0,.24)*(1-seg(age,profile.duration-.29,profile.duration));
      if (fade<=0) continue;
      for (const [index,blade] of blades.entries()) {
        const hovering = blade.phase==='hover', launching = blade.phase==='out';
        const {scale} = profile;
        const [x,y] = project(blade.x,blade.y,blade.z);
        const radius = (hovering ? 25 : launching ? 69 : 43)*scale;
        paint(ctx,x,y,radius,reduced,p=>{
          p.fade = fade;
          if (hovering) {
            hoverWake(p,x,y,age+index*.68,scale,reduced);
          } else {
            const points = blade.trail.map(({x,y,z})=>project(x,y,z));
            flyTrail(p,x,y,points,scale,launching ? .99 : .46,launching,reduced);
          }
          p.place(x,y,false,blade.angle);
          sword(p,{k:scale,bladeLength:1.2,glow:reduced ? .32 : launching ? 1 : .52});
        });
        if (blade.impact && blade.impact.age < sparkLife) {
          const {x,y,age} = blade.impact;
          const [sx,sy] = project(x,y,8);
          paint(ctx,sx,sy,21*scale,reduced,p=>drawStrike(p,sx,sy,age,scale,reduced));
        }
      }
    }
  }
  return {draw};
}
