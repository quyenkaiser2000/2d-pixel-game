import {Painter, Rng, TAU, WHITE, canvasViewport, outsideViewport, createCompositor, createFrame, ease, hex, seg, clearFrame, resizeFrame} from './pixel-fx/painter.js';
import {GOLD, WARN, dust, sparks, spikesFor, star} from './pixel-fx/sword-art.js';
import {drawFallenStarSword} from './fallen-star-sword-art.js';

const flatProjection = (x,y,z=0) => [x,y-z];
// Đá núi lửa sẫm và dung nham: từ nguội tới nóng trắng.
const ROCK = ['#120f18','#282430','#454050','#777084'].map(hex);
const LAVA = ['#3a0d0c','#8c2212','#dd4a1a','#ff8f2e','#ffd56a','#fff6d2'].map(hex);
const STORM = ['#15131f','#262335','#3d3850','#5c5470'].map(hex);
const swordSize = 1.16, cloudLift = .76, stormTail = .26;
const ASH = hex('#52646a'), EMBER = hex('#cb7950');
const SPIRIT = [hex('#548c89'), hex('#9ad9cc'), hex('#e0fff1')];

function point(cast, project, x=0, y=0, z=0) {
  // Mọi khoảng cách trên mặt đất dẹt theo góc nhìn của sàn, khớp vùng trúng đòn.
  return project(cast.x+x,cast.y+y*(cast.profile.tilt ?? 1),z);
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
    const segments = 7+Math.floor(rng.range(0,3));
    const points = [[0,0]];
    for (let j=1;j<=segments;j++) {
      const r = j/segments*reach, a = heading+rng.range(-.2,.2)*(1.25-.6*r/reach);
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
    return [Math.cos(a)*r,Math.sin(a)*r];
  });
  // Vách đá nhọn trồi quanh hố, nghiêng ra ngoài; hàng sau vẽ trước, hàng trước che chân kiếm.
  const spires = Array.from({length:9},(_,i)=>({
    angle:i*TAU/9+rng.range(-.2,.2), radius:radius*rng.range(.40,.74), height:scale*rng.range(13,40),
    width:scale*rng.range(5.5,10), delay:rng.range(0,.07), lean:scale*rng.range(6,15)
  })).sort((a,b)=>Math.sin(a.angle)*a.radius-Math.sin(b.angle)*b.radius);
  // Cột lửa phun lên khi sóng chấn động quét tới vành ngoài.
  const geysers = Array.from({length:14},(_,i)=>({
    angle:i*TAU/14+rng.range(-.14,.14), radius:radius*(i%3===1 ? rng.range(.45,.6) : rng.range(.82,.97)),
    height:scale*rng.range(26,52), width:scale*rng.range(4,7.5), delay:rng.range(0,.09), life:rng.range(.34,.52), phase:rng.range(0,TAU)
  }));
  const embers = Array.from({length:Math.round(34*intensity)},()=>({
    angle:rng.range(0,TAU), radius:radius*Math.sqrt(rng.next())*.95, rise:scale*rng.range(34,96),
    sway:rng.range(2,7), delay:rng.range(.04,.62), life:rng.range(.45,.9), phase:rng.range(0,TAU)
  }));
  return {cracks,stones,spikes,rim,spires,geysers,embers};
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

// Ngọn lửa pixel: lõi trắng vàng, rìa đỏ sẫm, uốn theo thời gian. Dùng cho cột lửa và đuôi kiếm rơi.
function flame(p, x, y, height, width, time, phase, alpha) {
  if (height<2 || width<1 || alpha<=0) return;
  const reach = width*1.7;
  p.shade(x-reach,y-height,x+reach,y+1,(px,py,o)=>{
    const u = (y-py)/height;
    if (u<0 || u>1) return;
    const half = width*(1-u)**.62*(1+.17*Math.sin(u*10-time*23+phase))*Math.min(1,.25+Math.sqrt(u*6));
    const d = Math.abs(px-x-width*.6*u*Math.sin(u*6.5-time*15+phase))/half;
    if (!(d<1)) return;
    const heat = (1-d)*(1.12-.78*u);
    o.c = heat>.72 ? LAVA[5] : heat>.48 ? LAVA[4] : heat>.29 ? LAVA[3] : heat>.13 ? LAVA[2] : LAVA[1];
    o.a = alpha*Math.min(1,1.35-u*1.05);
  });
}

function skyFade({age,profile}) {
  return seg(age,.03,.30)*(1-seg(age,profile.impactAt+.02,profile.impactAt+stormTail));
}

// Mây giông xoáy mở ra trên đầu mục tiêu, lòng mây rực lửa rồi thả kiếm xuống.
function drawStorm(p, cast, project, reduced) {
  const {age,seed,profile} = cast, {impactAt,height,scale,intensity} = profile;
  const fade = skyFade(cast);
  if (fade<=0) return;
  const [x,y] = point(cast,project,0,0,height*cloudLift);
  const [,groundY] = point(cast,project);
  const open = ease.outCubic(seg(age,.03,.42)), rx = (20+47*open)*scale, ry = rx*.29;
  const burst = Math.exp(-Math.max(0,age-impactAt)/.12)*seg(age,impactAt-.12,impactAt);
  // Vành mây cuộn: cụm xa tối, cụm gần có bụng ửng lửa.
  for (let i=0;i<15;i++) {
    const a = i*TAU/15+age*.8, wide = .9+.16*Math.sin(i*2.7), near = Math.sin(a);
    const cx = x+Math.cos(a)*rx*wide, cy = y+near*ry*wide, puff = (8+3*(i%3))*scale*open;
    p.ellipse(cx,cy,puff*1.35,puff*.78,(d,angle)=>near>-.2 && angle>.4 && angle<2.7 && d>.6 ? LAVA[1]
      : STORM[angle<-.5 && angle>-2.6 && d>.45 ? 3 : i%2 ? 1 : 2],fade);
  }
  // Lòng xoáy tối, chỉ các cánh xoáy rực lửa.
  p.ellipse(x,y,rx*.9,ry*.9,(d,angle)=>{
    const arm = Math.sin(3*angle+d*9-age*9);
    if (d<.2) return STORM[0];
    if (arm>.78 && d<.8) return LAVA[d<.45 ? 4 : 3];
    if (arm>.45) return LAVA[d<.7 ? 2 : 1];
    return STORM[arm<-.5 ? 0 : 1];
  },fade);
  if (reduced) return;
  p.glow(x,y+3*scale,rx*.6,LAVA[2],.5*fade*intensity);
  // Cột sáng báo chỗ kiếm sắp rơi, sáng dần tới lúc chạm đất.
  const beam = seg(age,.16,impactAt)*(1-seg(age,impactAt,impactAt+.16));
  p.glowLine(x,y,x,groundY,(7+9*beam)*scale,LAVA[3],(.13+.36*beam)*fade+burst*.35);
  // Chớp giật dưới bụng mây, mỗi nhịp một đường khác.
  const beat = Math.floor(age/.085), rng = new Rng(seed+beat*977);
  if (age<impactAt+.1 && rng.next()<.62) {
    const side = beat%2 ? 1 : -1;
    let px = x+side*rng.range(.35,.85)*rx, py = y+ry*.5;
    for (let i=0;i<5;i++) {
      const nx = px+rng.range(-11,11)*scale, ny = py+rng.range(9,17)*scale;
      p.line(px,py,nx,ny,i<3 ? WHITE : LAVA[4],fade);
      p.glowLine(px,py,nx,ny,5*scale,LAVA[4],.45*fade);
      px = nx; py = ny;
    }
  }
}

function altitude(age, profile) {
  const fall = seg(age,profile.fallAt,profile.impactAt);
  return profile.height*cloudLift*(1-fall**1.88);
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

// Kiếm lao xuống trong một vệt lửa sao băng, càng gần đất lửa càng dài.
function drawFireTrail(p, x, y, scale, speed, time, seed, alpha, reduced, room) {
  const length = Math.min(room,(70+135*speed)*scale), width = (9+13*speed)*scale;
  flame(p,x,y-4*scale,length,width,time,seed%7,alpha);
  if (reduced) return;
  for (const side of [-1,1]) flame(p,x+side*11*scale,y-22*scale,length*.72,width*.52,time*1.13,side*2+seed%5,alpha*.92);
  p.glowLine(x,y,x,y-length*.8,(15+9*speed)*scale,LAVA[2],.5*alpha);
}

function drawFalling(p, cast, project, reduced) {
  const {fallAt,impactAt,scale} = cast.profile;
  if (cast.age<fallAt) return;
  const t = seg(cast.age,fallAt,impactAt);
  const [x,y] = point(cast,project,0,0,altitude(cast.age,cast.profile));
  const fade = seg(t,0,.17), speed = t**.88;
  // Kiếm chui ra từ lòng mây: phần còn ở trên mây chưa hiện.
  const [,cloudY] = point(cast,project,0,0,cast.profile.height*cloudLift);
  drawFireTrail(p,x,y,scale,speed,cast.age,cast.seed,fade,reduced,y-cloudY);
  drawFallenStarSword(p,x,y,scale*swordSize,fade,.5+.5*speed,reduced,0,cloudY-2*scale);
}

// Khe nứt đá sẫm, lòng là dung nham: trắng vàng lúc vỡ rồi nguội dần thành đỏ.
function lavaColor(cool) {
  return LAVA[cool<.12 ? 5 : cool<.34 ? 4 : cool<.60 ? 3 : cool<.86 ? 2 : 1];
}

function drawCracks(p, cast, project, terrain, elapsed, fade, reduced) {
  const {scale,impactAt,shockAt,life,intensity} = cast.profile;
  const cool = seg(elapsed,0,(life-impactAt)*.92);
  for (const {points,width,born=0} of terrain.cracks) {
    if (reduced && born>0) continue;
    const draw = ease.outCubic(seg(elapsed,born*.23,(shockAt-impactAt)*1.45+born*.28))*(points.length-1);
    for (let j=0;j<Math.ceil(draw);j++) {
      const [ax,ay] = points[j], [bx,by] = points[j+1], along = j/points.length;
      const u = Math.min(1,draw-j), thickness = Math.max(1,width*1.15*(1-along)**1.15);
      const a = point(cast,project,ax,ay), b = point(cast,project,ax+(bx-ax)*u,ay+(by-ay)*u);
      p.beam(...a,...b,thickness+1.8*scale,ROCK[0],fade);
      const flow = .10*Math.sin(elapsed*11-j*1.7), hot = lavaColor(Math.max(0,cool+along*.24+flow));
      p.beam(...a,...b,thickness,(t,edge)=>edge>.7 && thickness>2 ? LAVA[1] : hot,fade);
      if (thickness>2.4) p.line(...a,...b,lavaColor(Math.max(0,cool+along*.2-.2+flow)),fade);
      if (!reduced && born===0 && cool<.7) p.glowLine(...a,...b,6*scale,LAVA[2],(1-cool)*.6*fade*intensity);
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
  const width = Math.max(1,5.6*scale*fade);
  for (let i=0;i<count;i++) {
    if (settle>.38 && i%7===5) continue;
    const a = i*TAU/count, b = a+TAU/count*(.99-.37*settle);
    const [x,y] = circlePoint(cast,project,a,r), [nx,ny] = circlePoint(cast,project,b,r);
    p.beam(x,y,nx,ny,width,(u,v)=>v<.41 && settle<.5 ? LAVA[5] : v<.75 ? LAVA[4] : LAVA[3],fade);
    if (i%3===0) p.line(...circlePoint(cast,project,a,r+2.8*scale),
      ...circlePoint(cast,project,b,r+2.8*scale),LAVA[2],fade*.8);
    if (!reduced && i%2===0) p.glowLine(x,y,nx,ny,7*scale,LAVA[3],fade*.55*intensity);
  }
}

// Đất cháy sém loang ra dưới các khe nứt, để vết nứt nằm trong nền chứ không nổi như que.
function drawScorch(p, cast, project, elapsed, fade) {
  const {radius,impactAt,shockAt} = cast.profile;
  const [x,y] = point(cast,project), r = radius*(.3+.72*ease.outCubic(seg(elapsed,0,(shockAt-impactAt)*1.3)));
  const wave = cast.seed%6;
  const tilt = cast.profile.tilt ?? 1;
  p.shade(x-r,y-r*tilt,x+r,y+r*tilt,(px,py,o)=>{
    const dx = px-x, dy = (py-y)/tilt, d = Math.sqrt(dx*dx+dy*dy)/r;
    const edge = 1-d+.09*Math.sin(dx*.21+wave)+.09*Math.sin(dy*.24-wave);
    if (edge<=0) return;
    o.c = edge>.5 ? ROCK[0] : ROCK[1];
    o.a = fade*Math.min(.86,edge*1.7);
  });
}

function drawCrater(p, cast, project, rim, elapsed, fade) {
  const {scale,impactAt,life} = cast.profile;
  const grow = .35+.65*ease.outCubic(seg(elapsed,0,.13)), cool = seg(elapsed,0,(life-impactAt)*.95);
  const outline = (size, z) => rim.map(([x,y])=>point(cast,project,x*grow*size,y*grow*size,z));
  p.poly(outline(1.22,-2*scale),ROCK[0],fade);
  p.poly(outline(1.08,-1*scale),ROCK[2],fade);
  p.poly(outline(.93,-2*scale),LAVA[1],fade);
  p.poly(outline(.78,-2.4*scale),lavaColor(cool+.30),fade);
  p.poly(outline(.46,-2.4*scale),lavaColor(cool*.8),fade);
}

// front chọn nửa trước hay nửa sau của trận, để vách đá và cột lửa che đúng thân kiếm.
function drawSpires(p, cast, project, spires, elapsed, front) {
  const {life,impactAt,scale} = cast.profile;
  const sink = ease.inCubic(seg(elapsed,(life-impactAt)*.52,(life-impactAt)*.92)), heat = 1-seg(elapsed,.1,.8);
  if (sink>=1) return;
  for (const {angle,radius,height,width,delay,lean} of spires) {
    if ((Math.sin(angle)>0)!==front) continue;
    const up = ease.outBack(seg(elapsed,delay,delay+.17))*(1-sink);
    if (up<=.04) continue;
    const [x,y] = circlePoint(cast,project,angle,radius), h = height*up, out = Math.cos(angle)*lean*up;
    const tip = [x+out,y-h], left = [x-width,y+1], right = [x+width,y], foot = [x-width*.1,y+3*scale];
    p.poly([[tip[0]-1,tip[1]-1],[left[0]-1.4,left[1]],[foot[0],foot[1]+1.4],[right[0]+1.4,right[1]]],ROCK[0]);
    p.poly([tip,left,foot],ROCK[3]);
    p.poly([tip,foot,right],ROCK[1]);
    p.poly([[tip[0]-width*.12,tip[1]+h*.22],[left[0]+width*.32,left[1]-1],[foot[0],foot[1]-1]],ROCK[2]);
    if (heat>0) {
      p.line(...left,...foot,LAVA[4],heat);
      p.line(...foot,...right,LAVA[3],heat);
      p.line(foot[0],foot[1]-1,x+out*.4,y-h*.45,LAVA[3],heat*.9);
      p.glow(x,y,width*1.7,LAVA[2],heat*.45);
    }
  }
}

function drawGeysers(p, cast, project, geysers, elapsed, front, reduced) {
  const {impactAt,shockAt} = cast.profile;
  const since = elapsed-(shockAt-impactAt)*.8;
  if (since<0 || since>.66) return;
  for (let i=0;i<geysers.length;i+=reduced ? 2 : 1) {
    const {angle,radius,height,width,delay,life,phase} = geysers[i];
    if ((Math.sin(angle)>0)!==front) continue;
    const t = (since-delay)/life;
    if (t<=0 || t>=1) continue;
    const [x,y] = circlePoint(cast,project,angle,radius), rise = ease.outCubic(seg(t,0,.32));
    flame(p,x,y+2,height*rise*(1-.35*t),width*(1-.45*t),elapsed,phase,1-seg(t,.5,1));
    if (!reduced) p.glow(x,y-height*rise*.3,width*2.6,LAVA[2],(1-t)*.5);
  }
}

function drawTerrain(p, cast, project, terrain, reduced) {
  const {impactAt,life,radius,intensity} = cast.profile;
  const elapsed = cast.age-impactAt;
  const fade = 1-seg(elapsed,(life-impactAt)*.62,life-impactAt);
  const [x,y] = point(cast,project);
  const heat = Math.exp(-elapsed/.24);
  if (heat>.03) p.glow(x,y,radius,LAVA[2],heat*.7*intensity);
  drawScorch(p,cast,project,elapsed,fade);
  drawCracks(p,cast,project,terrain,elapsed,fade,reduced);
  drawCrater(p,cast,project,terrain.rim,elapsed,fade);
  drawGroundShock(p,cast,project,elapsed,reduced);
  drawSpires(p,cast,project,terrain.spires,elapsed,false);
  drawGeysers(p,cast,project,terrain.geysers,elapsed,false,reduced);
}

function drawEmbers(p, cast, project, embers, elapsed, reduced) {
  for (let i=0;i<embers.length;i+=reduced ? 3 : 1) {
    const {angle,radius,rise,sway,delay,life,phase} = embers[i], t = (elapsed-delay)/life;
    if (t<=0 || t>=1) continue;
    const [x,y] = circlePoint(cast,project,angle,radius,rise*t), px = x+Math.sin(t*7+phase)*sway;
    const color = t<.3 ? LAVA[5] : t<.6 ? LAVA[4] : LAVA[3], alpha = 1-t*t;
    p.dot(px,y,color,alpha);
    if (i%2===0) p.dot(px,y+1,LAVA[2],alpha);
    if (!reduced) p.light(px,y,LAVA[3],alpha*.6);
  }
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
      ROCK[rock.shade%2],fade);
    p.poly([[-k,-k*.5],[k*.27,-k*.72],[k,-k*.22],[-k*.03,k*.05]],
      ROCK[rock.shade%2 ? 3 : 2],fade);
    if (u<.42) p.line(-k,-k*.48,k*.27,-k*.68,LAVA[4],fade*(1-u/.42));
    p.place(0,0);
    if (!reduced) {
      const [sx,sy] = circlePoint(cast,project,rock.angle,travel);
      p.ellipseRing(sx,sy,k*1.13,k*.43,k,ROCK[0],fade*.28);
    }
  }
}

function drawImpact(p, cast, project, terrain, reduced) {
  const {scale,impactAt,life,radius,intensity} = cast.profile;
  const elapsed = cast.age-impactAt, length = life-impactAt;
  const pop = Math.exp(-elapsed/.08);
  const swordFade = 1-seg(elapsed,length*.56,length*.93);
  const [x,y] = point(cast,project);
  const sink = 9*scale*ease.outCubic(seg(elapsed,0,.09));
  // Lửa bật ngược lên trời dọc thân kiếm rồi hạ nhanh.
  const blast = 1-seg(elapsed,.06,.46);
  if (blast>0) {
    const rise = ease.outCubic(seg(elapsed,0,.07));
    flame(p,x,y+3*scale,(190*rise*(.35+.65*blast))*scale,(12+15*blast)*scale,cast.age,1.3,blast);
    if (!reduced) p.glowLine(x,y,x,y-125*scale*rise,(12+10*blast)*scale,LAVA[3],.7*blast*intensity);
  }
  if (swordFade>0) {
    const wobble = Math.sin(elapsed*71)*.044*(1-seg(elapsed,0,.19));
    drawFallenStarSword(p,x,y+sink,scale*swordSize,swordFade,.35+.65*Math.exp(-elapsed/.42),reduced,wobble);
  }
  drawSpires(p,cast,project,terrain.spires,elapsed,true);
  drawGeysers(p,cast,project,terrain.geysers,elapsed,true,reduced);
  drawThrownStones(p,cast,project,terrain,elapsed,reduced);
  drawEmbers(p,cast,project,terrain.embers,elapsed,reduced);
  if (elapsed<.15) {
    const settle = seg(elapsed,.03,.15);
    p.fade = (1-settle)**1.4;
    star(p,x,y-3*scale,terrain.spikes,scale*(1.05+.35*ease.outCubic(settle)),[LAVA[2],LAVA[3],LAVA[5],WHITE],.52);
    p.fade = 1;
  }
  if (elapsed<.72) {
    sparks(p,cast.seed+15,reduced ? 11 : Math.round(40*intensity),x,y-4*scale,elapsed,{
      speed:[125*scale,390*scale],life:[.18,.62],gravity:316*scale,colors:LAVA
    });
    if (!reduced) dust(p,cast.seed+37,10,x,y,elapsed,radius*.8,.7);
  }
  if (pop>.02) p.glow(x,y-4*scale,radius*.95,LAVA[3],pop*.75*intensity);
  p.glow(x,y-4*scale,14*scale,LAVA[5],pop*.8);
}

// Sau mốc này khe nứt, vách đá và cột lửa trên nền đã yên.
const coolingAfter = .72;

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
      if (age>=profile.life || (!back && age<.03)) continue;
      const falling = age<profile.impactAt;
      const [x,y] = point(cast,project);
      const pad = Math.ceil(profile.radius*1.56+28*profile.scale);
      const tracksFall = age < profile.impactAt+stormTail;
      const overhead = back ? pad : Math.ceil((tracksFall ? profile.height : 0)+215*profile.scale);
      if (outsideViewport(view,x,y,pad,overhead)) continue;
      const kind = back ? 'ground' : tracksFall ? 'sky' : 'impact';
      const w = 2*pad+1, h = pad+overhead+1;
      let buffer = buffers.get(kind);
      if (!buffer) {
        const frame = createFrame(w,h);
        buffer = {frame,painter:new Painter(frame),blit:createCompositor()};
        buffers.set(kind,buffer);
      } else resizeFrame(buffer.frame,w,h);
      const {frame,painter,blit} = buffer;
      const ox = Math.floor(x)-pad, oy = Math.floor(y)-overhead;
      // Sau khi kiếm chạm đất, hình pixel không cần đổi theo từng khung của màn 144 Hz: các khung ở giữa dùng lại hình cũ.
      const rate = !back ? 40 : age>profile.impactAt+coolingAfter ? 15 : 30;
      const step = falling ? undefined : Math.floor((age-profile.impactAt)*rate);
      if (step!==undefined && buffer.cast===cast && buffer.step===step && frame.ox===ox && frame.oy===oy) {
        blit(ctx,frame,reduced ? .52 : 1);
        continue;
      }
      buffer.cast = cast;
      buffer.step = step;
      frame.ox = ox;
      frame.oy = oy;
      clearFrame(frame);
      const p = painter.reset();
      if (falling) {
        if (back) drawWarning(p,cast,project,reduced);
        else {
          drawStorm(p,cast,project,reduced);
          drawFalling(p,cast,project,reduced);
        }
      } else {
        let terrain = terrainByCast.get(cast);
        if (!terrain) {
          terrain = makeTerrain(cast);
          terrainByCast.set(cast,terrain);
        }
        if (back) drawTerrain(p,cast,project,terrain,reduced);
        else {
          if (tracksFall) drawStorm(p,cast,project,reduced);
          drawImpact(p,cast,project,terrain,reduced);
        }
      }
      if (!back) drawSwordMotes(p,cast,project,reduced);
      blit(ctx,frame,reduced ? .52 : 1);
    }
  }

  return {draw};
}
