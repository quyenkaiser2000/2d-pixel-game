import {Painter, TAU, WHITE, canvasViewport, clearFrame, createCompositor, createFrame, ease, hex, outsideViewport, resizeFrame, seg, smooth} from './pixel-fx/painter.js';
import {bake, place} from './pixel-fx/bake.js';
import {flame} from './pixel-fx/flame.js';
import {sparkle} from './pixel-fx/sim.js';
import {GOLD, JADE, WARN, sparks, star} from './pixel-fx/sword-art.js';
import {qiArt} from './qi-art.js';
import {drawSwordSprite} from './sword-sprite.js';
import {drawSwordDomainBlade} from './sword-domain-blade.js';
import {createSwordDomainRain, stuckLife} from './sword-domain-rain.js';
import {swordDomainEffect, swordDomainFlight, swordDomainTiming} from '../skills/sword-domain.js';

const stunShade = hex('#2a0510');
const {radius:baseRadius, tilt, pulse} = swordDomainEffect;
const {release, firstPulse, explosion, life} = swordDomainTiming;
const ring = (angle, radius) => [Math.cos(angle)*radius,Math.sin(angle)*radius];

function loop(p, radius, width, color, alpha=1, glow=0, squash=1) {
  const steps = Math.max(24,Math.ceil(radius*.8));
  for (let i=0;i<steps;i++) {
    const [ax,ay] = ring(i*TAU/steps,radius), [bx,by] = ring((i+1)*TAU/steps,radius);
    p.beam(ax,ay*squash,bx,by*squash,width,color,alpha);
    if (glow>0) p.glowLine(ax,ay*squash,bx,by*squash,width+4,JADE[4],glow);
  }
}

/* Hai lớp trận đồ xoay ngược nhau, vẽ một lần theo mặt phẳng rồi nén theo sàn lúc dán.
   Vành ngoài: mười hai ngọc kiếm chĩa ra giữa hai vòng quẻ. Lòng trận: bát giác, cánh sen và tám kiếm nhỏ.
   Thân kiếm là hình vẽ tay, đặt vào sau ở `blades`. */
function paintOuter(p) {
  const R = baseRadius;
  p.disc(0,0,R*.985,JADE[1],d=>.16+.30*d**3);
  loop(p,R*.945,3,JADE[4],1,.10);
  loop(p,R*.925,1.4,JADE[6],.9);
  loop(p,R*.80,2.4,JADE[4],1,.08);
  loop(p,R*.415,2.4,JADE[4],1,.08);
  for (let i=0;i<24;i++) {
    // Tám quẻ, mỗi quẻ lặp ba lần quanh vành: vạch liền và vạch đứt.
    const angle = (i+.5)*TAU/24;
    p.place(...ring(angle,R*.862),false,angle);
    for (let row=0;row<3;row++) {
      const x = (row-1)*7, solid = ((i%8)>>row&1)===0;
      if (solid) p.beam(x,-12,x,12,2.4,GOLD[4]);
      else { p.beam(x,-12,x,-4,2.4,GOLD[4]); p.beam(x,4,x,12,2.4,GOLD[4]); }
    }
    p.place(...ring(i*TAU/24,R*.862),false,i*TAU/24);
    p.poly([[-6,0],[0,-4],[6,0],[0,4]],JADE[5]);
    p.place(0,0);
  }
  for (let i=0;i<12;i++) {
    const angle = i*TAU/12;
    const [ax,ay] = ring(angle+TAU/24,R*.45), [bx,by] = ring(angle+TAU/24,R*.77);
    p.beam(ax,ay,bx,by,1.6,JADE[3],.85);
    p.circle(...ring(angle+TAU/24,R*.61),4,JADE[5]);
  }
}

function paintInner(p) {
  const R = baseRadius;
  loop(p,R*.375,1.6,JADE[5],.95,.10);
  loop(p,R*.17,2,GOLD[4],1,.10);
  for (let i=0;i<8;i++) {
    const angle = i*TAU/8, [ax,ay] = ring(angle,R*.37), [bx,by] = ring(angle+TAU/4,R*.37);
    p.beam(ax,ay,bx,by,2,i%2 ? GOLD[4] : JADE[5],.95);
    const [tx,ty] = ring(angle+TAU/16,R*.165);
    for (const side of [-1,1]) {
      const [mx,my] = ring(angle+TAU/16+side*.42,R*.09);
      p.beam(0,0,mx,my,1.6,JADE[5]); p.beam(mx,my,tx,ty,1.6,JADE[6]);
    }
  }
  p.circle(0,0,6,JADE[6]);
  p.glow(0,0,46,JADE[4],.55);
}

const down = Math.PI/2, bladeScale = .78;
const disc = Math.ceil(baseRadius)+4, rim = Math.ceil(baseRadius*tilt)+6;
const edge = (outer, mid, core, glow) => bake(2*disc+8,2*rim,disc+4,rim,p=>{
  loop(p,baseRadius,4.2,outer,1,glow,tilt); loop(p,baseRadius,2.6,mid,1,0,tilt); loop(p,baseRadius,1.2,core,1,0,tilt);
});
const blaze = [JADE[1],JADE[2],JADE[3],JADE[4],JADE[6],WHITE];
const builders = {
  outer:() => bake(2*disc,2*disc,disc,disc,paintOuter),
  inner:() => bake(224,224,112,112,paintInner),
  warn:() => edge(WARN[0],WARN[2],WARN[3],.10),
  live:() => edge(JADE[2],JADE[5],WHITE,.20),
  flames:() => [0,1,2,3].map(i=>bake(34,60,17,56,p=>{
    flame(p,blaze,0,0,44,7.5,i*.137,i*1.9,1);
    p.glow(0,-10,16,JADE[4],.5);
  })),
  // Kiếm rơi kéo vệt sáng, kiếm đã cắm, và kiếm bay ngang có đuôi.
  fall:() => bake(30,130,15,104,p=>{
    p.beam(0,-98,0,-20,5,(u,v)=>v<.5 ? JADE[5] : JADE[3],u=>u*.85);
    p.glowLine(0,-90,0,14,11,JADE[4],.42);
    drawSwordSprite(p,0,-6,down,{scale:bladeScale*1.15,glow:1.2});
  }),
  stuck:() => bake(30,56,15,44,p=>{
    p.ellipse(0,1,9,4,JADE[1],.75);
    p.ellipseRing(0,1,9,4,1.4,JADE[4],.9);
    drawSwordSprite(p,0,-14,down,{scale:bladeScale*1.15,tipCut:9,glow:.7});
    p.glow(0,0,11,JADE[4],.45);
  }),
  dart:() => bake(112,28,82,14,p=>{
    p.beam(-78,0,-10,0,5,(u,v)=>v<.45 ? JADE[6] : JADE[4],u=>u*.9);
    p.glowLine(-66,0,22,0,10,JADE[4],.42);
    drawSwordSprite(p,0,0,0,{scale:bladeScale*1.15,glow:1});
  }),
  splash:() => bake(46,26,23,13,p=>{
    p.ellipseRing(0,0,20,9,2,JADE[6]);
    p.glow(0,0,12,JADE[5],.8);
    for (let i=0;i<8;i++) { const [x,y] = ring(i*TAU/8,1); p.line(x*9,y*4,x*17,y*8,i%2 ? WHITE : GOLD[5]); }
  }),
  beam:() => bake(40,150,20,146,p=>{ p.glowLine(0,-136,0,-6,16,JADE[4],.42); p.glowLine(0,-136,0,-2,6,JADE[6],.34); })
};
// Ngọc kiếm nằm trên trận đồ: số thanh, khoảng cách tới tâm, dài, rộng.
const blades = {outer:[12,baseRadius*.605,104,46], inner:[8,baseRadius*.272,64,33]};
const art = {}, forged = new Set();
const build = name => (art[name] ??= builders[name]());
function forge(name, sheet) {
  if (forged.has(name) || !(sheet?.naturalWidth || sheet?.width)) return;
  const {color,ox,oy} = art[name], g = color.getContext('2d'), [sx,sy,sw,sh] = qiArt.sword(0);
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  const [count,radius,length,width] = blades[name];
  for (let i=0;i<count;i++) {
    g.save();
    g.translate(ox,oy);
    g.rotate(i*TAU/count);
    g.drawImage(sheet,sx,sy,sw,sh,radius-length/2,-width/2,length,width);
    g.restore();
  }
  forged.add(name);
}
function assets(sheet) {
  if (typeof OffscreenCanvas==='undefined') return;
  for (const name in builders) build(name);
  for (const name in blades) forge(name,sheet);
  return art;
}

// Trên bản đồ có dốc, viền trận phải uốn theo mặt đất nên không dán ảnh phẳng được.
function levelGround(project, point, radius) {
  const [cx,cy] = project(point.x,point.y);
  for (let i=0;i<8;i++) {
    const [dx,dy] = ring(i*TAU/8,radius), [x,y] = project(point.x+dx,point.y+dy*tilt);
    if (Math.abs(x-cx-dx)>1.5 || Math.abs(y-cy-dy*tilt)>1.5) return false;
  }
  return true;
}

function traceEdge(ctx, project, point, radius, warning, alpha) {
  ctx.save();
  ctx.beginPath();
  for (let i=0;i<=96;i++) {
    const [dx,dy] = ring(i*TAU/96,radius);
    ctx.lineTo(...project(point.x+dx,point.y+dy*tilt));
  }
  for (const [width,color] of warning ? [[4,'#4a0c10'],[2,'#ff4a3a']] : [[4,'#105552'],[2.4,'#74dcb6'],[1,'#fff']]) {
    ctx.globalAlpha = alpha; ctx.lineWidth = width; ctx.strokeStyle = color; ctx.stroke();
  }
  ctx.restore();
}

function drawGround(ctx, project, cast, art, reduced) {
  const {point,t,pvp} = cast, size = point.scale ?? 1, radius = baseRadius*size;
  const [x,y] = project(point.x,point.y);
  const formed = t>=firstPulse, after = t-explosion;
  const fade = 1-smooth(explosion+.10,explosion+.46,t);
  if (t>=release && fade>0) {
    const open = ease.outCubic(seg(t,release,firstPulse+.06)), gather = smooth(explosion-.5,explosion,t);
    const age = t-release, spin = age*.30+gather*gather*.9;
    const beat = formed && after<0 ? 1-smooth(0,.24,(t-firstPulse)%pulse) : 0;
    const flash = after>=0 ? 1-smooth(0,.24,after) : 0;
    const strength = fade*smooth(release,release+.16,t)*(pvp ? .62 : .92);
    // Khi có đối thủ gần đó, trận đồ mờ và không phát sáng để còn nhìn rõ người và né.
    const glow = reduced || pvp ? 0 : strength*(.62+.38*beat+gather*.5)+flash;
    place(ctx,art.outer,x,y,{alpha:strength,glow,scale:size*(.12+.88*open),angle:spin,squash:tilt});
    place(ctx,art.inner,x,y,{alpha:strength,glow,scale:size*(.12+.88*open),angle:-spin*1.7,squash:tilt});
    if (!reduced && beat>0) place(ctx,art.live,x,y,{alpha:beat*.34*fade,scale:size*(.25+.75*ease.outCubic(1-beat))});
  }
  if (fade>0) {
    const alpha = fade*(formed ? 1 : .95), edge = formed ? art.live : art.warn;
    if (cast.level) place(ctx,edge,x,y,{alpha,glow:reduced ? 0 : alpha,scale:size});
    else traceEdge(ctx,project,point,radius,!formed,alpha);
  }
  if (after>=0 && after<.42) for (const lag of [0,.07]) {
    const q = seg(after,lag,.34+lag);
    if (q>0 && q<1) place(ctx,art.live,x,y,{alpha:1-q*q,scale:size*(.05+1.02*ease.outCubic(q))});
  }
}

// Kiếm khí bốc quanh viền trận, nửa sau vẽ dưới nhân vật và nửa trước vẽ trên.
function drawRim(ctx, project, cast, art, front, reduced) {
  const {point,t} = cast;
  if (reduced || cast.pvp || t<firstPulse) return;
  const after = t-explosion, burst = after>0 ? 1-seg(after,.18,.56) : 1;
  if (burst<=0) return;
  const radius = baseRadius*(point.scale ?? 1), count = 26;
  const rise = smooth(firstPulse,firstPulse+.35,t);
  for (let i=0;i<count;i++) {
    const angle = i*TAU/count+t*.10;
    if ((Math.sin(angle)>0)!==front) continue;
    const [dx,dy] = ring(angle,radius), [x,y] = project(point.x+dx,point.y+dy*tilt);
    const size = (.42+.22*Math.sin(i*2.6+t*3)+(after>0 ? .8*smooth(0,.14,after) : 0))*rise;
    place(ctx,art.flames[Math.floor(t*11+i*1.7)%4],x,y+2,{alpha:burst*.88,glow:burst*.7,scale:size});
  }
}

function drawRain(ctx, project, cast, drops, art, front, reduced) {
  const {t,point} = cast;
  for (const drop of drops) {
    if (t<drop.birth) break;
    if ((reduced || cast.pvp) && !drop.primary) continue;
    const age = t-drop.impact;
    // Lúc trận khép, kiếm còn cắm trên đất bị hút lên cùng một lượt.
    if (age>=stuckLife || (age>0 && t>=explosion-.05)) continue;
    const [x,y] = project(drop.x,drop.y);
    if (age<0) {
      const q = seg(t,drop.birth,drop.impact);
      if (front) place(ctx,art.fall,x,y-drop.height*(1-q*(.7+.3*q))-4,{alpha:smooth(0,.2,q),glow:reduced ? 0 : 1});
      continue;
    }
    if (drop.y>point.y!==front) continue;
    const fade = 1-smooth(stuckLife-.24,stuckLife,age);
    place(ctx,art.stuck,x,y,{alpha:fade,glow:reduced ? 0 : fade*(.5+.5*Math.exp(-age*9))});
    if (age<.16) place(ctx,art.splash,x,y,{alpha:1-age/.16,scale:.5+age*4});
  }
}

// Nửa giây cuối: kiếm từ khắp trận bay xoáy vào tâm.
function drawGather(ctx, project, cast, art, front, reduced) {
  const {t,point} = cast, count = reduced || cast.pvp ? 12 : 26;
  if (t<explosion-.58 || t>=explosion) return;
  const radius = baseRadius*(point.scale ?? 1);
  for (let i=0;i<count;i++) {
    const start = explosion-.58+(i*7%count)/count*.2;
    const at = time => {
      const q = ease.inQuad(seg(time,start,explosion-.02)), angle = i*TAU/count*2.4+q*1.5;
      const [dx,dy] = ring(angle,radius*(.38+.52*((i*5%count)/count))*(1-q)+6);
      return [...project(point.x+dx,point.y+dy*tilt,8+44*Math.sin(q*down)),q,dy];
    };
    const [x,y,q,dy] = at(t);
    if (t<start || (dy>0)!==front) continue;
    const [nx,ny] = at(t+.016);
    place(ctx,art.dart,x,y,{alpha:smooth(0,.15,q),glow:reduced ? 0 : .85,angle:Math.atan2(ny-y,nx-x),scale:.92});
  }
}

// Trận nổ: kiếm bắn ra mọi hướng sát mặt đất.
function drawScatter(ctx, project, cast, art, front, reduced) {
  const after = cast.t-explosion, {point} = cast, count = reduced || cast.pvp ? 12 : 24;
  if (after<0 || after>=.5) return;
  const radius = baseRadius*(point.scale ?? 1);
  for (let i=0;i<count;i++) {
    const angle = (i+.5)*TAU/count;
    if ((Math.sin(angle)>0)!==front) continue;
    const q = ease.outCubic(seg(after,.02,.40+.06*(i%3))), [dx,dy] = ring(angle,radius*(.08+.88*q));
    const [x,y] = project(point.x+dx,point.y+dy*tilt,10);
    place(ctx,art.dart,x,y,{alpha:1-smooth(.26,.48,after),angle:Math.atan2(Math.sin(angle)*tilt,Math.cos(angle))});
  }
}

// Tám thanh kiếm bay vòng quanh kiếm chủ.
function drawEscort(ctx, project, cast, art, front, reduced) {
  const {t,point} = cast, shown = smooth(release+.05,firstPulse+.2,t)*(1-smooth(explosion-.2,explosion-.05,t));
  if (shown<=0 || reduced) return;
  for (let i=0;i<8;i++) {
    const angle = i*TAU/8+t*1.6, [dx,dy] = ring(angle,46*shown);
    if ((dy>0)!==front) continue;
    const [x,y] = project(point.x+dx,point.y+dy*.36,swordDomainEffect.swordHeight+4*Math.sin(t*3+i));
    place(ctx,art.stuck,x,y+12,{alpha:0,glow:shown*.5});
    place(ctx,art.fall,x,y,{alpha:shown*.95,glow:shown*.55,scale:.72});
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
  // Khép trận: kiếm giữa trận lao thẳng xuống tâm rồi mới nổ.
  const plunge = ease.inCubic(seg(t,explosion-.17,explosion));
  const [x,y] = project(blade.x,blade.y,blade.z-plunge*(blade.z-44));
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

const spikes = Array.from({length:14},(_,i)=>({a:i*TAU/14+.1*Math.sin(i*3),len:30+13*(i%3),w:2.1}));
function drawBlast(p, project, cast, reduced) {
  const after = cast.t-explosion;
  if (after<0 || after>=.7) return;
  const [x,y] = project(cast.point.x,cast.point.y), fade = 1-seg(after,.10,.58), pop = Math.exp(-after/.09);
  const rise = ease.outCubic(seg(after,0,.09));
  if (fade>0) {
    flame(p,blaze,x,y+4,205*rise*(.35+.65*fade),14+17*fade,cast.t,.7,fade);
    for (const side of [-1,1]) flame(p,blaze,x+side*(17+22*after),y+3,96*rise*fade,9*fade+3,cast.t*1.1,side*2,fade);
    if (!reduced) p.glowLine(x,y,x,y-160*rise,16+16*fade,JADE[4],.7*fade);
  }
  if (after<.17) {
    p.fade = (1-seg(after,.04,.17))**1.3;
    star(p,x,y-4,spikes,1.35+after*3,[JADE[2],JADE[4],JADE[6],WHITE],.6);
    p.fade = 1;
  }
  sparks(p,cast.id*37+9,reduced ? 12 : 44,x,y-8,after,{speed:[150,430],life:[.2,.66],gravity:300,colors:JADE});
  if (!reduced && pop>.03) p.glow(x,y-10,92,JADE[4],pop*.95);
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

// Dựng sẵn hình lúc máy rảnh, để lần tung đầu tiên không khựng.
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

export function createSwordDomainFx(reducedEffects={}) {
  const makeBuffer = () => ({frame:undefined,painter:undefined,blit:createCompositor()});
  const buffers = {centre:makeBuffer(),stars:makeBuffer()};
  const states = new WeakMap();
  warm();

  function paint(ctx, buffer, left, top, width, height, reduced, draw) {
    if (!buffer.frame) {
      buffer.frame = createFrame(width,height);
      buffer.painter = new Painter(buffer.frame);
    } else resizeFrame(buffer.frame,width,height);
    const {frame,painter,blit} = buffer;
    frame.ox = left;
    frame.oy = top;
    clearFrame(frame);
    draw(painter.reset());
    blit(ctx,frame,reduced ? .53 : .95);
  }

  function draw(ctx, project, layer, casts, stunned=[], time=0, {qi}={}) {
    if (layer!=='front' && layer!=='back') return;
    const front = layer==='front', reduced = Boolean(reducedEffects.matches);
    const view = casts.length ? canvasViewport(ctx,tileSize) : undefined;
    const images = casts.length ? assets(qi) : undefined;
    for (const cast of casts) {
      const {t,point} = cast;
      if (t>=life || !images) continue;
      const [x,y] = project(point.x,point.y), reach = baseRadius*(point.scale ?? 1)+45;
      if (outsideViewport(view,x,y,reach,reach+230)) continue;
      let state = states.get(cast);
      if (!state) {
        state = {drops:createSwordDomainRain(cast),level:levelGround(project,point,baseRadius*(point.scale ?? 1))};
        states.set(cast,state);
      }
      const shown = {t,point,pvp:cast.pvp,level:state.level,id:cast.id,direction:cast.direction};
      if (!front) drawGround(ctx,project,shown,images,reduced);
      drawRim(ctx,project,shown,images,front,reduced);
      if (t>=release) {
        drawRain(ctx,project,shown,state.drops,images,front,reduced);
        drawGather(ctx,project,shown,images,front,reduced);
        drawScatter(ctx,project,shown,images,front,reduced);
      }
      if (!front) {
        const beam = smooth(release,firstPulse,t)*(1-smooth(explosion-.1,explosion,t));
        if (!reduced) place(ctx,images.beam,x,y,{alpha:0,glow:beam*(.75+.25*Math.sin(t*9))});
        drawEscort(ctx,project,shown,images,false,reduced);
        continue;
      }
      paint(ctx,buffers.centre,Math.floor(x)-105,Math.floor(y)-238,211,280,reduced,p=>{
        if (t>=explosion) drawBlast(p,project,shown,reduced);
        drawAerialSword(p,project,cast,reduced);
      });
      drawEscort(ctx,project,shown,images,true,reduced);
    }
    if (front) for (const target of stunned) {
      const [x,y] = project(target.x,target.y,46+(target.jumpHeight ?? 0));
      paint(ctx,buffers.stars,Math.floor(x)-20,Math.floor(y)-20,41,41,reduced,p=>drawStunStars(p,x,y,time));
    }
  }

  return {draw};
}
