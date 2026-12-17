import {ellipse,pixel,polygon,randomFrom} from '../engine/pixels.js';
import {graphics} from '../engine/graphics.js';
import {arc,outline,TAU,wash} from './tong-mon/inlay-art.js';
import {smallSprite} from './tong-mon/static-sprite.js';
import {frost,icicle} from './snow-landmarks.js';

// The collision line follows the mountain foot all the way to the eastern saddle.
const ridge = [
  [928,0],[947,32],[978,49],[1008,55],[1033,70],[1063,96],[1094,110],
  [1120,129],[1151,135],[1185,116],[1217,91],[1253,104],[1283,127],
  [1320,137],[1360,126],[1401,144],[1441,131],[1473,137],[1500,123],
  [1524,119],[1548,99],[1581,96],[1607,70],[1617,43],[1648,25],[1660,0]
];

const ridgeStart=ridge[0][0];
const ridgeFoot=new Float32Array(ridge.at(-1)[0]-ridgeStart+1);
for (let i=1;i<ridge.length;i++) {
  const [x0,y0]=ridge[i-1], [x1,y1]=ridge[i];
  for (let x=x0;x<=x1;x++) ridgeFoot[x-ridgeStart]=y0+(y1-y0)*(x-x0)/(x1-x0);
}

const pool={x:1114,y:143,rx:23,ry:9};

export function onMountain(x,y,margin=0) {
  return y<=ridgeFoot[Math.round(x)-ridgeStart]+margin;
}

export function onWaterfallPool(x,y) {
  return ((x-pool.x)/pool.rx)**2+((y-pool.y)/pool.ry)**2<1;
}

const line=(g,points,color,w=1)=>outline(g,points,color,w,false);
const edge=x=>ridgeFoot[Math.round(x)-ridgeStart];

// Broken strata lean together. Lit faces follow one edge of each fracture,
// leaving the opposing plane darker and blue with reflected skylight.
function cliff(g,rng) {
  const face=g.createLinearGradient(0,0,0,142);
  face.addColorStop(0,'#698ba1');
  face.addColorStop(.63,'#3a566d');
  face.addColorStop(1,'#1c3044');
  polygon(g,face,ridge);
  g.save();
  g.clip();
  for(let x=924;x<1670;) {
    const w=11+rng()*39;
    const l=6+rng()*20;
    const angle=rng()*.5-.26;
    const flank=[],spine=[],shade=[];
    for(let y=-16;y<191;y+=l) {
      const u=x+angle*y+w*rng()*.48;
      flank.push([u-w*.48,y]);
      spine.push([u+w*.08,y+3]);
      shade.push([u+w*(.27+rng()*.6),y-5]);
    }
    polygon(g,rng()<.6?'#a6d2e342':'#c8e3dd21',[...flank,...spine.toReversed()]);
    polygon(g,rng()<.5?'#0b1f3794':'#10163569',[...spine,...shade.reverse()]);
    line(g,spine,'#a9d6ee6e',.75);
    line(g,flank,'#1b314d73',1.33);
    x+=w*.72;
  }
  for(let i=0;i<2480;i++) {
    const x=928+rng()*732,y=rng()*144;
    if(!onMountain(x,y)) continue;
    const w=.7+rng()*2.6,h=1.6+rng()**3*19,lean=-1.8+rng()*3;
    const bright=i%3===0;
    polygon(g,bright?'#bbe7fb36':'#11254044',[[x,y],[x+w,y+1],[x+lean+w*.7,y+h*.68],[x+lean,y+h]]);
    if(i%4===1) pixel(g,x,y,2+rng()*4,1,bright?'#9db4c5':'#19324e');
  }
  const shadow=ridge.map(([x,y])=>[x,y-12-rng()*28]);
  const dim=g.createLinearGradient(0,25,0,133);
  dim.addColorStop(0,'#192c4211');
  dim.addColorStop(1,'#081d3480');
  polygon(g,dim,[...ridge,...shadow.reverse()]);
  // Snow accumulates on broad shelves, leaving vertical faces exposed.
  const ledges=[
    [977,14,38,15],[1018,43,29,9],[1037,7,25,12],[1060,63,18,10],
    [1081,26,28,12],[1083,94,14,9],[1158,33,36,17],[1167,94,27,12],
    [1192,11,25,12],[1210,70,14,7],[1242,19,47,21],[1259,78,35,13],
    [1295,49,24,9],[1319,109,34,15],[1359,12,52,16],[1371,73,23,11],
    [1408,98,19,12],[1434,28,33,16],[1469,87,43,17],[1505,8,35,18],
    [1521,63,19,10],[1564,29,32,12],[1592,75,24,7],[1627,19,15,7]
  ];
  for(const [x,y,w,h] of ledges) {
    const rim=[[x-w,y],[x-w*.57,y-h*.14],[x-w*.23,y],[x+w*.25,y-h*.25],[x+w*.64,y],[x+w,y-h*.22]];
    polygon(g,'#13253e98',[...rim,[x+w*.64,y+h*.93],[x+w*.07,y+h*.67],[x-w*.72,y+h*1.22]]);
    polygon(g,'#576f84',[[x-w,y],[x-w*.41,y],[x-w*.61,y+h*.54],[x-w*.9,y+h*.35]]);
    polygon(g,'#32495f',[[x-w*.73,y],[x,y-h*.1],[x+w*.18,y+h*.53],[x-w*.5,y+h*.27]]);
    for(let i=0;i<w*.39;i++) {
      const u=x+w*(2*rng()-1)*.89;
      icicle(g,u,y,.31+rng(),3+16*rng()**3);
    }
    frost(g,[[x-w,y],[x-w*.7,y-h*.77],[x-w*.51,y-h*.67],[x+w*.19,y-h],
      [x+w*.57,y-h*.58],[x+w*.85,y-h*.61],...rim.reverse()],1+h*.22);
  }
  g.restore();
  for(let x=931;x<1657;x+=3) {
    const y=edge(x);
    const shade=2+rng()*5;
    ellipse(g,'#29476741',x+2,y,4+rng()*3,shade);
    if(rng()<.61) pixel(g,x,y+shade+1,1+rng()*4,1,'#40627980');
  }
  for(let x=947;x<1646;) {
    const y=edge(x)-rng()*6,w=4+rng()**2*17;
    wash(g,x+5,y+1,w*1.9,w*.69,'#162e5370');
    polygon(g,'#334c62',[[x-w,y-3],[x-w*.8,y-w*.55],[x+w*.25,y-w*.68],
      [x+w*.9,y-4],[x+w*.73,y+1],[x,y+3],[x-w*.64,y+2]]);
    polygon(g,'#476985',[[x-w,y-3],[x-w*.8,y-w*.55],[x,y-w*.6],[x-w*.43,y+1],[x-w*.64,y+2]]);
    line(g,[[x,y-w*.51],[x-w*.27,y-.23*w],[x-w*.43,y+.6]],'#83aac9',.8);
    frost(g,[[x-w*.88,y-w*.46],[x-w*.37,y-w*.79],[x+w*.26,y-w*.73],
      [x+w*.67,y-w*.43],[x+w*.36,y-w*.27],[x-w*.12,y-w*.42]],1.55);
    x+=w*.91+rng()*13;
  }
}

// Narrow thawing seam between two fluted walls of ice. The channel bends
// at the lip and thins as water accelerates toward the impact pool.
const channel=(t,lane)=>[1125-11*(1-(1-t)**2)+lane*(1-.18*t+.21*t**8),141*t];
function icefall(g,rng) {
  const strip=(a,b,c)=>{
    const band=[];
    for(let j=0;j<=18;j++) band.push(channel(j/18,a+rng()*.81));
    for(let j=18;j>=0;j--) band.push(channel(j/18,b+rng()*.81));
    polygon(g,c,band);
  };
  strip(-22,22,'#193852');
  strip(-20,20,'#386c88');
  strip(-14,14,'#4fa1b9');
  strip(-9,9,'#83d1de');
  for(let i=0;i<29;i++) {
    const side=i%2?1:-1;
    const u=side*(i+2)*.7;
    strip(u,u+1.6,i%3===0?'#d2fcff8f':'#3e8aad69');
  }
  for(const s of [-1,1]) {
    for(let i=0;i<26;i++) {
      const offset=(10+rng()*11)*s;
      const [x,y]=channel(rng()*.85,offset),length=Math.min(140-y,9+48*rng());
      const w=(2+rng()*5)*s;
      const face=[[x,y],[x+w,y-1],[x+w*.9-1.2,y+length*.34],[x+w*.31-1,y+length*.8],[x-1,y+length]];
      polygon(g,i%3===0?'#4480a2':'#8ac6d8',face);
      line(g,[face[0],face.at(-1)],s<0?'#d1f7fa':'#bdebf6',.8+rng());
      line(g,face.slice(1,4),'#2c608588',.87);
      if(i%2===0) icicle(g,x,y,w*.24,length);
    }
    for(const y of [3,48,94,123]) {
      if(y===123 && s<0) continue;
      const [x]=channel(y/141,21*s);
      polygon(g,'#36536e',[[x-4*s,y],[x+16*s,y-3],[x+13*s,y+7],[x+3*s,y+9]]);
      frost(g,[[x-4*s,y],[x+3*s,y-4],[x+13*s,y-3],[x+17*s,y+.5],[x+8*s,y],[x+4*s,y+2]],1.6);
      for(let j=0;j<5;j++) icicle(g,x+2*s*j,y+.8,.66+rng(),4+rng()*9);
    }
  }
  g.save();
  g.globalCompositeOperation='screen';
  wash(g,pool.x,117,40,40,'#65edff79');
  g.restore();
  const water=g.createLinearGradient(0,134,0,152);
  water.addColorStop(0,'#144669');
  water.addColorStop(.48,'#267990');
  water.addColorStop(1,'#78b9ce');
  ellipse(g,water,pool.x,pool.y,pool.rx,pool.ry);
  arc(g,pool.x,pool.y,pool.rx,pool.ry,0,Math.PI,'#def8ff',1.2);
  arc(g,pool.x,pool.y,19,6,.3,2.7,'#9ad4e3',.8);
  for(let i=0;i<27;i++) {
    const x=pool.x+(rng()-.5)*38;
    const y=pool.y+(rng()-.5)*6;
    ellipse(g,i%2?'#6bb8cf':'#b9edf0',x,y,.7+rng()*2,.36+rng()*.9);
  }
  for(let i=0;i<73;i++) {
    const x=pool.x+(rng()-.5)*29;
    const y=pool.y-1.6-rng()**2*6;
    ellipse(g,i%3?'#d8f9faad':'#ffffffba',x,y,.55+rng()*1.9,.43+rng()*.8);
  }
  g.save();
  g.globalCompositeOperation='screen';
  wash(g,pool.x,pool.y-4,27,13,'#ebffffb5');
  g.restore();
}

export function drawGlacierCliff(g) {
  const rng=randomFrom(21071);
  g.save();
  g.lineJoin='round';
  cliff(g,rng);
  icefall(g,rng);
  g.restore();
}

// Stagger whole ribbons, including their tails, so there is no periodic
// stop at the end of the descent. A longer fall gives a longer streak.
const flowSeed=randomFrom(901);
const streams=Array.from({length:36},()=>({
  lane:flowSeed()*18-9,speed:.67+flowSeed()*.53,phase:flowSeed(),
  width:.52+flowSeed()*1.3,span:.02+flowSeed()*.071
}));
const spray=Array.from({length:22},(_,i)=>({
  start:flowSeed()*17-8.5,reach:(i%2?1:-1)*(4+flowSeed()*7),
  height:3+flowSeed()**2*10,speed:1.36+flowSeed()*.9,phase:flowSeed()
}));
const plume=smallSprite(50,12,12,g=>{
  g.scale(25,12);
  const haze=g.createRadialGradient(0,0,0,0,0,1);
  haze.addColorStop(0,'#e4fcffb5');
  haze.addColorStop(1,'#e4fcff00');
  g.fillStyle=haze;
  g.fillRect(-1,-1,2,2);
});

export function drawWaterfallFlow(g,time) {
  g.save();
  const alpha=g.globalAlpha;
  g.lineCap='round';
  g.strokeStyle='#efffff';
  for(const {lane,phase,speed,span,width} of streams) {
    const t=(time*speed+phase)%1;
    const head=t*(.52+.48*t),a=Math.max(0,t-span),tail=a*(.52+.48*a);
    g.globalAlpha=alpha*Math.min(1,12*t,12*(1-t))*.77;
    g.beginPath();
    g.moveTo(...channel(tail,lane));
    g.lineTo(...channel(head,lane));
    g.lineWidth=width;
    g.stroke();
  }
  // Near ripples stay on the unfrozen ellipse. The liquid core and foam
  // are on separate planes, so the splash never slides with its reflection.
  for(let i=0;i<3;i++) {
    const u=(time*.81+i/3)%1;
    const radius=1-(1-u)**2;
    g.globalAlpha=alpha*(1-u)*.88;
    arc(g,pool.x,pool.y,8+14*radius,2+6*radius,.2+i*.4,Math.PI-.1,'#defcfa',.8);
    pixel(g,pool.x-5+Math.sin(u*TAU)*2,pool.y+8*radius,6+u*3,1,'#dffefd');
  }
  if(graphics.particles) {
    const count=Math.ceil(spray.length*graphics.particles/100);
    for(let i=0;i<count;i++) {
      const {start,reach,height,speed,phase}=spray[i];
      const u=(time*speed+phase)%1;
      g.globalAlpha=alpha*Math.sin(Math.PI*u);
      const x=pool.x+start+u*reach,y=pool.y-2+u*3-4*u*(1-u)*height;
      ellipse(g,'#f1ffff',x,y,.63,.87);
    }
  }
  if(graphics.mist) {
    for(let i=0;i<5;i++) {
      const t=(time*(.32+i*.046)+i*.29)%1;
      g.save();
      g.globalAlpha=alpha*Math.sin(t*Math.PI)*.64;
      g.translate(pool.x+Math.cos(i*3.12)*(4+t*22),pool.y-2-9*t);
      g.scale(.44+t*.56,.41+t*.59);
      plume(g,0,0);
      g.restore();
    }
  }
  g.restore();
}
