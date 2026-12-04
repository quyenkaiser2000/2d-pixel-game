import {ascentArea, bodyAim, bodyTiming} from '../skills/body-combat.js';
import {traceSkillArea} from '../skills/ground-aim.js';
import {directionFromVector, directions} from '../characters/directions.js';
import {Painter, Rng, TAU, WHITE, createCompositor, createFrame, ease, fit, hash, hex, seg, smooth} from './pixel-fx/painter.js';
import {band, flare, sparkle} from './pixel-fx/sim.js';
import {slash, through} from './pixel-fx/melee.js';
import {GroundImpact} from './pixel-fx/ground-impact.js';
import {drawSpiritHead, loadBodySpirits} from './body-spirit-art.js';

const amber=fit(['#1c151d','#48252a','#783929','#c55b2b','#ff963a','#ffd06c','#fff1bd','#ffffff'],8);
const ring=[amber[1],amber[3],amber[5],amber[6]];
const iron=[amber[0],amber[1],amber[2],amber[4],amber[5],amber[6],WHITE];
const eye=hex('#ff4327');
const pitch=.53;

export function drawBodyAim(ctx,project,hero,world,{skill,center},seals,empowered) {
  const plan=bodyAim(skill,hero,center,world);
  if (!plan) return;
  const valid=plan.valid && seals>=(skill.minimumSeals ?? 0);
  const color=valid?'#ffc67b':'#ff776c';
  ctx.save();
  if (skill.aim==='direction') {
    const {end,axis}=plan;
    const side={x:-axis.y*skill.halfWidth,y:axis.x*skill.halfWidth};
    const points=[
      project(hero.x+side.x,hero.y+side.y),
      project(end.x+side.x,end.y+side.y),
      project(end.x+axis.x*9,end.y+axis.y*9),
      project(end.x-side.x,end.y-side.y),
      project(hero.x-side.x,hero.y-side.y)
    ];
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const [x,y] of points.slice(1)) ctx.lineTo(x,y);
    ctx.closePath();
  } else {
    traceSkillArea(ctx,project,hero,{shape:'circle',radius:skill.range});
    ctx.strokeStyle='#a5ddd5c0';
    ctx.setLineDash([4,5]);
    ctx.stroke();
    ctx.setLineDash([]);
    const area=skill.minimumSeals ? ascentArea(seals) : skill.area;
    traceSkillArea(ctx,project,center,area);
  }
  ctx.lineWidth=1.3;
  ctx.fillStyle=valid?'#ffb66a2e':'#e54f4438';
  ctx.strokeStyle=color;
  ctx.fill();
  ctx.stroke();
  if (skill.id==='tran-nhac' && empowered && valid) {
    traceSkillArea(ctx,project,center,{shape:'circle',radius:20});
    ctx.fillStyle='#ffda794a';
    ctx.fill();
    ctx.strokeStyle='#fff3b2';
    ctx.stroke();
  }
  ctx.restore();
}

// Local buffers use the same solid/dithered pixels and separate light pass as Kiếm Vực.
function makePaint() {
  const buffers=new Map();
  function bufferFor(w,h) {
    const key=w*1000+h;
    if (!buffers.has(key)) {
      const frame=createFrame(w,h);
      buffers.set(key,{frame,painter:new Painter(frame),blit:createCompositor()});
    }
    return buffers.get(key);
  }
  return (ctx,x,y,w,h,up,reduced,draw)=>{
    const {frame,painter,blit}=bufferFor(w,h);
    frame.ox=Math.floor(x-w/2);
    frame.oy=Math.floor(y-up);
    frame.color.fill(0);
    frame.light.fill(0);
    draw(painter.reset().place(x,y));
    blit(ctx,frame,reduced?.58:.94);
  };
}

const live=(t,time)=>1-seg(t,0,time);
const point=(p,axis,a,b=0)=>({x:p.x+axis.x*a-axis.y*b,y:p.y+axis.y*a+axis.x*b});
const heading=axis=>directionFromVector(axis.x,axis.y) || 2;
const radians=axis=>Math.atan2(axis.y,axis.x);
const closeHitKinds=new Set(['fist','elbow','dragon-palm','horn','rush-stop']);

function ribbon(p, points, width, alpha, glow, phase=0) {
  for (let i=1;i<points.length;i++) {
    const [ax,ay]=points[i-1], [bx,by]=points[i];
    const u=(i-1)/(points.length-1), tail=(1-u)**1.18;
    const opacity=alpha*tail;
    const charge=(1+Math.cos(i*1.16-phase))* .5;
    const w=Math.max(.7,width*(.22+.78*tail));
    p.beam(ax,ay,bx,by,w,(_,v)=>v>.66?amber[2]:v>.30?amber[3]:amber[4],opacity*.68);
    p.line(ax,ay,bx,by,charge>.63?amber[6]:amber[5],opacity);
    if (glow && i%2===1) p.glowLine(ax,ay,bx,by,w+3,amber[4],opacity*(.17+.17*charge));
    if (i%3===0) p.dot(ax,ay-1,amber[6],opacity*.56);
  }
}

function trailDots(p,t,axis,seed,{count=15,speed=97,spread=1,life=.39,gravity=58,width=1}={}) {
  if (t>life) return;
  const rng=new Rng(seed);
  const direction=radians(axis);
  for (let i=0;i<count;i++) {
    const angle=direction+rng.range(-spread,spread), v=speed*rng.range(.34,1.23);
    const finish=life*rng.range(.62,1.32), heat=1-seg(t,.025,finish);
    const x=Math.cos(angle)*v*t, y=Math.sin(angle)*v*t*.66+t*t*gravity;
    if (heat<=0) continue;
    const len=1+width*heat*3;
    p.line(x-Math.cos(angle)*len,y-Math.sin(angle)*len*.66,x,y,amber[4],heat*.8);
    p.dot(x,y,heat>.57?amber[6]:amber[5],heat);
  }
}

function chargeAt(p,age,finish,width,reduced) {
  const k=smooth(0,Math.min(.14,finish),age)*live(Math.max(0,age-finish+.025),.032);
  if (k<=0) return;
  p.glow(0,0,width*.9,amber[4],.35*k);
  for (let i=0;i<(reduced?4:9);i++) {
    const t=(age*4.8+i*.218)%1, a=i*2.39996+age*5;
    const d=width*(1-t*.86), x=Math.cos(a)*d,y=Math.sin(a)*d*.80;
    const alpha=k*Math.sin(t*Math.PI);
    p.line(x,y,x*.75,y*.75,amber[4+i%3],alpha*.86);
    p.dot(x*.75,y*.75,amber[6],alpha);
  }
}

function fistHit(p, hit, x, y) {
  const t=hit.age, axis=hit.axis;
  const sweep=ease.outCubic(seg(t,0,.13)), k=live(t,.23);
  const reach=7+16*sweep;
  p.place(x,y,false,radians(axis));
  const contours=[[reach,0],[.25*reach,-3],[-14,-5],[-7,0],[-14,4],[.26*reach,3]];
  p.poly(contours,amber[3],k*.83);
  p.beam(-11,0,reach,0,2.1,(_,v)=>v<.34?WHITE:amber[5],k);
  p.glowLine(-8,0,reach,0,5,amber[4],k*.51);
  p.place(x,y);
  if (t<.11) flare(p,0,0,14*live(t,.11),k,amber);
}

function elbowHit(p, hit) {
  const axis=hit.axis, angle=radians(axis);
  const dir=axis.x<0?-1:1;
  const curve=through(0,0,angle+dir*.4,dir,18,2.5,.54,
    {W:7,t0:0,sweep:.08,hold:.035,trail:.19,ramp:iron,hot:1,lens:true});
  slash(p,curve,hit.age);
}

function hornHit(p, x, y, hit, length) {
  const k=live(hit.age,.32), stretch=ease.outCubic(seg(hit.age,0,.115));
  p.place(x,y,false,radians(hit.axis));
  const d=length*(.38+.62*stretch);
  // A long split pressure cone, with a gap between the core and the torn side wake.
  p.poly([[-17,1],[-11,-8],[d*.48,-3],[d,0],[d*.46,5],[-10,7]],amber[1],k*.80);
  p.poly([[-12,1],[d*.03,-3],[d,0],[d*.1,4]],amber[4],k*.96);
  p.line(-14,1,d,0,amber[6],k);
  p.glowLine(-12,0,d,0,7,amber[4],k*.65);
  for (const side of [-1,1]) {
    p.line(-9,side*(8+stretch*4),d*.68,side*3,amber[5],k*.85);
    p.line(-16,side*(5+stretch*5),d*.35,side*6,amber[3],k*.76);
  }
  p.place(x,y);
}

function drawMelee(ctx,put,project,hit,reduced) {
  const t=hit.age;
  if (t>=.48) return;
  const [x,y]=project(hit.x,hit.y,hit.kind==='rush-stop'?4:15);
  put(ctx,x,y,208,164,85,reduced,p=>{
    if (hit.kind==='fist') fistHit(p,hit,x,y);
    else if (hit.kind==='elbow') elbowHit(p,hit);
    else if (hit.kind==='horn') {
      const length=hit.rear?Math.min(82,18+Math.hypot(hit.rear.x-hit.x,hit.rear.y-hit.y)): hit.charged?49:30;
      hornHit(p,x,y,hit,length);
    } else if (hit.kind==='dragon-palm') {
      const {axis,seals}=hit, k=live(t,.40), size=(.8+seals*.12)*(hit.charged?1.18:1);
      const [sx,sy]=project(hit.from.x,hit.from.y,18);
      const extend=ease.outCubic(seg(t,0,.16));
      const hx=x+axis.x*15*extend, hy=y+axis.y*14*extend-2;
      const spine=Array.from({length:14},(_,i)=>{
        const u=i/13, swirl=Math.sin(u*5.9-t*15)*5*u*size;
        return [hx+(sx-hx)*u-axis.y*swirl,hy+(sy-hy)*u+axis.x*swirl];
      });
      p.place(0,0);
      ribbon(p,spine,8*size,k,!reduced,t*24);
      p.place(x,y);
      if (t<.16) p.glow(axis.x*7,axis.y*7,16,amber[4],k*.50);
      drawSpiritHead(ctx,hx,hy,heading(axis),36*size,k*(.83+.17*extend));
    }
    const spread=hit.kind==='elbow'?1.25:hit.kind==='rush-stop'?1.85:.78;
    trailDots(p,t,hit.axis,hash(hit.x,hit.y,51),{count:reduced?6:16,spread,speed:hit.charged?148:105});
  });
}

function rushTrail(put,ctx,project,hero,action,reduced) {
  if (action.age<=bodyTiming.rushWindup) return;
  const tailLast=action.struck===undefined?.14:live(action.age-action.struck,.22)*.14;
  if (tailLast<=0) return;
  const axis=action.axis;
  const [x,y]=project(hero.x,hero.y,8);
  const length=Math.min(52,Math.hypot(hero.x-action.from.x,hero.y-action.from.y)+3);
  put(ctx,x,y,152,98,52,reduced,p=>{
    for (const side of [-1,1]) {
      const points=Array.from({length:12},(_,i)=>{
        const u=i/11, b=side*(3+5*u)+Math.sin(u*8+action.age*30)*u*3;
        return [-axis.x*u*length-axis.y*b,-axis.y*u*length+axis.x*b+u*6];
      });
      ribbon(p,points,6,.73*tailLast/.14,!reduced,action.age*30);
    }
    p.place(x-axis.x*length*.39,y-axis.y*length*.39+6);
    trailDots(p,(action.age*.73)% .29,{x:-axis.x,y:-axis.y},619,{count:reduced?4:9,speed:71,spread:.54,life:.30});
  });
}

function drawWard(put,ctx,project,hero,state,reduced) {
  const guard=state.action?.skill.id==='kim-cuong-the'?state.action:undefined;
  const {empowered}=state;
  if (!guard && !empowered) return;
  const axis=guard?.axis ?? directions[hero.direction] ?? directions[2];
  const hand=point(hero,axis,9,4);
  const [x,y]=project(hand.x,hand.y,19);
  const side=axis.x<0?-1:1;
  const age=guard?.age ?? 0;
  const elapsed=performance.now()/1000;
  put(ctx,x,y,126,106,57,reduced,p=>{
    if (guard) {
      const k=smooth(0,.12,age)*(1-smooth(.35,bodyTiming.guard,age));
      const w=12+4*k,h=24*k+3;
      const shape=[[0,-h],[w*.83,-h*.64],[w,h*.12],[0,h*.65],[-w,h*.12],[-w*.83,-h*.64]];
      p.place(x,y,false,side*.13);
      p.poly(shape,amber[1],k*.54);
      p.poly([[0,-h*.96],[w*.4,-h*.55],[0,h*.50],[-w*.4,-h*.55]],amber[2],k*.62);
      for (let i=0;i<shape.length;i++) {
        const [a,b]=shape[i], [c,d]=shape[(i+1)%shape.length];
        p.line(a,b,c,d,amber[5+i%2],k);
        p.glowLine(a,b,c,d,4,amber[4],k*.32);
      }
      for (let i=0;i<4;i++) {
        const yy=h*(-.72+i*.3), pulse=smooth(i*.035,i*.035+.07,age);
        p.line(-w*.57,yy,0,yy+h*.21,amber[4],k*pulse);
        p.line(0,yy+h*.21,w*.57,yy,amber[6],k*pulse);
      }
    }
    if (empowered) {
      p.place(x,y);
      for (let i=0;i<4;i++) {
        const off=(1+Math.cos(elapsed*9-i))* .5, dx=side*(i*2-4), dy=i*2;
        p.poly([[dx,dy-3],[dx+3,dy],[dx,dy+3],[dx-3,dy]],amber[off>.55?6:4],.75);
      }
      p.glow(0,3,12,amber[4],.42);
    }
  });
}

function drawGuardHit(put,ctx,project,hit,reduced) {
  const axis=hit.axis, contact=point(hit,axis,12);
  const [x,y]=project(contact.x,contact.y,19), t=hit.age, k=live(t,.34);
  if (!k) return;
  put(ctx,x,y,172,136,71,reduced,p=>{
    for (let i=0;i<3;i++) {
      const grow=seg(t-.038*i,0,.27);
      if (!grow || grow>=1) continue;
      const radius=8+27*grow;
      const angle=radians(axis);
      band(p,0,0,radius,.76,2.8*(1-grow)+.4,k*(1-grow),ring,a=>Math.cos(a-angle)>.23);
    }
    if (t<.14) sparkle(p,0,0,12*live(t,.15),amber[6],amber[4],.81);
    trailDots(p,t,axis,419,{count:reduced?6:19,spread:1.6,speed:99});
  });
}

function groundState(hit,reduced) {
  const heavenly=hit.kind==='ascend', charged=heavenly || hit.charged;
  const rng=new Rng(hash(hit.x,hit.y,heavenly?917:220));
  const size=heavenly?1.36+(hit.seals-3)*.28:charged?1.03:.78;
  const impact=new GroundImpact({seed:rng.int(1,1e9),at:0,x:0,y:0,size,hot:amber,
    pillars:heavenly?(reduced?2:5):charged?2:1,shards:{colors:[amber[2],amber[4],amber[6]],count:heavenly?24:12}});
  impact.fire(reduced);
  const fissures=Array.from({length:heavenly?13:8},(_,i)=>{
    const a=i*TAU/(heavenly?13:8)+rng.range(-.2,.2);
    const reach=hit.radius*rng.range(.56,1.02), path=[[0,0]];
    for (let j=1;j<=5;j++) {
      const angle=a+rng.range(-.19,.19), r=j/5*reach;
      path.push([Math.cos(angle)*r,Math.sin(angle)*r*pitch]);
    }
    return path;
  });
  return {impact,fissures};
}

function fracture(p,t,paths,heavenly) {
  const heat=1-smooth(.07,.82,t), dark=1-smooth(.72,1.40,t);
  for (const path of paths) {
    for (let i=1;i<path.length;i++) {
      if (t<(i-1)*.026) break;
      const [ax,ay]=path[i-1], [bx,by]=path[i];
      p.beam(ax,ay,bx,by,heavenly?3.8:2.8,amber[0],dark*.81);
      p.line(ax,ay,bx,by,heat>.58?amber[6]:amber[3],heat*.86);
      if (heat>.1) p.glowLine(ax,ay,bx,by,heavenly?5:3,amber[4],heat*.44);
      if (i===3) p.line(ax,ay,bx*.88-by*.2,by+bx*.1,amber[4],heat*.64);
    }
  }
}

function drawHeavyImpact(put,ctx,project,hit,layer,reduced,cache) {
  const t=hit.age, heavenly=hit.kind==='ascend';
  let state=cache.get(hit);
  if (!state) {
    state=groundState(hit,reduced);
    cache.set(hit,state);
  }
  while(t-state.impact.age>1e-6) state.impact.update(Math.min(1/60,t-state.impact.age),reduced);
  const [x,y]=project(hit.x,hit.y);
  put(ctx,x,y,340,288,189,reduced,p=>{
    if (layer==='back') {
      fracture(p,t,state.fissures,heavenly);
      state.impact.drawBack(p);
      for (let i=0;i<(heavenly?3:2);i++) {
        const wave=seg(t,i*.079,.40+i*.079), fade=(1-wave)**1.4;
        if (wave<=0 || wave>=1) continue;
        const r=8+hit.radius*1.17*ease.outCubic(wave);
        band(p,0,0,r,pitch,1+2.8*fade,fade,ring,a=>Math.sin(a)<.35);
        if (!reduced) p.glowEllipse(0,0,r,r*pitch,5,amber[4],fade*.36);
      }
    } else {
      state.impact.drawFront(p);
      if (!heavenly && hit.charged && t<.53) {
        const k=live(t,.53), spiral=Array.from({length:29},(_,i)=>{
          const u=i/28, a=t*11-u*TAU*.92, r=10+26*u;
          return [Math.cos(a)*r,Math.sin(a)*r*.5-u*43*k];
        });
        ribbon(p,spiral,8,k*.92,!reduced,t*25);
        drawSpiritHead(ctx,x+Math.cos(t*11)*10,y+Math.sin(t*11)*5-14,heading(hit.axis),53*(.78+.22*k),k);
      }
      if (heavenly && t<.22) {
        const k=live(t,.22);
        p.glowLine(0,0,0,-101*k,9+6*k,amber[4],k*.55);
        p.beam(0,-4,0,-97*k,3+5*k,(_,v)=>v<.37?WHITE:amber[5],k*.65);
      }
    }
  });
}

function drawSlamWindup(put,ctx,project,hero,action,reduced) {
  const age=action.age;
  if (age>=bodyTiming.slamImpact) return;
  const jump=seg(age,.08,bodyTiming.slamImpact), lift=Math.sin(jump*Math.PI)*23;
  const hand=point(hero,action.axis,10,-3);
  const [x,y]=project(hand.x,hand.y,13+lift);
  put(ctx,x,y,118,118,67,reduced,p=>{
    chargeAt(p,age,bodyTiming.slamImpact,24,reduced);
    const points=Array.from({length:13},(_,i)=>{
      const u=i/12, a=age*15-u*5;
      return [Math.cos(a)*(3+10*u),Math.sin(a)*6-u*(14+lift*.43)];
    });
    ribbon(p,points,7,smooth(.05,.20,age)*.85,!reduced,age*30);
  });
}

function dragonFlight(put,ctx,project,flight,reduced) {
  const {age,axis}=flight;
  const recent=flight.trail[0];
  const direction=recent?directionFromVector(flight.x-recent.x,flight.y-recent.y)||heading(axis):heading(axis);
  const [x,y]=project(flight.x,flight.y,23+Math.sin(age*9)*4);
  const opacity=smooth(0,.12,age)*(1-smooth(1.69,1.92,age));
  if (opacity<=0) return;
  // Resample the travelled path at a fixed world-space interval so the tail does not depend on FPS.
  const path=[[x,y]];
  let lastX=flight.x,lastY=flight.y,length=0,nextSample=7;
  for (const last of flight.trail) {
    const dx=last.x-lastX,dy=last.y-lastY,d=Math.hypot(dx,dy);
    while (length+d>=nextSample && nextSample<=114) {
      const u=(nextSample-length)/d, s=nextSample/114, a=s*10-age*19;
      path.push(project(lastX+dx*u+Math.sin(a)*s*dy/d*10,lastY+dy*u-Math.sin(a)*s*dx/d*10,
        23+Math.sin(a*.70)*5-s*4));
      nextSample+=7;
    }
    if (nextSample>114) break;
    length+=d;
    lastX=last.x;
    lastY=last.y;
  }
  put(ctx,x,y,300,304,152,reduced,p=>{
    p.place(0,0);
    ribbon(p,path,14,opacity,!reduced,age*36);
    if (!reduced) {
      for (let i=2;i<path.length;i+=2) {
        const [px,py]=path[i], k=(1-i/path.length)*opacity;
        const drift=4+(1+Math.sin(age*17-i))*4;
        p.line(px,py+drift,px-4,py+drift+2,amber[4],k*.81);
        p.dot(px+2,py-drift,amber[6],k*.8);
      }
    }
    p.place(x,y);
    p.glow(0,0,16,amber[4],opacity*.46);
    drawSpiritHead(ctx,x,y,direction,50+8*Math.sin(age*5)**2,opacity*.98);
  });
}

function drawFlightBeat(put,ctx,project,hit,reduced) {
  const t=hit.age, k=live(t,.40);
  if (!k) return;
  const [x,y]=project(hit.x,hit.y,hit.kind==='dragon-hit'?16:20);
  put(ctx,x,y,166,123,73,reduced,p=>{
    if(hit.kind==='dragon-return') chargeAt(p,t,.36,22,reduced);
    else {
      const power=hit.kind==='dragon-launch'?1.14:.86;
      if(t<.17) flare(p,0,0,20*k*power,k,amber);
      trailDots(p,t,hit.axis,hash(hit.x,479),{count:reduced?6:17,speed:118*power,spread:.91});
      p.glow(0,0,18*power,amber[4],k*.46);
    }
  });
}

function drawAscent(put,ctx,project,action,layer,reduced) {
  const t=action.age;
  const radius=ascentArea(action.seals).radius, power=1+(action.seals-3)*.33;
  const [x,y]=project(action.end.x,action.end.y);
  if (layer==='back' && t<bodyTiming.ascentImpact) {
    put(ctx,x,y,256,256,128,reduced,p=>{
      const pressure=seg(t,.12,bodyTiming.ascentImpact), fade=.42+.58*pressure;
      band(p,0,0,radius,1,1.4,fade,ring,a=>Math.cos(a*10)>.19);
      const inner=radius*(.22+.68*(1-pressure));
      band(p,0,0,inner,1,2.4,fade*.83,ring);
      p.glowEllipse(0,0,inner,inner,6,amber[4],fade*.26);
      for(let i=0;i<8;i++){
        const a=i*TAU/8, cx=Math.cos(a),cy=Math.sin(a);
        p.line(cx*(radius-10),cy*(radius-10),cx*(radius-2),cy*(radius-2),amber[5],fade);
        p.line(cx*8,cy*8,cx*(12+pressure*5),cy*(12+pressure*5),amber[6],fade);
      }
    });
    return;
  }
  if (layer!=='front') return;
  const rising=t>=bodyTiming.ascentRelease && t<.68;
  const falling=t>=.79 && t<bodyTiming.ascentImpact;
  if (!rising && !falling) return;
  const point=rising?action.from:action.end;
  const [bx,by]=project(point.x,point.y);
  const progress=rising?seg(t,bodyTiming.ascentRelease,.68):seg(t,.79,bodyTiming.ascentImpact);
  const z=rising?20+213*ease.outQuad(progress):6+236*(1-ease.inQuad(progress));
  const [hx,hy]=project(point.x,point.y,z);
  const opacity=rising?live(Math.max(0,progress-.56),.44):smooth(0,.2,progress);
  put(ctx,bx,by,270,390,342,reduced,p=>{
    const length=rising?Math.min(z,100):126+power*21;
    const trail=Array.from({length:17},(_,i)=>{
      const u=i/16, twist=Math.sin(u*9-t*21)*u*(rising?8:18)*power;
      return [hx-bx+twist,hy-by+(rising?1:-1)*u*length];
    });
    ribbon(p,trail,(rising?9:18)*power,opacity,!reduced,t*47);
    for(const side of [-1,1]) {
      const fork=trail.map(([px,py],i)=>[px+side*Math.sin(i/16*Math.PI)*16*power,py]);
      ribbon(p,fork,(rising?3:7)*power,opacity*.70,!reduced,t*28);
    }
    p.glow(hx-bx,hy-by,(rising?16:26)*power,amber[4],opacity*.52);
    drawSpiritHead(ctx,hx,hy,rising?-2:2,(rising?44:54)*power,opacity,rising?0:Math.sin(t*8)*.085);
  });
}

function drawForm(put,ctx,project,hero,state,layer,reduced) {
  const {action,formTime,seals}=state;
  if (!formTime && seals<4) return;
  const full=formTime>0;
  const age=full?10-formTime:performance.now()/1000;
  const fade=full?smooth(0,.24,age)*(1-smooth(9.30,10,age)):.40;
  if (fade<=0) return;
  const lift=action?.skill.id==='tran-nhac' ? 23*Math.sin(Math.PI*seg(action.age,.08,bodyTiming.slamImpact)) : hero.jumpHeight ?? 0;
  const [x,y]=project(hero.x,hero.y,lift);
  const phase=age*(full?1.86:1.1)-1.3, size=full?31:24;
  const axis=directions[hero.direction] ?? directions[2];
  const paths=Array.from({length:32},(_,i)=>{
    const u=i/31,a=phase-u*5.4, z=12+(1-u)**2*28;
    return {x:Math.cos(a)*size,y:Math.sin(a)*size*.51-z,near:Math.sin(a)>0};
  });
  put(ctx,x,y,154,156,111,reduced,p=>{
    for(let i=1;i<paths.length;i++){
      const a=paths[i-1], b=paths[i];
      if(a.near!==(layer==='front')) continue;
      const k=(1-i/paths.length)*fade;
      p.beam(a.x,a.y,b.x,b.y,(full?5:3)*k+.7,amber[3],k*.72);
      p.line(a.x,a.y,b.x,b.y, i%3===0?amber[6]:amber[5],k*.90);
      if(!reduced && i%2) p.glowLine(a.x,a.y,b.x,b.y,5,amber[4],k*.42);
    }
    if (!full) return;
    for (let i=0;i<(reduced?7:14);i++) {
      const u=(age*.88+i*.211)%1, a=i*2.39996+age*.53, d=17+u*19;
      if((Math.sin(a)>0)!==(layer==='front')) continue;
      const k=fade*Math.sin(u*Math.PI);
      const px=Math.cos(a)*d, py=Math.sin(a)*d*.42-u*49;
      p.line(px,py+3,px,py,amber[4],k);
      p.dot(px,py-1,amber[i%3?5:6],k);
    }
    if (layer==='front') {
      // Armor glints follow the shoulders and lead forearm, leaving the face readable.
      const spans=axis.x===0?[-1,1]:[Math.sign(axis.x)];
      for (const side of spans) for (let i=0;i<5;i++) {
        const xx=side*(4+i%3*2)+axis.x*2, yy=-14-i*2;
        const k=((1+Math.cos(age*12-i*.56))*.5)*fade;
        p.line(xx-side,yy+1,xx+side,yy,amber[6],k*.84);
        if (k>.65) p.glow(xx,yy,4,amber[4],k*.35);
      }
      for (const side of [-1,1]) {
        const off=axis.x*2;
        p.poly([[off+side*3,-37],[off+side*5,-42],[off+side*8,-46],[off+side*7,-40],[off+side*5,-37]],amber[1],fade*.83);
        p.line(off+side*4,-37,off+side*8,-46,amber[5],fade*.79);
        p.line(off+side*5,-40,off+side*9,-42,amber[4],fade*.66);
      }
      if (axis.y>=0 && (!action || action.skill.id==='long-hoa')) {
        const eyes=axis.y===0?[3*Math.sign(axis.x)]:[-1.6+axis.x*2,1.6+axis.x*2];
        for (const px of eyes) {
          p.dot(px,-32,eye,fade);
          p.glow(px,-32,3,eye,fade*.52);
        }
      }
    }
  });
  const lead=paths[0];
  if (lead.near===(layer==='front')) drawSpiritHead(ctx,x+lead.x,y+lead.y,
    directionFromVector(-Math.sin(phase),Math.cos(phase)) || 2,full?48:34,fade*(full?.87:.68));
}

function drawFormBeat(put,ctx,project,hit,layer,reduced) {
  const t=hit.age, k=live(t,.55);
  if (!k) return;
  const [x,y]=project(hit.x,hit.y);
  put(ctx,x,y,205,160,99,reduced,p=>{
    if(layer==='back') {
      const grow=ease.outCubic(seg(t,0,.46));
      for(let i=0;i<3;i++) band(p,0,0,(hit.radius+1)*grow-i*5,pitch,2.4-i*.43,k*(1-i*.18),ring,
        a=>i===0 || Math.cos(a*5+grow*5)>.03);
      p.glow(0,-14,22+21*grow,amber[4],k*.58);
    } else {
      p.place(x,y-15);
      for(const side of [-1,1]) trailDots(p,t,{x:side,y:-1},812+side,{count:reduced?5:16,speed:115,spread:.61,life:.48,gravity:38});
      if(t<.13 && hit.kind==='form-start') flare(p,0,0,27*k,k,amber);
    }
  });
}

export function createBodyCombatFx() {
  loadBodySpirits();
  const put=makePaint(), impacts=new WeakMap();

  function draw(ctx,project,hero,state,layer,reduced) {
    const {action}=state, skill=action?.skill.id;
    for (const hit of state.hits) {
      if (hit.kind==='slam'||hit.kind==='ascend') drawHeavyImpact(put,ctx,project,hit,layer,reduced,impacts);
      if (hit.kind==='form-start'||hit.kind==='form-end') drawFormBeat(put,ctx,project,hit,layer,reduced);
      if (layer!=='front') continue;
      if (closeHitKinds.has(hit.kind)) drawMelee(ctx,put,project,hit,reduced);
      if (hit.kind==='guard') drawGuardHit(put,ctx,project,hit,reduced);
      if (hit.kind==='dragon-launch'||hit.kind==='dragon-hit'||hit.kind==='dragon-return') drawFlightBeat(put,ctx,project,hit,reduced);
    }
    if (skill==='thang-long-giang-the') drawAscent(put,ctx,project,action,layer,reduced);
    drawForm(put,ctx,project,hero,state,layer,reduced);
    if (layer==='front') {
      for (const flight of state.flights) dragonFlight(put,ctx,project,flight,reduced);
      if (skill==='tan-bo-chan-quyen') rushTrail(put,ctx,project,hero,action,reduced);
      if (skill==='tran-nhac') drawSlamWindup(put,ctx,project,hero,action,reduced);
      if (skill==='phi-long-quyen' && action.age<bodyTiming.flyingRelease) {
        const hand=point(hero,action.axis,-7,5), [x,y]=project(hand.x,hand.y,17);
        put(ctx,x,y,98,93,49,reduced,p=>chargeAt(p,action.age,bodyTiming.flyingRelease,26,reduced));
      }
      if (skill==='pha-son-quyen' && action.step===2 && action.age<.17) {
        const hand=point(hero,action.axis,6,5), [x,y]=project(hand.x,hand.y,17);
        put(ctx,x,y,98,93,49,reduced,p=>chargeAt(p,action.age,.17,15+2*state.seals,reduced));
      }
      drawWard(put,ctx,project,hero,state,reduced);
    }
  }
  return {draw};
}
