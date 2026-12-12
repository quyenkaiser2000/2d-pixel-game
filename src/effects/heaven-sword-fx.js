import {Painter, Rng, TAU, WHITE, canvasViewport, outsideViewport, createCompositor, createFrame, ease, hex, seg} from './pixel-fx/painter.js';
import {DUST, GOLD, WARN, dust, sparks, spikesFor, star} from './pixel-fx/sword-art.js';
import {drawFallenStarSword} from './fallen-star-sword-art.js';

const flatProjection = (x,y,z=0) => [x,y-z];
const EARTH = ['#211a24','#45303a','#725248','#bd8a62'].map(hex);
const STRIKE_COLORS = [GOLD[3], GOLD[4], GOLD[6], WHITE];
const ASH = hex('#52646a'), SILVER = hex('#d5ddd6'), EMBER = hex('#cb7950');
const SPIRIT = [hex('#548c89'), hex('#9ad9cc'), hex('#e0fff1')];

function point(cast, project, x=0, y=0, z=0) {
  return project(cast.x+x,cast.y+y,z);
}

function circlePoint(cast, project, angle, radius, z=0) {
  return point(cast,project,Math.cos(angle)*radius,Math.sin(angle)*radius,z);
}

function makeTerrain(cast) {
  const {fractures,radius,scale,intensity} = cast.profile;
  const rng = new Rng(cast.seed);
  const cracks = [];
  for (let i=0;i<fractures;i++) {
    const heading = i*TAU/fractures+rng.range(-.21,.21);
    const reach = radius*rng.range(.77,1.17);
    const segments = 5+Math.floor(rng.range(0,3));
    const points = [[0,0]];
    for (let j=1;j<=segments;j++) {
      const r = j/segments*reach, a = heading+rng.range(-.23,.23);
      points.push([Math.cos(a)*r,Math.sin(a)*r]);
    }
    cracks.push({points, reach, width:scale*rng.range(2.8,5.5)});
    const start = Math.floor(rng.range(2,segments-1)), [bx,by] = points[start];
    const branch = heading+rng.range(.38,.85)*(i%2 ? -1 : 1), branchLength = reach*rng.range(.2,.4);
    cracks.push({points:[[bx,by],
      [bx+Math.cos(branch)*branchLength*.51,by+Math.sin(branch)*branchLength*.51],
      [bx+Math.cos(branch-.29)*branchLength,by+Math.sin(branch-.29)*branchLength]],
    reach, width:scale*rng.range(1.2,2.1), born:(start-1)/segments});
  }
  const stones = Array.from({length:Math.round(24*intensity)},(_,i)=>({
    angle:i*2.39+rng.range(-.3,.3), radius:radius*rng.range(.09,.38),
    speed:radius*rng.range(.43,1.48), height:scale*rng.range(18,72),
    size:scale*rng.range(2.2,7.2), spin:rng.range(-8,8), life:rng.range(.36,.79),
    delay:rng.range(0,.10), shade:i%4
  }));
  const spikes = spikesFor(rng,12,20,45);
  const rim = Array.from({length:14},(_,i)=>{
    const a = i*TAU/14+rng.range(-.09,.09), r = radius*rng.range(.24,.38);
    return [Math.cos(a)*r,Math.sin(a)*r*.79];
  });
  const plates = [];
  for (let i=0;i<7;i++) {
    const angle = i*TAU/7+rng.range(-.18,.18), spread = rng.range(.24,.45);
    const inner = radius*rng.range(.16,.23), outer = radius*rng.range(.42,.63);
    const contours = [[-spread*.83,inner,.24],[-spread,outer*.75,.68],[-spread*.56,outer,1],
      [spread*.43,outer*.93,.98],[spread,outer*.71,.57],[spread*.49,inner*.89,.2]];
    const corners = contours.map(([offset,distance,lift])=>{
      const heading = angle+offset;
      return [Math.cos(heading)*distance,Math.sin(heading)*distance,lift];
    });
    plates.push({corners, height:scale*rng.range(13,24), depth:scale*rng.range(4.1,8.2), delay:rng.range(0,.045)});
  }
  plates.sort((a,b)=>a.corners[2][1]-b.corners[2][1]);
  return {cracks,stones,spikes,rim,plates};
}

function drawWarning(p, cast, project, reduced) {
  const {innerRadius,radius,impactAt,scale} = cast.profile;
  const fade = seg(cast.age,0,.09);
  const urgency = seg(cast.age,impactAt*.52,impactAt);
  const pulse = .86+.14*Math.sin(cast.age*(reduced ? 13 : 24));
  for (const r of [innerRadius,radius]) {
    const inner = r===innerRadius;
    const count = inner ? 34 : 56;
    for (let i=0;i<count;i++) {
      const a = i*TAU/count;
      const from = circlePoint(cast,project,a,r), to = circlePoint(cast,project,a+TAU/count*(inner ? .94 : .78),r);
      const alpha = fade*pulse*((inner ? .73 : .58)+.23*urgency);
      p.line(...from,...to,inner && urgency>.72 ? WARN[3] : WARN[2],alpha);
      if (inner) {
        const edge = circlePoint(cast,project,a,r-2*scale);
        p.line(...edge,...from,WARN[1],alpha);
      } else if (i%7===0) {
        p.line(...circlePoint(cast,project,a,r-5*scale),...from,WARN[3],alpha);
      }
    }
  }
  const [x,y] = point(cast,project);
  const center = 4+6*urgency;
  for (const sign of [-1,1]) {
    p.line(x+sign*2,y,x+sign*center,y,WARN[3],fade);
    p.line(x,y+sign*2,x,y+sign*center,WARN[3],fade);
  }
  p.glow(x,y,innerRadius*.78,WARN[2],.42*fade*pulse*urgency);
}

function drawSkySeal(p, cast, project, reduced) {
  const {fallAt,impactAt,height,scale,intensity} = cast.profile;
  const fade = seg(cast.age,fallAt*.46,fallAt)*(1-seg(cast.age,fallAt+.08,impactAt));
  if (fade<=0) return;
  const [x,y] = point(cast,project,0,0,height*.63);
  const r = (12+22*ease.outCubic(seg(cast.age,fallAt*.46,fallAt+.15)))*scale;
  p.ellipseRing(x,y,r,r*.29,1.9*scale,ASH,fade);
  p.ellipseRing(x,y,r*.67,r*.20,1.4*scale,GOLD[3],fade*.83);
  for (let i=0;i<8;i++) {
    const a = i*TAU/8+cast.age*1.9, dx = Math.cos(a), dy = Math.sin(a)*.29;
    p.line(x+dx*r*.83,y+dy*r*.83,x+dx*r*1.08,y+dy*r*1.08,i%2 ? SILVER : GOLD[5],fade*.82);
  }
  if (!reduced) {
    p.glow(x,y,r,GOLD[4],.27*fade*intensity);
    p.glowLine(x,y-12*scale,x,y+21*scale,8*scale,GOLD[6],.28*fade);
  }
}

function altitude(age, profile) {
  const fall = seg(age,profile.fallAt,profile.impactAt);
  return profile.height*(1-fall**1.88);
}

// Lấy vị trí lưỡi tại lúc hạt tách ra để hạt còn lơ lửng khi kiếm tiếp tục rơi.
const fallingMoteLife = .26;
function drawSwordMotes(p, cast, project, reduced) {
  const {age,profile,seed} = cast;
  const {fallAt,impactAt,scale} = profile;
  const duration = age-fallAt;
  if (duration<=0) return;
  const [x,y] = point(cast,project);
  const landed = age-impactAt;
  const birthFade = 1-seg(landed,.29,.77);
  const strikeLift = Math.exp(-Math.max(landed,0)/.20);
  const rate = reduced ? 2 : 1;
  for (const tip of [true,false]) {
    const interval = rate*(tip ? .032 : .023);
    const last = Math.floor(duration/interval);
    const first = Math.max(0,Math.ceil((duration-.54)/interval));
    for (let i=first;i<=last;i++) {
      const born = fallAt+i*interval;
      const rng = new Rng(seed+Math.imul(i+1,7919)+(tip ? 155 : 643));
      const inAir = born<impactAt;
      const life = inAir ? rng.range(.14,fallingMoteLife) : rng.range(.26,.54);
      const t = (age-born)/life;
      if (t>=1) continue;
      const sourceY = inAir ? y-altitude(born,profile) : y;
      const side = i%2===0 ? 1 : -1;
      const rise = rng.range(tip ? 28 : 19,tip ? 59 : 42)*t;
      const drift = (tip ? 1.6 : rng.range(6,10)) + rng.range(9,26)*t;
      const px = x+side*(drift+3*Math.sin(t*Math.PI))*scale;
      const py = sourceY-(rise+(tip ? 0 : rng.range(24,94)))*scale;
      const fade = seg(t,0,.085)*(1-t)**.85;
      const heat = inAir ? .75+.25*seg(born,fallAt,impactAt) : .86+.14*strikeLift;
      const alpha = fade*heat*birthFade;
      const color = tip ? GOLD[5] : SPIRIT[1];
      const core = t<.72 ? (tip ? GOLD[6] : SPIRIT[2]) : color;
      if (!reduced) p.glow(px,py,(tip ? 5.5 : 4.9)*scale,color,alpha*.93);
      p.line(px-side*scale,py+2.1*scale,px,py,tip ? EMBER : SPIRIT[0],alpha*.91);
      p.dot(px,py,core,alpha);
      if (i%2===0 && !reduced) {
        p.dot(px,py-scale,core,alpha*.86);
        if (t<.38) p.dot(px+side*scale,py-scale,WHITE,alpha*.91);
      }
    }
  }
}

// Vệt bụi tro và tàn lửa kéo ngược dọc đường rơi, tách khỏi mặt thép.
const wakeCurve = [[0,0],[.06,4],[.16,9],[.31,12.5],[.54,14],[.78,12],[1,7]];
const wakeFadeTime = .09;

function drawMeteorWake(p, x, y, scale, speed, alpha, reduced, settle=0) {
  const length = (88+101*speed)*scale*(1-.57*settle);
  const width = (2+1.6*speed)*scale;
  for (const side of reduced ? [-1] : [-1,1]) {
    const stretch = side<0 ? 1 : .79;
    const strength = alpha*(side<0 ? 1 : .56);
    for (let i=1;i<wakeCurve.length;i++) {
      const [u,offset] = wakeCurve[i-1], [v,nextOffset] = wakeCurve[i];
      const fromX = x+side*offset*scale, fromY = y-u*length*stretch;
      const toX = x+side*nextOffset*scale, toY = y-v*length*stretch;
      const opacity = t=>strength*(1-u-(v-u)*t)**1.65;
      if (!reduced) p.beam(fromX,fromY,toX,toY,(9-6*u)*scale*stretch,ASH,t=>.25*opacity(t));
      p.beam(fromX,fromY,toX,toY,width*(1-.8*u)*stretch,
        (t,edge)=>edge<.38 && u<.16 ? GOLD[6] : u<.54 ? EMBER : ASH,opacity);
      if (!reduced && u<.54) p.glowLine(fromX,fromY,toX,toY,4.8*scale,GOLD[4],opacity(.5)*.30);
    }
  }
}

function drawFalling(p, cast, project, reduced) {
  const {fallAt,impactAt,scale,intensity} = cast.profile;
  if (cast.age<fallAt) return;
  const t = seg(cast.age,fallAt,impactAt);
  const [x,y] = point(cast,project,0,0,altitude(cast.age,cast.profile));
  const fade = seg(t,0,.17);
  const speed = t**.88;
  const bright = fade*Math.min(1,.31+.69*speed*intensity);
  drawMeteorWake(p,x,y,scale,speed,bright,reduced);
  if (!reduced) {
    const rng = new Rng(cast.seed+55);
    for (let i=0;i<14;i++) {
      const side = rng.range(13,27)*scale*(i%2 ? -1 : 1);
      const phase = (rng.next()+speed*2.3)%1;
      const sy = y-(21+phase*(92+44*speed))*scale;
      const len = (5+16*speed)*(1-phase)*scale;
      p.line(x+side,sy,x+side*.89,sy-len,i%3 ? EMBER : SILVER,bright*(1-phase)*.72);
    }
  }
  drawFallenStarSword(p,x,y,scale,fade,.18+.82*speed,reduced);
}

function drawCracks(p, cast, project, terrain, elapsed, fade, reduced) {
  const {scale,impactAt,shockAt,intensity} = cast.profile;
  const heat = (1-seg(elapsed,0,.60))*fade;
  for (const {points,width,born=0} of terrain.cracks) {
    if (reduced && born>0) continue;
    const draw = ease.outCubic(seg(elapsed,born*.23,(shockAt-impactAt)*1.45+born*.28))*(points.length-1);
    for (let j=0;j<Math.ceil(draw);j++) {
      const [ax,ay] = points[j], [bx,by] = points[j+1];
      const u = Math.min(1,draw-j), thickness = Math.max(1,width*(1-j/points.length*.65)*(j===0 && born===0 ? 1.5 : 1));
      const a = point(cast,project,ax,ay), b = point(cast,project,ax+(bx-ax)*u,ay+(by-ay)*u);
      p.beam(...a,...b,thickness+3.5*scale,EARTH[2],fade*.85);
      p.beam(...a,...b,thickness+1.5*scale,EARTH[1],fade*.97);
      p.beam(...a,...b,thickness,EARTH[0],fade);
      p.line(a[0],a[1]-1,b[0],b[1]-1,GOLD[3],heat*.73);
      if (heat>.38) p.line(...a,...b,GOLD[5],heat*.63);
      if (!reduced && heat>.15) p.glowLine(...a,...b,3.6*scale,GOLD[4],heat*.44*intensity);
    }
  }
}

function drawGroundShock(p, cast, project, elapsed, reduced) {
  const {innerRadius,radius,impactAt,shockAt,scale,intensity} = cast.profile;
  const arrival = shockAt-impactAt;
  const spread = seg(elapsed,0,arrival);
  const settle = seg(elapsed,arrival,arrival+.28);
  const r = innerRadius*.27+(radius-innerRadius*.27)*ease.outCubic(spread)+radius*.17*ease.outCubic(settle);
  const fade = (1-settle)**1.5;
  if (fade<=0) return;
  const count = reduced ? 32 : 54;
  const width = Math.max(1,4.2*scale*fade);
  for (let i=0;i<count;i++) {
    if (settle>.38 && i%7===5) continue;
    const a = i*TAU/count, b = a+TAU/count*(.99-.37*settle);
    const [x,y] = circlePoint(cast,project,a,r), [nx,ny] = circlePoint(cast,project,b,r);
    p.beam(x,y,nx,ny,width,(u,v)=>v<.41 && settle<.33 ? GOLD[6] : GOLD[4],fade);
    if (i%3===0) p.line(...circlePoint(cast,project,a,r+2.8*scale),
      ...circlePoint(cast,project,b,r+2.8*scale),EMBER,fade*.7);
    if (!reduced && i%2===0) p.glowLine(x,y,nx,ny,4.8*scale,GOLD[5],fade*.49*intensity);
  }
}

function drawCrater(p, cast, project, rim, elapsed, fade) {
  const {scale} = cast.profile;
  const grow = .35+.65*ease.outCubic(seg(elapsed,0,.13));
  const outline = (size, z) => rim.map(([x,y])=>point(cast,project,x*grow*size,y*grow*size,z));
  p.poly(outline(1.16,-2*scale),EARTH[2],fade*.87);
  p.poly(outline(1,-1*scale),EARTH[1],fade*.96);
  p.poly(outline(.82,-2.4*scale),EARTH[0],fade);
  const rimPoints = outline(1.10,-2.5*scale);
  const [,groundY] = point(cast,project);
  for (let i=0;i<rimPoints.length;i+=2) {
    const a = rimPoints[i], b = rimPoints[i+1];
    if (a[1]>groundY) p.line(...a,...b,EARTH[3],fade*.77);
  }
}

function drawGroundPlates(p, cast, project, plates, elapsed, fade, reduced) {
  const ageFade = 1-seg(elapsed,.44,1.14);
  if (ageFade<=0) return;
  for (const {corners,height,depth,delay} of plates) {
    const age = elapsed-delay;
    if (age<=0) continue;
    const opened = ease.outCubic(seg(age,0,.13));
    const lift = height*opened*(1-.89*ease.inCubic(seg(age,.13,.47)));
    const fill = fade*ageFade*seg(age,0,.075);
    const top = corners.map(([x,y,tilt])=>point(cast,project,x,y,lift*tilt));
    const lower = top.map(([x,y])=>[x,y+depth*opened]);
    p.poly(corners.map(([x,y])=>point(cast,project,x+2+lift*.29,y+3+lift*.22)),EARTH[0],
      fill*(reduced ? .28 : .59));
    for (let i=0;i<top.length;i++) {
      const j = (i+1)%top.length;
      if (top[j][0]>top[i][0]) continue;
      p.poly([top[i],top[j],lower[j],lower[i]],i%2 ? EARTH[0] : EARTH[1],fill);
      p.line(...lower[i],...lower[j],EARTH[2],fill*.64);
    }
    p.poly(top,EARTH[2],fill*.97);
    p.poly([top[0],top[1],top[2],top[3],top[5]],EARTH[3],fill*.76);
    const [a,b,c] = [top[1],top[2],top[3]];
    p.line(...a,...b,EARTH[3],fill*.90);
    p.line(...b,...c,GOLD[5],fill*.79*(1-seg(elapsed,.09,.33)));
  }
}

function drawTerrain(p, cast, project, terrain, reduced) {
  const {impactAt,life,radius,intensity} = cast.profile;
  const elapsed = cast.age-impactAt;
  const fade = 1-seg(elapsed,(life-impactAt)*.39,life-impactAt);
  const [x,y] = point(cast,project);
  p.glow(x,y,radius*.64,GOLD[4],Math.exp(-elapsed/.18)*.31*intensity);
  drawCrater(p,cast,project,terrain.rim,elapsed,fade);
  drawCracks(p,cast,project,terrain,elapsed,fade,reduced);
  drawGroundPlates(p,cast,project,terrain.plates,elapsed,fade,reduced);
  drawGroundShock(p,cast,project,elapsed,reduced);
}

function drawThrownStones(p, cast, project, terrain, elapsed, reduced) {
  const {scale} = cast.profile;
  for (let i=0;i<terrain.stones.length;i+=reduced ? 2 : 1) {
    const rock = terrain.stones[i], age = elapsed-rock.delay;
    if (age<0 || age>rock.life) continue;
    const u = age/rock.life, travel = rock.radius+rock.speed*rock.life*(u-u*u*.37);
    const h = 4*rock.height*u*(1-u);
    const [x,y] = circlePoint(cast,project,rock.angle,travel,h);
    const k = rock.size*(1-u*.42), fade = 1-seg(u,.59,1);
    p.place(x,y,false,rock.angle+rock.spin*age);
    p.poly([[-k,-k*.5],[k*.27,-k*.72],[k,-k*.22],[k*.6,k*.58],[-k*.45,k*.5]],
      rock.shade%2 ? EARTH[1] : DUST[0],fade);
    p.poly([[-k,-k*.5],[k*.27,-k*.72],[k,-k*.22],[-k*.03,k*.05]],
      rock.shade%2 ? EARTH[3] : DUST[2],fade);
    if (u<.42) p.line(-k,-k*.48,k*.27,-k*.68,GOLD[5],fade*(1-u/.42));
    p.place(0,0);
    if (!reduced) {
      const [sx,sy] = circlePoint(cast,project,rock.angle,travel);
      p.ellipseRing(sx,sy,k*1.13,k*.43,k,EARTH[0],fade*.28);
    }
  }
}

function drawImpact(p, cast, project, terrain, reduced) {
  const {scale,impactAt,life,radius,intensity} = cast.profile;
  const elapsed = cast.age-impactAt, length = life-impactAt;
  const pop = Math.exp(-elapsed/.067);
  const swordFade = 1-seg(elapsed,length*.39,length*.88);
  const [x,y] = point(cast,project);
  const sink = 9*scale*ease.outCubic(seg(elapsed,0,.09));
  const settle = seg(elapsed,0,wakeFadeTime);
  const wakeAlpha = (1-settle)**2.4;
  if (wakeAlpha>0) drawMeteorWake(p,x,y,scale,1,wakeAlpha,reduced,settle);
  if (swordFade>0) {
    const wobble = Math.sin(elapsed*71)*.044*(1-seg(elapsed,0,.19));
    drawFallenStarSword(p,x,y+sink,scale,swordFade,.16+.84*pop,reduced,wobble);
  }

  drawThrownStones(p,cast,project,terrain,elapsed,reduced);
  if (elapsed<.125) {
    const settle = seg(elapsed,.025,.125);
    p.fade = (1-settle)**1.4;
    star(p,x,y-3*scale,terrain.spikes,scale*(.63+.22*ease.outCubic(settle)),STRIKE_COLORS,.52);
    if (!reduced) {
      const span = radius*.65*pop;
      p.line(x-span,y-2*scale,x+span,y-2*scale,GOLD[5],u=>Math.sin(Math.PI*u)*pop);
    }
    p.fade = 1;
  }
  if (elapsed<.72) {
    sparks(p,cast.seed+15,reduced ? 11 : Math.round(33*intensity),x,y-4*scale,elapsed,{
      speed:[125*scale,360*scale],life:[.15,.55],gravity:316*scale,colors:GOLD
    });
    if (!reduced) dust(p,cast.seed+37,8,x,y,elapsed,radius*.6,.63);
  }
  p.glow(x,y-4*scale,radius*.58,GOLD[4],pop*.38*intensity);
  p.glow(x,y-4*scale,10*scale,GOLD[6],pop*.61);
}

// Keep the raster local to the strike. The tall buffer is only needed while descending.
export function createHeavenSwordFx(reducedEffects={}) {
  const terrainByCast = new WeakMap();
  const buffers = new Map();

  function draw(ctx, project=flatProjection, layer, casts) {
    if (!casts.length) return;
    const reduced = Boolean(reducedEffects.matches), view=canvasViewport(ctx);
    const back = layer==='back';
    for (const cast of casts) {
      const {profile,age} = cast;
      if (age>=profile.life || (!back && age<profile.fallAt*.46)) continue;
      const falling = age<profile.impactAt;
      const [x,y] = point(cast,project);
      const pad = Math.ceil(profile.radius*1.56+28*profile.scale);
      const tracksFall = age < profile.impactAt+fallingMoteLife;
      const overhead = back ? pad : Math.ceil((tracksFall ? profile.height : 0)+200*profile.scale);
      if (outsideViewport(view,x,y,pad,overhead)) continue;
      const kind = back ? 'ground' : tracksFall ? 'sky' : 'impact';
      const w = 2*pad+1, h = pad+overhead+1;
      let buffer = buffers.get(kind);
      if (!buffer || buffer.frame.w!==w || buffer.frame.h!==h) {
        const frame = createFrame(w,h);
        buffer = {frame,painter:new Painter(frame),blit:createCompositor()};
        buffers.set(kind,buffer);
      }
      const {frame,painter,blit} = buffer;
      frame.ox = Math.floor(x)-pad;
      frame.oy = Math.floor(y)-overhead;
      frame.color.fill(0);
      frame.light.fill(0);
      const p = painter.reset();
      if (falling) {
        if (back) drawWarning(p,cast,project,reduced);
        else {
          drawSkySeal(p,cast,project,reduced);
          drawFalling(p,cast,project,reduced);
        }
      } else {
        let terrain = terrainByCast.get(cast);
        if (!terrain) {
          terrain = makeTerrain(cast);
          terrainByCast.set(cast,terrain);
        }
        if (back) drawTerrain(p,cast,project,terrain,reduced);
        else drawImpact(p,cast,project,terrain,reduced);
      }
      if (!back) drawSwordMotes(p,cast,project,reduced);
      blit(ctx,frame,reduced ? .52 : 1);
    }
  }

  return {draw};
}
