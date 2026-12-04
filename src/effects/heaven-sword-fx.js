import {Painter, Rng, TAU, WHITE, createCompositor, createFrame, ease, hex, seg} from './pixel-fx/painter.js';
import {DUST, GOLD, JADE, WARN, dust, sparks, spikesFor, star} from './pixel-fx/sword-art.js';

const flatProjection = (x,y,z=0) => [x,y-z];
const EARTH = ['#211a24','#45303a','#725248','#bd8a62'].map(hex);
const STEEL = ['#0a2028','#1b3b43','#315259','#52706f','#73958d','#a8c4b6','#e4eee2'].map(hex);
const BRONZE = ['#382820','#65482f','#93734b','#bd9f69','#efdaa1'].map(hex);
const STRIKE_COLORS = [GOLD[3], GOLD[4], GOLD[6], WHITE];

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
  p.ellipseRing(x,y,r,r*.29,2.5*scale,JADE[5],fade);
  p.ellipseRing(x,y,r*.67,r*.20,1.4*scale,GOLD[4],fade*.83);
  for (let i=0;i<8;i++) {
    const a = i*TAU/8+cast.age*1.9, dx = Math.cos(a), dy = Math.sin(a)*.29;
    p.line(x+dx*r*.83,y+dy*r*.83,x+dx*r*1.08,y+dy*r*1.08,GOLD[5],fade*.82);
  }
  if (!reduced) {
    p.glow(x,y,r,JADE[5],.45*fade*intensity);
    p.glowLine(x,y-12*scale,x,y+21*scale,10*scale,JADE[6],.37*fade);
  }
}

function altitude(age, profile) {
  const fall = seg(age,profile.fallAt,profile.impactAt);
  return profile.height*(1-fall**1.88);
}

// Lưỡi thẳng, thon như phi kiếm, với các mặt vát riêng ở kích thước đại kiếm.
// Gốc ở mũi: ánh phản chiếu chạy trên mặt vát, không phủ kín thân kiếm.
function drawGreatSword(p, x, y, scale, alpha, reflection, strength, wobble=0) {
  p.place(x,y,false,wobble);
  const form = (vertices,color) => p.poly(vertices.map(([u,v])=>[u*scale,v*scale]),color,alpha);
  const line = (ax,ay,bx,by,color,opacity=1) => p.line(ax*scale,ay*scale,bx*scale,by*scale,color,alpha*opacity);

  form([[0,0],[-6,-13],[-9,-31],[-11,-91],[-9,-99],[9,-99],[11,-91],[9,-31],[6,-13]],STEEL[0]);
  form([[0,-2],[-8,-32],[-10,-91],[-8,-97],[0,-98]],STEEL[4]);
  form([[0,-2],[0,-98],[8,-97],[10,-91],[8,-32]],STEEL[2]);
  form([[0,-3],[-4,-32],[-5,-91],[-4,-97],[0,-98]],STEEL[5]);
  form([[0,-3],[5,-31],[6,-91],[4,-97],[0,-98]],STEEL[3]);
  form([[.9,-34],[1.2,-91],[3.6,-90],[2.8,-49]],STEEL[1]);
  line(3.7,-89,2.8,-52,STEEL[4],.82);
  line(-9,-88,-7.6,-33,STEEL[5]);
  line(-7.6,-33,0,-2,STEEL[6],.88);
  line(9,-89,7.6,-33,STEEL[3]);
  line(7.6,-33,0,-2,STEEL[4]);
  line(0,-92,0,-13,STEEL[6],.79);

  form([[-3.9,-102],[-4.5,-121],[-3,-125],[3,-125],[4.5,-121],[3.9,-102]],STEEL[0]);
  form([[-2.9,-103],[-3.4,-122],[2.7,-123],[2.9,-103]],hex('#2a3032'));
  for (let i=0;i<5;i++) line(-3.2,-107-i*3.1,2.8,-109-i*3.1,STEEL[3],.72);
  form([[-5,-124],[-3.5,-130],[2.5,-131],[5,-127],[3,-123],[-3,-123]],BRONZE[1]);
  line(-3,-129,2,-130,BRONZE[4],.9);
  form([[-15,-103],[-13,-107],[-7,-104],[7,-104],[13,-107],[15,-103],[11,-98],[-11,-98]],BRONZE[0]);
  form([[-13,-103],[-12,-106],[-6,-103],[6,-103],[12,-106],[13,-103],[9,-100],[-9,-100]],BRONZE[2]);
  line(-12,-105,-6,-102,BRONZE[4]);
  line(-6,-102,6,-102,BRONZE[3]);
  line(6,-102,12,-105,BRONZE[4],.81);
  form([[-3,-102],[0,-105],[3,-102],[0,-98]],BRONZE[4]);

  // Một vệt phản quang ngắn trượt xuống cạnh kiếm khi lao, rồi dịu dần khi đã cắm.
  const start = Math.max(-92,reflection-15), end = Math.min(-7,reflection+15);
  if (end > start && strength > 0) {
    const shine = t=>Math.max(0,1-Math.abs(start+(end-start)*t-reflection)/16)*strength;
    const edgeX = at=>at<-32 ? -8.1 : at*.23;
    p.line(edgeX(start)*scale,start*scale,edgeX(end)*scale,end*scale,WHITE,t=>alpha*shine(t));
    p.glowLine(edgeX(start)*scale,start*scale,edgeX(end)*scale,end*scale,3.8*scale,JADE[6],alpha*shine(.5)*.28);
  }
  p.place(0,0);
}

// Vệt ngọc bám mũi, tách ra ngoài mặt thép rồi thuôn dần như đuôi phi kiếm.
const wakeCurve = [[0,0],[.06,4],[.16,9],[.31,12.5],[.54,14],[.78,12],[1,7]];
const wakeFadeTime = .09;

function drawJadeWake(p, x, y, scale, speed, alpha, reduced, settle=0) {
  const length = (88+101*speed)*scale*(1-.57*settle);
  const width = (2.3+2.1*speed)*scale;
  for (const side of reduced ? [-1] : [-1,1]) {
    const stretch = side<0 ? 1 : .79;
    const strength = alpha*(side<0 ? 1 : .56);
    for (let i=1;i<wakeCurve.length;i++) {
      const [u,offset] = wakeCurve[i-1], [v,nextOffset] = wakeCurve[i];
      const fromX = x+side*offset*scale, fromY = y-u*length*stretch;
      const toX = x+side*nextOffset*scale, toY = y-v*length*stretch;
      const opacity = t=>strength*(1-u-(v-u)*t)**1.65;
      p.beam(fromX,fromY,toX,toY,width*(1-.8*u)*stretch,
        (t,edge)=>edge<.38 && u<.16 ? WHITE : u<.54 ? JADE[6] : JADE[5],opacity);
      if (!reduced && u<.54) p.glowLine(fromX,fromY,toX,toY,4.8*scale,JADE[5],opacity(.5)*.34);
    }
  }
}

function drawJadeTip(p, x, y, scale, alpha, reduced) {
  p.beam(x,y-6*scale,x,y+2*scale,2.8*scale,JADE[6],alpha);
  p.line(x,y-3*scale,x,y+scale,WHITE,alpha);
  if (!reduced) p.glow(x,y,7.5*scale,JADE[6],alpha*.66);
}

function drawFalling(p, cast, project, reduced) {
  const {fallAt,impactAt,scale,intensity} = cast.profile;
  if (cast.age<fallAt) return;
  const t = seg(cast.age,fallAt,impactAt);
  const [x,y] = point(cast,project,0,0,altitude(cast.age,cast.profile));
  const fade = seg(t,0,.17);
  const speed = t**.88;
  const bright = fade*Math.min(1,.31+.69*speed*intensity);
  drawJadeWake(p,x,y,scale,speed,bright,reduced);
  if (!reduced) {
    const rng = new Rng(cast.seed+55);
    for (let i=0;i<8;i++) {
      const side = rng.range(13,20)*scale*(i%2 ? -1 : 1);
      const phase = (rng.next()+speed*2.3)%1;
      const sy = y-(21+phase*(92+44*speed))*scale;
      const len = (5+16*speed)*(1-phase)*scale;
      p.line(x+side,sy,x+side*.89,sy-len,i%3 ? JADE[5] : JADE[6],bright*(1-phase)*.64);
    }
  }
  drawGreatSword(p,x,y,scale,fade,-92+79*speed,(reduced ? .51 : .92)*bright);
  drawJadeTip(p,x,y,scale,bright,reduced);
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
      ...circlePoint(cast,project,b,r+2.8*scale),JADE[6],fade*.7);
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
  if (wakeAlpha>0) drawJadeWake(p,x,y,scale,1,wakeAlpha,reduced,settle);
  if (swordFade>0) {
    const wobble = Math.sin(elapsed*71)*.044*(1-seg(elapsed,0,.19));
    drawGreatSword(p,x,y+sink,scale,swordFade,-20-29*seg(elapsed,0,.22),.75*pop,wobble);
  }
  if (wakeAlpha>0) drawJadeTip(p,x,y,scale,wakeAlpha,reduced);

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
    const reduced = Boolean(reducedEffects.matches);
    const back = layer==='back';
    for (const cast of casts) {
      const {profile,age} = cast;
      if (age>=profile.life || (!back && age<profile.fallAt*.46)) continue;
      const falling = age<profile.impactAt;
      const [x,y] = point(cast,project);
      const pad = Math.ceil(profile.radius*1.56+28*profile.scale);
      const overhead = back ? pad : Math.ceil((falling ? profile.height : 0)+200*profile.scale);
      const kind = back ? 'ground' : falling ? 'sky' : 'impact';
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
      blit(ctx,frame,reduced ? .52 : 1);
    }
  }

  return {draw};
}
