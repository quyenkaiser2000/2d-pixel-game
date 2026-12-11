import {canvas,clamp,detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {arc,beveled,diamond,outline,TAU,wash} from './inlay-art.js';
import {sealPlaza} from './island-layout.js';
import {runeLocations} from './layout.js';
import {drawSealFlame} from './seal-flame.js';

const {x:cx,y:cy,pedestal}=sealPlaza;
export const sealAltar={type:'seal-altar',x:cx,y:cy,w:106,h:99};
const bowlY=-28, igniteTime=.85, sealTime=2.25;
const cool='#9de3d5', warm='#bc936c';
const routes=runeLocations.map(([x,y],index)=>{
  const side=index===0?-1:1;
  const points=index<2?
    [[x,y],[cx+side*79,y],[cx+side*53,cy-23],[cx+side*37,cy-23],[cx+side*25,cy-12]]:
    [[x,y],[cx,y-23],[cx-13,y-34],[cx-13,cy+35],[cx,cy+24],[cx,cy+14]];
  let distance=0;
  const segments=points.slice(1).map(([bx,by],i)=>{
    const [ax,ay]=points[i];
    const length=Math.hypot(bx-ax,by-ay);
    const segment={ax,ay,bx,by,start:distance,length};
    distance+=length;
    return segment;
  });
  return {points,segments,distance};
});

function pointOn(route,progress) {
  const distance=clamp(progress,0,1)*route.distance;
  const segment=route.segments.find(s=>distance<=s.start+s.length)??route.segments.at(-1);
  const {ax,ay,bx,by,start,length}=segment;
  const t=(distance-start)/length;
  return [ax+(bx-ax)*t,ay+(by-ay)*t];
}

export function drawSealConduits(ctx) {
  ctx.save();
  for(const route of routes) {
    outline(ctx,route.points,'#222135',7,false);
    outline(ctx,route.points,'#705763',4.4,false);
    outline(ctx,route.points,'#b18a65',1,false);
    for(const [x,y] of route.points.slice(1,-1)) {
      diamond(ctx,x,y,4.5,3.1,'#352c43');
      diamond(ctx,x,y,2.8,1.8,'#bc906c');
      pixel(ctx,x,y,1,1,'#ead0a3');
    }
    for(const t of [.20,.47,.70]) {
      const [x,y]=pointOn(route,t);
      pixel(ctx,x-1,y-1,3,2,'#dfbc8d');
    }
  }
  ctx.restore();
}

export function createSealMotion() {
  const active=routes.map(()=>false), arrivals=routes.map(()=>-Infinity);
  let lastTouch=0, initialized=false, sealAt=-Infinity;
  return {
    active,arrivals,
    get sealAt() { return sealAt; },
    update(time,hits,touchCount=0) {
      for(let i=0;i<active.length;i++) {
        const next=Boolean(hits?.has(i));
        if(!next) arrivals[i]=-Infinity;
        else if(initialized && !active[i]) arrivals[i]=time;
        active[i]=next;
      }
      if(touchCount>lastTouch) sealAt=time;
      else if(touchCount<lastTouch) sealAt=-Infinity;
      lastTouch=touchCount;
      initialized=true;
    }
  };
}

export function sealCourtReveal(hero,motion,time,reduced) {
  const court=clamp((1518-hero.y)/43,0,1)*clamp((hero.y-1240)/55,0,1)*
    clamp((200-Math.abs(hero.x-cx))/55,0,1);
  if(reduced) return court;
  const age=time-motion.sealAt;
  const flash=clamp(age/.28,0,1)*clamp((sealTime-age)/.49,0,1);
  return Math.max(court,flash);
}

function ringCharge(ctx,age) {
  const t=age/sealTime;
  const reveal=clamp(t*3.2,0,1),fade=1-clamp((t-.55)/.45,0,1);
  ctx.globalAlpha=fade*.72;
  for(let i=0;i<12;i++) {
    const a=i*TAU/12-.5,progress=clamp(reveal*1.17-i*.028,0,1);
    if(progress<=0) continue;
    arc(ctx,cx,cy,65,35,a,a+.32*progress,'#a0e8d7',1.5);
    if(progress>.4) diamond(ctx,cx+65*Math.cos(a),cy+35*Math.sin(a),2.5,1.6,'#e9d7b1');
  }
  const ripple=(age-.67)/1.16;
  if(ripple>0 && ripple<1) {
    const radius=65+55*(1-(1-ripple)**2);
    ctx.globalAlpha=.63*(1-ripple);
    for(let i=0;i<5;i++) {
      const a=i*TAU/5-.27;
      arc(ctx,cx,cy,radius,radius*.53,a,a+.50,'#c2f1e4',1.2);
    }
  }
}

export function drawSealAltarGround(ctx,motion,time,reduced) {
  ctx.save();
  ellipse(ctx,'#15152672',cx+3,cy+5,pedestal.rx+6,pedestal.ry+5);
  for(const [i,route] of routes.entries()) {
    if(!motion.active[i]) continue;
    const [x,y]=route.points[0];
    wash(ctx,x,y,24,11,'#78cbbb35');
    outline(ctx,route.points,'#8bbcaf',1.4,false);
    if(reduced) continue;
    const age=time-motion.arrivals[i], running=age>=0 && age<igniteTime;
    const lead=running ? age/igniteTime : (time*.25+i*.27)%1;
    const brightness=running ? .92 : .26;
    ctx.globalAlpha=1;
    for(let k=7;k>=0;k--) {
      const p=lead-k*.027;
      if(p<0 || p>1) continue;
      const [px,py]=pointOn(route,p);
      const strength=brightness*(1-k/8);
      ctx.globalAlpha=strength;
      if(k===0) wash(ctx,px,py,16,7,'#9ff4d2a0');
      diamond(ctx,px,py,3-k*.24,1.5,k===0?'#ecffe7':cool);
    }
    ctx.globalAlpha=1;
    if(running) {
      ctx.globalAlpha=(1-lead)*.7;
      arc(ctx,x,y,20+lead*12,8+lead*4,0,TAU,cool);
      ctx.globalAlpha=1;
    }
  }
  const age=time-motion.sealAt;
  if(!reduced && age>=0 && age<sealTime) ringCharge(ctx,age);
  ctx.restore();
}

function stoneTier(ctx,rx,ry,cut,top,bottom,tones,rng) {
  const upper=beveled(0,top,rx,ry,cut), lower=beveled(0,bottom,rx,ry,cut);
  polygon(ctx,tones[0],lower);
  for(const [a,b,shade] of [[2,3,tones[0]],[3,4,tones[1]],[4,5,tones[1]],[5,6,tones[2]],[6,7,tones[1]]]) {
    polygon(ctx,shade,[upper[a],upper[b],lower[b],lower[a]]);
  }
  polygon(ctx,tones[2],upper);
  outline(ctx,upper,tones[0],1.3);
  outline(ctx,upper.slice(3,7),tones[3],1.4,false);
  const half=rx-cut;
  for(let x=-half+7;x<half-3;x+=10+rng()*5) {
    const front=top+ry;
    detailLine(ctx,x,front+1,x+1,bottom+ry-1,tones[0]);
    if(rng()<.52) pixel(ctx,x-3,front-2,3,1,tones[3]);
  }
}

const sockets=[[-22,bowlY-1],[22,bowlY-1],[0,bowlY+10]];
let sculpture;
function altarArt() {
  if(sculpture) return sculpture;
  const image=canvas(212,170),g=image.getContext('2d'),rng=randomFrom(69271);
  g.setTransform(2,0,0,2,106,116);
  const {rx,ry,cut}=pedestal;
  stoneTier(g,rx,ry,cut,-7,0,['#262136','#453a58','#695c77','#ab94ab'],rng);
  stoneTier(g,rx-5,ry-3,cut-1,-15,-7,['#2d263d','#50405f','#766380','#c3a8b6'],rng);
  stoneTier(g,rx-10,ry-6,cut-2,-24,-15,['#292236','#4e3b51','#615066','#b099aa'],rng);

  const belt=beveled(0,-19,rx-12,ry-8,cut-3);
  outline(g,belt.slice(3,7),'#382a3e',3,false);
  outline(g,belt.slice(3,7),warm,1.15,false);
  for(const x of [-24,-12,12,24]) {
    detailLine(g,x,-6,x+2,-8,'#b3907a');
    pixel(g,x+2,-8,2,1,'#e0be92');
  }
  diamond(g,0,-4,6.3,3.6,'#2f263b');
  diamond(g,0,-4,3.3,1.8,'#b28470');

  ellipse(g,'#322735',0,bowlY+2,23,10);
  ellipse(g,'#b58b65',0,bowlY,22.5,9.3);
  ellipse(g,'#574251',0,bowlY-1,20.4,7.6);
  ellipse(g,'#142c35',0,bowlY-1,18.5,6.3);
  ellipse(g,'#214950',-1,bowlY-2,14.3,4.5);
  arc(g,0,bowlY-.6,21.5,8.5,0,Math.PI,'#edbc84',1.15);
  arc(g,0,bowlY-.6,19.5,7.2,Math.PI,TAU,'#776075');
  for(const [x,y] of sockets) {
    diamond(g,x,y,6.6,4.4,'#382a40');
    diamond(g,x,y,4.8,2.9,'#ae7b62');
    diamond(g,x,y,2.8,1.65,'#35464d');
  }
  sculpture=image;
  return image;
}

function flameArrival(motion,time) {
  let strength=0;
  for(const start of motion.arrivals) {
    const age=time-start-igniteTime;
    if(age>=0 && age<.62) strength=Math.max(strength,Math.sin(age/.62*Math.PI));
  }
  return strength;
}

export function drawSealAltar(ctx,hero,motion,time,reduced) {
  ctx.save();
  ctx.translate(cx,cy);
  const dx=hero.x-cx,dy=hero.y-cy;
  const cover=dy<0 ? clamp(1-Math.abs(dx)/54,0,1)*clamp(1-Math.abs(dy+24)/24,0,1) : 0;
  ctx.globalAlpha*=1-.50*cover;
  ctx.drawImage(altarArt(),-53,-58,106,85);
  for(const [i,[x,y]] of sockets.entries()) {
    if(!motion.active[i]) continue;
    diamond(ctx,x,y,3.5,2.1,cool);
    pixel(ctx,x,y,1,1,'#efffe9');
  }

  const age=time-motion.sealAt;
  const flare=reduced||age<0||age>sealTime?0:clamp(age/.32,0,1)*(1-clamp((age-.37)/1.58,0,1));
  if(dy<0) ctx.globalAlpha*=1-.68*clamp(1-Math.hypot(dx/33,(dy+37)/43),0,1);
  drawSealFlame(ctx,bowlY-1,time,{arrival:reduced?0:flameArrival(motion,time),flare,reduced});
  ctx.restore();
}
