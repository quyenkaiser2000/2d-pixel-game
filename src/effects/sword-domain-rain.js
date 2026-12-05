import {Rng, TAU, WHITE, seg, smooth} from './pixel-fx/painter.js';
import {GOLD, JADE} from './pixel-fx/sword-art.js';
import {swordDomainEffect, swordDomainTiming} from '../skills/sword-domain.js';

const dropsPerPulse = 14;
const impactLife = .135;

export function createSwordDomainRain(cast) {
  const random = new Rng(cast.id*12589+457);
  const drops = [];
  const {radius,pulse} = swordDomainEffect;
  const {pulses,pulseAt} = swordDomainTiming;

  for (let beat=0;beat<pulses;beat++) {
    const rotation = random.range(0,TAU);
    for (let index=0;index<dropsPerPulse;index++) {
      // Stagger the timing and distribute the landings across an annulus around the high blade.
      const sector = (index*5+beat*3)%dropsPerPulse;
      const angle = rotation+(sector+random.range(-.31,.31))*TAU/dropsPerPulse;
      const area = ((index*9+beat*5)%dropsPerPulse+random.next())/dropsPerPulse;
      const distance = radius*Math.sqrt(.20**2+(.955**2-.20**2)*area);
      const impact = pulseAt(beat)+pulse*(index+random.range(.15,.84))/dropsPerPulse;
      const duration = random.range(.162,.216);
      drops.push({
        x:cast.point.x+Math.cos(angle)*distance,
        y:cast.point.y+Math.sin(angle)*distance,
        birth:impact-duration, impact, duration, height:random.range(132,188),
        trail:random.range(44,62), spin:random.range(0,TAU), primary:index%3===0
      });
    }
  }
  return drops.sort((a,b)=>a.birth-b.birth);
}

function drawFall(p, project, drop, progress, reduced) {
  const {x,y,height,trail} = drop;
  const z = height*(1-progress*(.71+.29*progress));
  const tailZ = Math.min(height,z+trail*(.62+.38*progress)*(reduced ? .7 : 1));
  const [hx,hy] = project(x,y,z);
  const [tx,ty] = project(x,y,tailZ);
  const fade = smooth(0,.14,progress);
  const shoulder = hy-6;
  if (!reduced) {
    p.glowLine(tx,ty,hx,hy,4.6,JADE[4],fade*.49);
    p.beam(tx-3,ty+2,hx,hy-4,1.35,JADE[5],(u,v)=>fade*u*.64*(1-v*.35));
    p.beam(tx+3,ty+7,hx,hy-4,1.35,JADE[4],(u,v)=>fade*u*.73*(1-v*.35));
  }
  p.beam(tx,ty,hx,hy, reduced ? 2.2 : 3.1,
    (u,v)=>u>.76 && v<.54 ? JADE[6] : v<.65 ? JADE[5] : JADE[3],
    (u,v)=>fade*u**.67*(1-v*.34));
  p.poly([[hx,shoulder-4],[hx+2.5,shoulder],[hx,hy+2],[hx-2.5,shoulder]],GOLD[5],fade);
  p.line(hx,shoulder-1,hx,hy,WHITE,fade);
  if (!reduced) p.glow(hx,hy,4.2,GOLD[6],fade*.46);
}

function drawImpact(p, x, y, age, spin, reduced) {
  const progress = seg(age,0,impactLife);
  const flash = 1-smooth(.015,.092,age);
  const fade = 1-progress;
  const count = reduced ? 2 : 4;
  if (!reduced) p.glow(x,y,5+4*progress,JADE[5],fade*.84);
  p.dot(x,y,WHITE,flash);
  p.beam(x-2,y,x+2,y,1.5,GOLD[6],flash*.76);
  for (let index=0;index<count;index++) {
    const angle = spin+index*TAU/count;
    const length = 3+progress*(6+2*(index%2));
    const dx = Math.cos(angle)*length, dy = Math.sin(angle)*length*.51;
    p.line(x+dx*.55,y+dy*.55,x+dx,y+dy,index%2 ? JADE[5] : GOLD[6],fade*.88);
    if (!reduced) p.dot(x+dx,y+dy,WHITE,fade*.58);
  }
}

export function drawSwordDomainRain(p, project, t, drops, reduced, front) {
  for (const drop of drops) {
    if (t<drop.birth) break;
    const age = t-drop.impact;
    if (age>=impactLife || (reduced && !drop.primary)) continue;

    if (age<0) {
      const progress = seg(t,drop.birth,drop.impact);
      if (front) drawFall(p,project,drop,progress,reduced);
      else if (!reduced && progress>.58) {
        const [x,y] = project(drop.x,drop.y);
        p.light(x,y,JADE[5],.6*smooth(.58,1,progress));
      }
    } else {
      const [x,y] = project(drop.x,drop.y);
      if (front) drawImpact(p,x,y,age,drop.spin,reduced);
      else if (!reduced && age<.103) {
        const radius = 2.5+6*seg(age,0,.103);
        p.ellipseRing(x,y,radius,radius*.48,1.1,JADE[5],.54*(1-seg(age,0,.103)));
      }
    }
  }
}
