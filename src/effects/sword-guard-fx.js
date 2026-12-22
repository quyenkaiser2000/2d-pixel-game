import {TAU, WHITE, canvasViewport, ease, outsideViewport, seg, smooth} from './pixel-fx/painter.js';
import {bake, place} from './pixel-fx/bake.js';
import {flame} from './pixel-fx/flame.js';
import {GOLD, JADE, star} from './pixel-fx/sword-art.js';
import {directions} from '../characters/directions.js';
import {swordGuardEffect} from '../skills/sword-guard.js';
import {drawSwordSprite} from './sword-sprite.js';

/* Tám thanh kiếm đứng xoay quanh người, lồng kiếm khí trong suốt và vòng ấn dưới chân.
   Kiếm tan dần từng thanh theo thời gian còn lại, nên nhìn số kiếm là biết hộ thể còn bao lâu. */
const bladeCount = 8, breakLife = .62;
const floorTilt = .64, orbitTilt = .42;
const orbitRadius = 31, sealRadius = 35, bodyHeight = 23;
export const guardSwordScale = .54;
const up = -Math.PI/2;

const builders = {
  // Kiếm hộ thân đứng mũi lên trời, gốc ở giữa lưỡi.
  sword:() => bake(26,54,13,30,p=>{
    p.glowLine(0,14,0,-20,9,JADE[4],.34);
    drawSwordSprite(p,0,2,up,{scale:.74,glow:.7});
  }),
  back:() => bake(30,48,15,36,p=>drawSwordSprite(p,0,0,up,{scale:guardSwordScale*1.15,glow:.7})),
  // Mặt lồng rất nhạt, chỉ sáng ở rìa để không che nhân vật.
  shell:() => bake(76,92,38,46,p=>{
    p.shade(-31,-38,31,38,(x,y,o)=>{
      const d = Math.hypot(x/30,y/37);
      if (d>1) return;
      const shine = Math.max(0,1-Math.hypot((x+13)/9,(y+19)/12));
      o.c = d>.965 ? WHITE : d>.93 ? JADE[6] : d>.87 ? JADE[5] : JADE[4];
      o.a = d>.87 ? 1 : d>.70 ? (d-.70)*2.1 : shine>.45 ? .55 : 0;
      o.l = JADE[4];
      o.k = .10+.34*d**6;
    });
  }),
  seal:() => bake(84,60,42,30,p=>{
    const at = (angle,r) => [Math.cos(angle)*r,Math.sin(angle)*r*floorTilt];
    p.ellipse(0,0,sealRadius,sealRadius*floorTilt,JADE[1],.42);
    for (const [r,color] of [[sealRadius,JADE[5]],[sealRadius-1.4,JADE[4]],[sealRadius*.70,JADE[5]]]) {
      for (let i=0;i<72;i++) p.line(...at(i*TAU/72,r),...at((i+1)*TAU/72,r),color);
    }
    for (let i=0;i<8;i++) {
      p.line(...at(i*TAU/8,sealRadius*.70),...at((i+3)*TAU/8,sealRadius*.70),i%2 ? GOLD[4] : JADE[5]);
      const [x,y] = at((i+.5)*TAU/8,sealRadius*.85);
      p.beam(x-1.6,y,x+1.6,y,2,GOLD[5]);
    }
    p.glowEllipse(0,0,sealRadius,sealRadius*floorTilt,6,JADE[4],.5);
  }),
  wisps:() => [0,1,2].map(i=>bake(16,26,8,23,p=>{
    flame(p,[JADE[1],JADE[2],JADE[3],JADE[4],JADE[6],WHITE],0,0,18,3.6,i*.17,i*2.1,1);
    p.glow(0,-5,7,JADE[4],.45);
  })),
  wave:() => bake(150,100,75,50,p=>{
    const r = 70;
    for (let i=0;i<110;i++) {
      const a = i*TAU/110, b = (i+1)*TAU/110;
      p.beam(Math.cos(a)*r,Math.sin(a)*r*floorTilt,Math.cos(b)*r,Math.sin(b)*r*floorTilt,3,(u,v)=>v<.4 ? WHITE : JADE[5]);
    }
    p.glowEllipse(0,0,r,r*floorTilt,4,JADE[4],.5);
  }),
  shard:() => [0,1,2].map(i=>bake(20,20,10,10,p=>{
    const points = [[[-5,-3],[3,-6],[5,2],[-2,5]],[[-3,-5],[4,-2],[1,6]],[[-5,0],[1,-4],[5,3]]][i];
    p.poly(points,JADE[4]); p.poly([points[0],points[1],[0,0]],JADE[6]);
    p.line(...points[0],...points[1],WHITE);
    p.glow(0,0,8,JADE[4],.5);
  })),
  flash:() => bake(90,80,45,40,p=>{
    star(p,0,0,Array.from({length:12},(_,i)=>({a:i*TAU/12+.13*Math.sin(i*4),len:18+9*(i%3),w:1.9})),1,[JADE[2],JADE[4],JADE[6],WHITE],.8);
    p.glow(0,0,38,JADE[5],.9);
  })
};
const art = {};
const build = name => (art[name] ??= builders[name]());
let warmed = false;
function warm() {
  if (warmed || typeof window==='undefined') return;
  warmed = true;
  const later = globalThis.requestIdleCallback ?? (run=>setTimeout(run,400));
  const names = Object.keys(builders);
  const next = () => {
    if (typeof OffscreenCanvas==='undefined' || !names.length) return;
    build(names.shift());
    later(next,{timeout:4000});
  };
  later(next,{timeout:4000});
}

function drawGuard(ctx, project, who, age, left, front, reduced) {
  const jump = who.jumpHeight ?? 0, light = reduced ? 0 : 1;
  const fade = smooth(0,.12,age)*smooth(0,.25,left);
  const [x,y] = project(who.x,who.y,jump);
  const rise = ease.outBack(seg(age,0,.30));
  const beat = .5+.5*Math.sin(age*5.2);

  if (!front) {
    const [fx,fy] = project(who.x,who.y);
    place(ctx,art.seal,fx,fy,{alpha:fade*.9,glow:light*fade*(.55+.45*beat),scale:.35+.65*rise});
    const axis = directions[who.direction] ?? directions[2];
    const [sx,sy] = project(who.x-axis.x*7,who.y-axis.y*7,jump+34*rise,who.x,who.y);
    place(ctx,art.back,sx,sy,{alpha:fade,glow:light*fade,angle:.19+.23*axis.x});
  }
  if (age<.34 && !front) place(ctx,art.wave,x,y,{alpha:1-age/.34,glow:light*(1-age/.34),scale:.15+age*2.2});

  // Lồng kiếm khí: viền mờ, chớp sáng khi vừa bật và theo nhịp thở.
  if (front) {
    const pop = 1-seg(age,.05,.40);
    place(ctx,art.shell,x,y-bodyHeight,{alpha:fade*(.40+.12*beat+.4*pop),glow:light*fade*(.55+.35*beat+pop),scale:.45+.55*rise});
  }

  for (let i=0;i<bladeCount;i++) {
    const angle = i*TAU/bladeCount+age*(reduced ? .9 : 2.3), depth = Math.sin(angle);
    if ((depth>0)!==front) continue;
    // Thanh thứ i tan khi thời gian còn lại xuống dưới phần của nó.
    const gone = seg(left,swordGuardEffect.duration*i/bladeCount,swordGuardEffect.duration*i/bladeCount+.24);
    const alpha = fade*gone;
    if (alpha<=0) continue;
    const lift = -26*(1-rise)+2*Math.sin(age*3.1+i*1.7)+(1-gone)*12;
    place(ctx,art.sword,x+Math.cos(angle)*orbitRadius*rise,y-bodyHeight-lift+depth*orbitRadius*orbitTilt*rise,
      {alpha,glow:light*alpha*.95});
  }
  if (reduced) return;
  for (let i=0;i<9;i++) {
    const angle = i*TAU/9-age*.7;
    if ((Math.sin(angle)>0)!==front) continue;
    const [fx,fy] = project(who.x+Math.cos(angle)*sealRadius,who.y+Math.sin(angle)*sealRadius*floorTilt);
    place(ctx,art.wisps[Math.floor(age*11+i*1.3)%3],fx,fy+1,{alpha:fade*.85,glow:fade*.7});
  }
}

// Chặn được chiêu: lồng vỡ thành mảnh, kiếm văng ra và chụm về phía đòn đánh tới.
function drawBreak(ctx, x, y, burst, age, reduced) {
  const q = age/breakLife, out = ease.outCubic(q), fade = 1-smooth(.35,1,q), light = reduced ? 0 : 1;
  if (age<.40) place(ctx,art.wave,x,y+22,{alpha:1-age/.40,glow:light*(1-age/.40),scale:.25+age*2.6});
  if (age<.20) {
    const pop = 1-age/.20;
    place(ctx,art.flash,x+Math.cos(burst.aim)*17,y+Math.sin(burst.aim)*17,{alpha:pop,glow:light*pop,scale:.8+age*2.4});
    place(ctx,art.shell,x,y,{alpha:pop,glow:light*pop,scale:1+age*1.2});
  }
  const count = reduced ? 8 : 18;
  for (let i=0;i<count;i++) {
    const angle = i*TAU/count+.3*Math.sin(i*5), toward = .5+.5*Math.cos(angle-burst.aim);
    const reach = 26+(24+38*toward+10*(i%3))*out;
    place(ctx,art.shard[i%3],x+Math.cos(angle)*reach,y+Math.sin(angle)*reach*.86-16*out+52*q*q,
      {alpha:fade,glow:light*fade*.8,angle:angle+age*(i%2 ? 9 : -8),scale:1.15-.35*q});
  }
  for (let i=0;i<bladeCount;i++) {
    const angle = burst.aim+(i-(bladeCount-1)/2)*.36;
    const reach = 16+74*out;
    place(ctx,art.sword,x+Math.cos(angle)*reach,y+Math.sin(angle)*reach*.86,{alpha:fade,glow:light*fade,angle:angle-up});
  }
}

export function createSwordGuardFx(reducedEffects = {}) {
  const bursts = [];
  warm();

  function addBreak(x,y,aim,time,jumpHeight=0) {
    bursts.push({x,y,aim,at:time,jumpHeight});
    if (bursts.length>8) bursts.shift();
  }

  function draw(ctx, project, layer, guards, time) {
    if (layer!=='back' && layer!=='front') return;
    if (!guards.length && !bursts.length) return;
    if (typeof OffscreenCanvas==='undefined') return;
    for (const name in builders) build(name);
    const front = layer==='front', view=canvasViewport(ctx);
    const reduced = Boolean(reducedEffects.matches);
    for (const who of guards) {
      const left = who.until-time, age = swordGuardEffect.duration-left;
      if (left<=0 || age<=0) continue;
      const [x,y] = project(who.x,who.y,(who.jumpHeight ?? 0)+21);
      if (!outsideViewport(view,x,y,80)) drawGuard(ctx,project,who,age,left,front,reduced);
    }
    if (!front) return;
    for (let index=bursts.length-1;index>=0;index--) {
      const burst = bursts[index], age = time-burst.at;
      if (age>=breakLife) bursts.splice(index,1);
      else if (age>=0) {
        const [x,y] = project(burst.x,burst.y,burst.jumpHeight+22);
        if (!outsideViewport(view,x,y,120)) drawBreak(ctx,x,y,burst,age,reduced);
      }
    }
  }

  return {draw, addBreak};
}
