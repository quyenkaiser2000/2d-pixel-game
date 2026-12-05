import {Painter, TAU, WHITE, createCompositor, createFrame, ease, hex, mix, seg, smooth} from './pixel-fx/painter.js';
import {sparkle} from './pixel-fx/sim.js';
import {GOLD, JADE, WARN} from './pixel-fx/sword-art.js';
import {drawSwordDomainBlade} from './sword-domain-blade.js';
import {createSwordDomainRain, drawSwordDomainRain} from './sword-domain-rain.js';
import {swordDomainEffect, swordDomainFlight, swordDomainTiming} from '../skills/sword-domain.js';

const stunShade = hex('#2a0510');
const phaseBands = [
  {radius:.51,count:3,span:1.17,speed:1.16,height:3},
  {radius:.88,count:4,span:1.04,speed:-.93,height:7}
];

function polar(project, point, radius, angle, z=0) {
  return project(point.x+Math.cos(angle)*radius,point.y+Math.sin(angle)*radius,z);
}

function lineVisible(p, a, b, pad) {
  return Math.max(a[0],b[0])+pad>=p.ox && Math.min(a[0],b[0])-pad<p.ox+p.w &&
    Math.max(a[1],b[1])+pad>=p.oy && Math.min(a[1],b[1])-pad<p.oy+p.h;
}

// Both the warning and the live boundary follow the hit check's world circle.
function contour(p, project, point, radius, width, colors, opacity, reduced, glow=0) {
  if (opacity<=0 || radius<1) return;
  const steps = reduced ? 84 : 128;
  const [rim,mid,core] = colors;
  let a = polar(project,point,radius,0);
  for (let index=1;index<=steps;index++) {
    const b = polar(project,point,radius,index*TAU/steps);
    if (lineVisible(p,a,b,width)) p.beam(...a,...b,width,(u,v)=>v<.34 ? core : v<.60 ? mid : rim,opacity);
    if (glow>0 && lineVisible(p,a,b,5.5)) p.glowLine(...a,...b,5.5,mid,glow);
    a = b;
  }
}

function drawBoundary(p, project, point, t, reduced) {
  const {release,firstPulse,explosion} = swordDomainTiming;
  const {radius,pulse} = swordDomainEffect;
  const formed = smooth(release,firstPulse,t);
  const fade = 1-smooth(explosion+.06,explosion+.39,t);
  if (fade<=0) return;
  const beat = t>=firstPulse && t<explosion ? 1-smooth(0,.17,(t-firstPulse)%pulse) : 0;
  const final = t<explosion ? 0 : 1-smooth(explosion,explosion+.22,t);
  const settled = smooth(firstPulse+.04,firstPulse+.36,t)*(1-smooth(explosion-.18,explosion,t));
  const core = mix(beat>.45 || final>.3 ? WHITE : JADE[6],JADE[5],settled*.54);
  const colors = [mix(WARN[1],JADE[2],formed),mix(WARN[3],JADE[5],formed),
    mix(WARN[4],core,formed)];
  contour(p,project,point,radius,2.6+.7*formed-.36*settled,colors,(.91-.06*settled)*fade,reduced,
    reduced ? 0 : formed*fade*((.10+.14*beat)*(1-.37*settled)+.28*final));

  const ticks = reduced ? 12 : 24;
  for (let index=0;index<ticks;index++) {
    const angle = index*TAU/ticks;
    const long = index%(ticks/4)===0;
    const [ax,ay] = polar(project,point,radius-1,angle);
    const [bx,by] = polar(project,point,radius-(long ? 9 : 5),angle);
    p.line(ax,ay,bx,by,formed<.5 ? WARN[3] : long ? GOLD[5] : JADE[5],
      fade*(long ? .87 : .52));
    if (long && formed>.5) {
      const [gx,gy] = polar(project,point,radius-13,angle);
      p.dot(gx,gy,GOLD[5],fade*(.55+.25*beat));
    }
  }
}

function etchedLine(p, a, b, color, opacity) {
  if (!lineVisible(p,a,b,2)) return;
  p.line(a[0],a[1]+1,b[0],b[1]+1,JADE[1],opacity*.74);
  p.line(...a,...b,color,opacity);
}

function drawSeal(p, project, point, radius, index, opacity) {
  const angle = index*TAU/8;
  const dx = Math.cos(angle), dy = Math.sin(angle);
  const place = (along,side) => project(point.x+(radius+along)*dx-side*dy,point.y+(radius+along)*dy+side*dx);
  const line = (a,b,color,alpha) => etchedLine(p,place(...a),place(...b),color,alpha*opacity);

  // The outward-facing sword and its open lozenge border share the same axis.
  line([33,0],[19,5],JADE[5],.91);
  line([19,5],[9,3],JADE[4],.75);
  line([33,0],[19,-5],JADE[5],.91);
  line([19,-5],[9,-3],JADE[4],.75);
  line([9,-8],[9,8],GOLD[5],.86);
  line([7,0],[28,0],JADE[6],.83);
  line([30,-12],[9,-24],JADE[4],.63);
  line([30,12],[9,24],JADE[4],.63);
  line([7,-24],[-20,-12],JADE[4],.63);
  line([7,24],[-20,12],JADE[4],.63);

  for (let row=0;row<3;row++) {
    const at = -4-row*5;
    if ((index & (1<<row))===0) {
      line([at,-12],[at,12],GOLD[5],.82);
    } else {
      line([at,-12],[at,-3],GOLD[5],.82);
      line([at,3],[at,12],GOLD[5],.82);
    }
  }
  p.dot(...place(-24,0),JADE[6],opacity*.91);
}

function drawCenterSeal(p, project, point, radius, opacity, reduced) {
  const steps = 8;
  for (let i=0;i<steps;i++) {
    const angle = i*TAU/steps;
    const a = polar(project,point,radius,angle);
    const b = polar(project,point,radius,angle+TAU/4);
    const c = polar(project,point,radius*.59,angle);
    const d = polar(project,point,radius*.59,angle+TAU/steps);
    etchedLine(p,a,b,i%2===0 ? JADE[5] : GOLD[4],opacity*.80);
    etchedLine(p,c,d,JADE[5],opacity*.73);
    p.dot(...a,GOLD[5],opacity*.96);
  }
  contour(p,project,point,radius*.20,1.3,[JADE[3],JADE[4],GOLD[5]],opacity*.70,reduced);
}

function drawEtching(p, project, point, t, reduced) {
  const {release,firstPulse,explosion} = swordDomainTiming;
  if (t<release || t>=explosion+.37) return;
  const radius = swordDomainEffect.radius;
  const sweep = .10+.90*ease.outCubic(seg(t,release,firstPulse));
  const fade = 1-smooth(explosion,explosion+.37,t);
  const reveal = outer => smooth(outer-.15,outer,sweep)*fade;
  const knot = reveal(.25), inner = reveal(.44), seals = reveal(.89), rim = reveal(.98);
  if (knot>0) drawCenterSeal(p,project,point,radius*.22,knot,reduced);
  if (inner>0) contour(p,project,point,radius*.42,1.4,[JADE[2],JADE[4],JADE[5]],inner*.59,reduced);
  if (seals>0) {
    for (let index=0;index<8;index++) {
      const angle = index*TAU/8;
      const a = polar(project,point,radius*.73,angle);
      const b = polar(project,point,radius*.73,angle+TAU/8);
      etchedLine(p,a,b,JADE[4],seals*.51);
      for (const [lo,hi] of [[.27,.36],[.47,.54],[.59,.65]]) {
        etchedLine(p,polar(project,point,radius*lo,angle),polar(project,point,radius*hi,angle),JADE[4],seals*.52);
      }
      drawSeal(p,project,point,radius*.71,index,seals*(reduced ? .74 : 1));
    }
  }
  if (rim>0) {
    contour(p,project,point,radius*.95,1.65,[JADE[2],JADE[4],GOLD[5]],rim*.76,reduced);
    contour(p,project,point,radius*.91,1.18,[JADE[2],JADE[3],JADE[5]],rim*.63,reduced);
  }
}

function drawWave(p, project, point, t, reduced) {
  const {release,firstPulse,explosion} = swordDomainTiming;
  const radius = swordDomainEffect.radius;
  const final = t>=explosion;
  const start = final ? explosion : release;
  const end = final ? explosion+.36 : firstPulse+.10;
  if (t<start || t>=end) return;
  const open = seg(t,start,final ? end : firstPulse);
  const life = seg(t,start,end);
  const opacity = smooth(0,.10,life)*(1-smooth(.39,1,life));
  const head = radius*(.10+.90*ease.outCubic(open));
  if (!reduced) contour(p,project,point,head-9,2.5,[JADE[2],JADE[4],JADE[5]],opacity*.65,false);
  contour(p,project,point,head,reduced ? 3 : 4.5,[JADE[3],JADE[5],WHITE],opacity,reduced,
    reduced ? 0 : opacity*.54);
}

function drawCurrents(p, project, point, t, reduced) {
  const {release,firstPulse,explosion} = swordDomainTiming;
  const radius = swordDomainEffect.radius;
  if (t<release || t>=explosion+.29) return;
  const age = t-release;
  const open = ease.outCubic(seg(t,release,firstPulse));
  const gather = smooth(explosion-.49,explosion,t);
  const fade = smooth(release,release+.17,t)*(1-smooth(explosion,explosion+.29,t));
  const steps = reduced ? 8 : 13;
  for (const [bandIndex,band] of phaseBands.entries()) {
    const count = reduced ? 2 : band.count;
    for (let index=0;index<count;index++) {
      const turn = age*band.speed+index*TAU/count+.38*bandIndex;
      const span = band.span+.12*(index%2)-(reduced ? .15 : 0);
      const orbit = radius*band.radius*(.25+.75*open)*(1-.19*gather);
      const position = u => {
        const r = orbit+Math.sin(u*Math.PI)*(4+2*(index%2))*open;
        return polar(project,point,r,turn-Math.sign(band.speed)*(1-u)*span,
          band.height+u*(bandIndex%2 ? 7 : 3));
      };
      let a = position(0);
      for (let j=1;j<=steps;j++) {
        const u = j/steps;
        const b = position(u);
        const swell = Math.sin(Math.PI*(u-.5/steps))**.76;
        const shimmer = .84+.16*Math.sin(age*4.8-u*5.1+index);
        const lead = smooth(.38,.81,u);
        const alpha = fade*swell*shimmer*((reduced ? .59 : .72)+gather*.15+lead*.14);
        const core = mix(JADE[6],WHITE,lead*(reduced ? .33 : .85));
        p.beam(...a,...b,.75+swell*(reduced ? 2.12 : 4.04),
          (s,v)=>v<.32+.10*lead ? core : v<.65 ? JADE[6] : JADE[4],
          (s,v)=>alpha*(1-v*.47));
        if (!reduced && j>steps*.52 && j<steps && lineVisible(p,a,b,4.8)) {
          p.glowLine(...a,...b,4.8,JADE[5],alpha*.26);
        }
        a = b;
      }
      if (!reduced && index%2===0) {
        const [x,y] = position(.92);
        p.dot(x,y,bandIndex===0 ? GOLD[5] : JADE[6],fade*.66);
        p.light(x,y,JADE[5],fade*.32);
        const drift = (age*.74+index*.15+bandIndex*.27)%1;
        const [fx,fy] = position(.79+.16*drift);
        p.dot(fx,fy-3-5*drift,JADE[6],fade*Math.sin(Math.PI*drift)*.66);
      }
    }
  }
}

function drawAerialSword(p, project, cast, reduced) {
  const {release,explosion,life} = swordDomainTiming;
  const t = cast.t;
  const unweave = smooth(explosion+.07,life-.09,t);
  const opacity = smooth(0,.09,t)*(1-unweave);
  if (opacity<=0) return;
  const at = time => {
    const {x,y,z} = swordDomainFlight(cast,Math.max(0,time));
    return project(x,y,z);
  };
  const blade = swordDomainFlight(cast,t);
  const [x,y] = project(blade.x,blade.y,blade.z);
  if (t<release+.12) {
    const a = at(t-.11), b = at(t-.05);
    const fade = opacity*(1-smooth(release,release+.12,t));
    p.beam(...a,...b,2.1,JADE[4],fade*.67);
    p.beam(...b,x,y,3.1,(u,v)=>v<.48 ? JADE[6] : JADE[5],fade*.88);
    if (!reduced) p.glowLine(...a,x,y,5.5,JADE[5],fade*.21);
  }
  const angle = blade.angle;
  const charging = smooth(explosion-.48,explosion,t)*(1-smooth(explosion,explosion+.29,t));
  p.place(x,y,false,angle);
  p.fade = opacity;
  drawSwordDomainBlade(p,t,charging,unweave,reduced);
  p.place(0,0);
  p.fade = 1;
}

function drawFinalFragments(p, project, point, age, reduced) {
  if (age<0 || age>=.55) return;
  const count = reduced ? 8 : 16;
  const radius = swordDomainEffect.radius;
  const fade = 1-smooth(.12,.55,age);
  for (let index=0;index<count;index++) {
    const angle = index*TAU/count+.16*Math.sin(index*4);
    const r = radius*(.86+.12*Math.sin(index*1.9)**2)+age*13;
    const rise = (6+6*(index%3))*ease.outQuad(seg(age,0,.48));
    const a = polar(project,point,r-4,angle-.018,rise*.55);
    const b = polar(project,point,r,angle,rise);
    p.line(...a,...b,index%4===0 ? GOLD[5] : JADE[5],fade*.78);
    p.dot(...b,index%3===0 ? WHITE : JADE[6],fade);
    if (!reduced) p.light(...b,JADE[5],fade*.42);
  }
}

/** Sao choáng xoay quanh đầu nhân vật đang bị choáng. */
export function drawStunStars(p, x, y, t) {
  for (let i=0;i<3;i++) {
    const a = t*6+i*TAU/3, sx = x+Math.cos(a)*9, sy = y+Math.sin(a)*3, front = Math.sin(a)>0;
    p.dot(sx,sy+1,stunShade,.8);
    sparkle(p,sx,sy,front ? 2.4 : 1.6,GOLD[5],GOLD[3],.35);
  }
}

const tileSize = 32;
const tileFloor = value => Math.floor(value/tileSize)*tileSize;
const tileCeil = value => Math.ceil(value/tileSize)*tileSize;

function viewport(ctx) {
  const transform = ctx.getTransform?.();
  if (!transform || !ctx.canvas || transform.a<=0 || transform.d<=0 || transform.b || transform.c) return undefined;
  return {
    left:tileFloor(-transform.e/transform.a), top:tileFloor(-transform.f/transform.d),
    right:tileCeil((ctx.canvas.width-transform.e)/transform.a),
    bottom:tileCeil((ctx.canvas.height-transform.f)/transform.d)
  };
}

function domainBounds(x, y, front, view) {
  const pad = swordDomainEffect.radius+45;
  // Front layer includes the farthest rain and the full trail above the ground.
  const topPad = pad+(front ? 250 : 0);
  return {
    left:Math.max(tileFloor(x-pad),view?.left ?? -Infinity),
    top:Math.max(tileFloor(y-topPad),view?.top ?? -Infinity),
    right:Math.min(tileCeil(x+pad),view?.right ?? Infinity),
    bottom:Math.min(tileCeil(y+pad),view?.bottom ?? Infinity)
  };
}

export function createSwordDomainFx(reducedEffects={}) {
  const makeBuffer = () => ({frame:undefined,painter:undefined,blit:createCompositor()});
  const buffers = {front:makeBuffer(),back:makeBuffer(),stars:makeBuffer()};
  const rain = new WeakMap();

  function paint(ctx, buffer, bounds, reduced, draw) {
    const {left,top,right,bottom} = bounds;
    const width = right-left, height = bottom-top;
    if (width<=0 || height<=0) return;
    if (buffer.frame?.w!==width || buffer.frame.h!==height) {
      buffer.frame = createFrame(width,height);
      buffer.painter = new Painter(buffer.frame);
    }
    const {frame,painter,blit} = buffer;
    frame.ox = left;
    frame.oy = top;
    frame.color.fill(0);
    frame.light.fill(0);
    draw(painter.reset());
    blit(ctx,frame,reduced ? .53 : .87);
  }

  function draw(ctx, project, layer, casts, stunned=[], time=0) {
    if (layer!=='front' && layer!=='back') return;
    const front = layer==='front', reduced = Boolean(reducedEffects.matches);
    const view = casts.length ? viewport(ctx) : undefined;
    for (const cast of casts) {
      if (cast.t>=swordDomainTiming.life) continue;
      const [x,y] = project(cast.point.x,cast.point.y);
      paint(ctx,buffers[layer],domainBounds(x,y,front,view),reduced,p=>{
        const {point,t} = cast;
        if (!front) {
          drawEtching(p,project,point,t,reduced);
          drawBoundary(p,project,point,t,reduced);
          drawWave(p,project,point,t,reduced);
          drawCurrents(p,project,point,t,reduced);
        }
        if (t>=swordDomainTiming.release) {
          let drops = rain.get(cast);
          if (!drops) {
            drops = createSwordDomainRain(cast);
            rain.set(cast,drops);
          }
          drawSwordDomainRain(p,project,t,drops,reduced,front);
        }
        if (front) {
          drawFinalFragments(p,project,point,t-swordDomainTiming.explosion,reduced);
          drawAerialSword(p,project,cast,reduced);
        }
      });
    }
    if (front) for (const target of stunned) {
      const [x,y] = project(target.x,target.y,46+(target.jumpHeight ?? 0));
      const left = Math.floor(x)-20, top = Math.floor(y)-20;
      paint(ctx,buffers.stars,{left,top,right:left+41,bottom:top+41},reduced,p=>drawStunStars(p,x,y,time));
    }
  }

  return {draw};
}

