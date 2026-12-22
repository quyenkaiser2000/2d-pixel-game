import {canvas,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {arc,diamond,outline,TAU,wash} from './inlay-art.js';
import {sealPlaza} from './island-layout.js';
import {runeLocations} from './layout.js';
import {runeGlyphs} from './seal-stone-art.js';

const {x:cx,y:cy,pedestal}=sealPlaza;
const seats=runeLocations.map(([x,y])=>[x-cx,y-cy]);
const pitch=.615,halfW=174,halfH=114;
const ink='#16172d',bronze='#ae865e',gilt='#e1bd84',ice='#b5fbff';
const {sin,cos,PI}=Math;
const axis=[-5*PI/6,-PI/6,PI/2];
const crests=axis.map(a=>-a);
const polar=(r,a)=>[r*cos(a),r*sin(a)];
const ground=(r,a)=>[r*cos(a),pitch*r*sin(a)];

export function sealArrayVisible({x,y,width,height}) {
  return cx>=x-halfW && cx<=x+width+halfW && cy>=y-halfH && cy<=y+height+halfH;
}

// Local radial coordinates are projected only after the carvings have been rotated.
function circle(g,r,color,width=1) {
  arc(g,0,0,r,r,0,TAU,color,width);
}

function sector(g,outer,inner,a,b,color) {
  g.beginPath();
  g.arc(0,0,outer,a,b);
  g.arc(0,0,inner,b,a,true);
  g.closePath();
  g.fillStyle=color;
  g.fill();
}

function stone(g) {
  const rng=randomFrom(91588);
  wash(g,1,0,halfW,halfH,'#16152cf0');
  ellipse(g,'#19192dda',0,2,146,146*pitch);
  arc(g,0,2.5,145,145*pitch,.08,PI-.08,'#8d7b78',1.1);
  g.save();
  g.scale(1,pitch);
  ellipse(g,'#49495c',0,0,145,145);
  circle(g,145,ink,2.5);
  circle(g,143,'#9e9394',1.5);
  circle(g,140,ink,3.5);
  circle(g,138,bronze,1.4);
  const slabs=['#50485e','#444256','#403d54','#464761'];
  const field=['#2a293f','#34334a','#302f49','#303145'];
  for(let i=0;i<24;i++) {
    const a=i*TAU/24,b=a+TAU/24;
    sector(g,137,116,a,b,slabs[Math.floor(rng()*4)]);
    sector(g,116,0,a,b,field[Math.floor(rng()*4)]);
    outline(g,[polar(56,a),polar(138,a)],'#201f37',1.25,false);
    outline(g,[polar(119,a+.009),polar(137,a+.009)],'#8c879480',1,false);
  }
  circle(g,116,ink,6);
  circle(g,116,'#725943',2.6);
  circle(g,111,'#716485',1);
  circle(g,56,ink,7);
  circle(g,56,bronze,2);
  for(let i=0;i<12;i++) {
    const a=i*PI/6;
    arc(g,0,0,141,141,a+.03,a+.47,i%3?'#ae936e':'#e2bc84',1.4);
    arc(g,0,0,120,120,a+.04,a+.49,'#8e7c75',1);
    arc(g,0,0,134,134,a+.04,a+.49,'#29253e',1.6);
    const [x,y]=polar(144,a);
    outline(g,[[x,y],polar(136,a+.012),polar(132,a-.012),polar(125,a+.01)],'#272538',1,false);
  }
  for(let i=0;i<96;i++) {
    const a=i*TAU/96;
    outline(g,[polar(137,a),polar(i%4?139:143,a)],i%4?'#d0b78c':'#32283c',i%4?.78:2,false);
  }
  g.restore();
  // Fixed flaws in the stone, including small chips along the circular joints.
  for(let i=0;i<1650;i++) {
    const [x,y]=ground(Math.sqrt(rng())*144,rng()*TAU);
    pixel(g,x,y,1+rng()*1.6,1,i%4?'#13152a45':'#aaa7b841');
  }
  for(let i=0;i<19;i++) {
    const a=TAU*rng(),r=80+60*rng();
    const crack=[ground(r,a),ground(r-5,a+.02),ground(r-9,a-.018),ground(r-16,a+.01)];
    outline(g,crack,'#17162aaf',.95,false);
  }
  wash(g,-40,-22,112,52,'#6357a63a');
}

function inlay(g,points,lit,tint=bronze,size=1) {
  if(!lit) outline(g,points,ink,size+2,false);
  outline(g,points,lit?ice:tint,size,false);
}

// Six curved blades. The open spaces between them receive the three streams.
function petal(g,lit) {
  for(const side of [-1,1]) {
    g.save();
    g.scale(1,side);
    g.beginPath();
    g.moveTo(54,25);
    g.bezierCurveTo(73,20,77,2,108,0);
    g.bezierCurveTo(82,14,87,25,64,29);
    if(!lit) {
      g.fillStyle='#4d4664';
      g.fill();
      g.strokeStyle=ink;
      g.lineWidth=3.4;
      g.stroke();
    }
    g.strokeStyle=lit?'#9eeaff':'#ba9269';
    g.lineWidth=1.1;
    g.stroke();
    inlay(g,[[59,14],[70,8],[75,1],[83,0]],lit,'#877278',.95);
    inlay(g,[[79,26],[90,16],[99,15],[102,20],[99,24],[94,22],[95,19]],lit,'#ac8990',1.05);
    g.restore();
  }
  inlay(g,[[56,0],[63,-6],[70,0],[63,6],[56,0]],lit,gilt,1.4);
  diamond(g,63,0,3.3,2.6,lit?'#ffffff':'#9689bf');
  diamond(g,108,0,7,3.5,lit?'#79dcff':gilt);
  if(!lit) diamond(g,108,0,4,2,'#574357');
}

function cartouche(g,index,lit) {
  g.save();
  g.rotate(crests[index]);
  g.translate(127,0);
  g.rotate(PI/2);
  const plate=[[0,-18],[13,-10],[16,0],[13,10],[0,18],[-13,10],[-16,0],[-13,-10],[0,-18]];
  if(!lit) {
    polygon(g,'#29263f',plate);
    circle(g,12,'#6a5b62',1.5);
  }
  inlay(g,plate,lit,gilt,1.3);
  if(!lit) {
    diamond(g,0,-15,2,1.6,gilt);
    diamond(g,0,15,2,1.6,gilt);
  }
  g.rotate(-crests[index]-PI/2);
  for(const points of runeGlyphs[index]) inlay(g,points,lit,'#cfade4',1.65);
  g.restore();
}

function carvings(g,lit) {
  g.save();
  g.scale(1,pitch);
  for(let j=0;j<6;j++) {
    g.save();
    g.rotate(j*PI/3);
    petal(g,lit);
    g.restore();
  }
  for(let i=0;i<24;i++) {
    const a=i*PI/12;
    if(i%4===2) continue;
    g.save();
    g.rotate(a);
    if(i%4===0) {
      // Broken and unbroken bronze bars cut into the outer band.
      for(let j=0;j<3;j++) {
        const x=123+j*4;
        if((i/4+1)&(1<<j)) {
          inlay(g,[[x,-8],[x,-2]],lit,gilt,1.55);
          inlay(g,[[x,2],[x,8]],lit,gilt,1.55);
        } else inlay(g,[[x,-8],[x,8]],lit,gilt,1.55);
      }
    } else {
      inlay(g,[[127,-13],[127,-8],[123,-4],[127,2],[131,-3],[127,-6]],lit,bronze);
      inlay(g,[[127,13],[127,8],[131,4],[127,-2],[123,3],[127,6]],lit,bronze);
    }
    g.restore();
  }
  if(!lit) for(let i=0;i<crests.length;i++) cartouche(g,i,false);
  g.restore();
}

// Sample the paired cubic curves by distance. The moving bead and the groove
// share these points, including the two branches around the south stele.
function channel(index,side) {
  const [sx,sy]=seats[index];
  const profile=index===2 ?
    [[0,sy],[25,sy],[40,sy-8],[40,62],[40,39],[12,44],[12,20]] :
    [[Math.abs(sx),sy],[88,sy],[96,-19],[77,-19],[63,-19],[57,-28],[39,-14]];
  const points=[];
  let length=0;
  for(let k=0;k<=80;k++) {
    const leg=k<=40?0:1,t=k/40-leg,v=1-t;
    const [a,b,c,d]=profile.slice(leg*3,leg*3+4);
    const cubic=i=>a[i]*v**3+3*b[i]*v*v*t+3*c[i]*v*t*t+d[i]*t**3;
    const x=side*cubic(0),y=cubic(1);
    if(k) length+=Math.hypot(x-points[k-1].x,(y-points[k-1].y)/pitch);
    points.push({x,y,length});
  }
  let k=1;
  const samples=Array.from({length:65},(_,j)=>{
    const distance=j/64*length;
    while(k<80 && points[k].length<distance) k++;
    const a=points[k-1],b=points[k],u=(distance-a.length)/(b.length-a.length);
    return [a.x+(b.x-a.x)*u,a.y+(b.y-a.y)*u];
  });
  return {index,samples};
}
const paths=[channel(0,-1),channel(1,1),channel(2,-1),channel(2,1)];

function groove(g,{samples}) {
  outline(g,samples,ink,8.8,false);
  outline(g,samples,'#937255',6.6,false);
  outline(g,samples,'#382b47',5,false);
  outline(g,samples,'#171d38',3.4,false);
  outline(g,samples,'#786097',1.1,false);
  for(const j of [20,38,54]) {
    const [x,y]=samples[j],[u,v]=samples[j+1];
    g.save();
    g.translate(x,y);
    g.rotate(Math.atan2(v-y,u-x));
    const size=j===38?5:3;
    diamond(g,0,0,size+2,size+1.2,ink);
    diamond(g,0,0,size+1,size+.2,gilt);
    diamond(g,0,0,size,size-.7,'#34314e');
    diamond(g,0,0,size-1.4,size-1.8,'#9b86b2');
    g.restore();
  }
}

function paving(g) {
  stone(g);
  carvings(g,false);
  for(const route of paths) groove(g,route);
  for(const [x,y] of seats) {
    ellipse(g,ink,x,y,24,12);
    ellipse(g,'#65596a',x,y,22.5,10.8);
    arc(g,x,y,22,10.8,0,TAU,bronze,1.4);
    for(let i=0;i<16;i++) {
      const a=i*TAU/16;
      diamond(g,x+22*cos(a),y+10.8*sin(a),1.5,1,i%4?ink:gilt);
    }
    ellipse(g,'#19182f5e',x+5,y+4,22,10);
    wash(g,x,y,31,15,'#160f30eb');
  }
  wash(g,5,7,62,33,'#0f0b25b9');
  ellipse(g,'#15152670',3,5,pedestal.rx+4,pedestal.ry+4);
}

function radiance(g) {
  g.shadowColor='#3997ff';
  g.shadowBlur=9;
  carvings(g,true);
  for(const r of [56,115,138]) {
    arc(g,0,0,r,r*pitch,0,TAU,'#50dfff',1);
  }
  g.shadowBlur=0;
  // A dormant seal keeps its engraving even when its neighbours flare.
  g.globalCompositeOperation='destination-out';
  for(const route of paths) outline(g,route.samples,'#000',7,false);
  for(const a of crests) ellipse(g,'#000',...ground(127,a),15,9);
}

// Keep the luminous bloom soft, but resolve the cuts in the stone at 4x.
function bake(paint,density=4) {
  const image=canvas(halfW*2*density,halfH*2*density),g=image.getContext('2d');
  g.setTransform(density,0,0,density,halfW*density,halfH*density);
  g.lineJoin='round';
  g.lineCap='round';
  paint(g);
  return image;
}

let floor,light,openFloor;
export function drawOpenPaving(ctx) {
  openFloor??=bake(g=>{
    stone(g);
    carvings(g,false);
  });
  ctx.drawImage(openFloor,cx-halfW,cy-halfH,halfW*2,halfH*2);
}

export function drawSealPaving(ctx) {
  floor??=bake(paving);
  ctx.drawImage(floor,cx-halfW,cy-halfH,halfW*2,halfH*2);
}

function trace(g,samples,start,end,color,width) {
  if(start>=end) return;
  g.beginPath();
  for(let k=start;k<=end;k++) g.lineTo(...samples[k]);
  g.lineWidth=width;
  g.strokeStyle=color;
  g.stroke();
}

function current(g,{samples,index},state,phase) {
  const lead=state.leads[index];
  if(lead<=0) return;
  const reached=Math.round(64*lead);
  const incoming=lead<1;
  const crest=incoming?lead:(phase*2+index/3)%1;
  const strength=Math.max(state.pulses[index],state.flare);
  g.save();
  g.globalCompositeOperation='lighter';
  trace(g,samples,0,reached,'#5134c743',6.5);
  trace(g,samples,0,reached,'#1795cf98',1.3);
  if(strength>0) {
    g.save();
    g.globalAlpha*=strength;
    trace(g,samples,0,reached,'#3ea8fcc0',3.4);
    wash(g,...samples[55],16,10,'#498affaa');
    g.restore();
  }
  for(const j of [20,38,54]) {
    if(j>reached) continue;
    const [x,y]=samples[j];
    wash(g,x,y,8,5,'#327dff68');
    diamond(g,x,y,j===38?2.4:1.4,j===38?1.8:1.1,'#69bde2');
  }
  if(!state.reduced) {
    // The leading light splits around the stele. A short tail follows it
    // through every curve, then the full groove holds a slower current.
    const head=Math.round(64*crest);
    g.globalAlpha*=incoming?1:Math.min(1,crest*7,(1-crest)*7,state.runes[index]*2);
    for(let j=0;j<4;j++) {
      trace(g,samples,Math.max(0,head-21+5*j),head,'#3a8eff58',4.5-j);
    }
    // Two streams cross in the groove and converge at the travelling tip.
    for(const sign of [-1,1]) {
      g.beginPath();
      for(let k=Math.max(0,head-24);k<=head;k++) {
        const [x,y]=samples[k],[u,v]=samples[Math.max(0,k-1)];
        const offset=sign*sin((head-k)*.25)*sin((head-k)*PI/24)*2.8;
        const angle=Math.atan2(v-y,u-x);
        g.lineTo(x+sin(angle)*offset,y-cos(angle)*offset);
      }
      g.lineWidth=.95;
      g.strokeStyle=sign===1?'#88e9ff':'#bc7eff';
      g.stroke();
    }
    const [ax,ay]=samples[head],[bx,by]=samples[Math.min(64,head+1)];
    const x=ax+(bx-ax)*(crest*64-head),y=ay+(by-ay)*(crest*64-head);
    wash(g,x,y,14,9,'#68dbffd9');
    diamond(g,x,y,3.6,2.4,'#edffff');
    if(incoming) pixel(g,x,y-3,1,7,'#c4ffff');
  }
  g.restore();
}

function orbit(g,r,a,amplitude) {
  g.save();
  g.globalAlpha*=amplitude;
  for(let k=0;k<3;k++) {
    const end=a+k*TAU/3;
    for(let j=0;j<4;j++) {
      arc(g,0,0,r,r*pitch,end-.46+j*.10,end,'#6fbbff62',1.7-.24*j);
    }
    const [x,y]=ground(r,end);
    wash(g,x,y,10,6,'#4aa9ffb3');
    diamond(g,x,y,3.2,1.9,'#e1ffff');
  }
  g.restore();
}

function wave(g,t) {
  const r=49+114*(1-(1-t)**2);
  g.save();
  g.globalAlpha*=sin(t*PI)**.65;
  for(const [offset,w,color] of [[-5,11,'#6547e13a'],[-1,4,'#238bff63'],[0,1.45,'#abffff']]) {
    arc(g,0,0,r+offset,(r+offset)*pitch,0,TAU,color,w);
  }
  for(let j=0;j<36;j++) {
    const angle=j*TAU/36;
    const [x,y]=ground(r,angle);
    const [u,v]=ground(r-(j%3?6:14),angle);
    outline(g,[[x,y],[u,v]],'#bddeffad',.9,false);
    if(j%3===0) {
      wash(g,x,y,11,7,'#72cdff8d');
      diamond(g,x,y,4,2.5,'#e1ffff');
    }
  }
  g.restore();
}

function awakenCrest(g,i,state,breath) {
  const t=state.runes[i];
  if(!t) return;
  const [x,y]=ground(127,crests[i]);
  const power=Math.max(state.pulses[i],state.flare);
  g.save();
  g.globalAlpha*=Math.min(1,t*2)*(.43+.09*breath+.48*power);
  wash(g,x,y,30,19,'#3297ffdb');
  g.scale(1,pitch);
  cartouche(g,i,true);
  g.restore();
}

function igniteSector(g,index,progress,strength) {
  const a=axis[index],r=56+58*progress;
  g.save();
  g.globalAlpha*=strength;
  const [x,y]=ground(r,a);
  wash(g,x,y,45,24,'#3a89ff8c');
  for(const side of [-1,1]) {
    const [px,py]=ground(106,a+side*PI/6);
    wash(g,px,py,21,13,'#489efd92');
    diamond(g,px,py,4,2.2,ice);
  }
  for(let j=0;j<3;j++) {
    const span=.72-j*.16;
    arc(g,0,0,r,r*pitch,a-span,a+span,'#50ceff65',2.5-j*.8);
  }
  g.restore();
}

function starDust(g,progress) {
  // Each wisp is born on one of the engraved tips, just behind the wave.
  for(let j=0;j<6;j++) {
    const a=j*PI/3;
    for(let k=0;k<5;k++) {
      const t=(progress-.17-.055*k)/.59;
      if(t<=0 || t>=1) continue;
      const [x,y]=ground(106+t*(9+k),a+.11*(k-2)*sin(t*PI));
      const lift=t*(13+3*k);
      g.save();
      g.globalAlpha*=sin(PI*t)*.87;
      if(k%2===0) wash(g,x,y-lift,4,7,'#579fffa8');
      pixel(g,x,y-lift,1,k===2?3:1,k%2?ice:'#dad3ff');
      g.restore();
    }
  }
}

export function drawSealLight(ctx,state,time) {
  const {charge,pulses,arrival,flare,release,reduced}=state;
  const phase=reduced?0:time%5/5;
  const power=Math.max(.14*arrival,flare);
  const breath=reduced?.5:.5+.5*sin(phase*TAU*3);
  ctx.save();
  ctx.translate(cx,cy);
  ctx.lineJoin='round';
  ctx.lineCap='round';
  light??=bake(radiance,2);
  ctx.save();
  ctx.globalCompositeOperation='lighter';
  ctx.globalAlpha*=Math.min(1,.035+.035*breath+.14*charge+.76*power);
  ctx.drawImage(light,-halfW,-halfH,halfW*2,halfH*2);
  ctx.restore();

  for(const route of paths) current(ctx,route,state,phase);
  ctx.globalCompositeOperation='lighter';
  for(const [i,[x,y]] of seats.entries()) {
    if(!state.leads[i]) continue;
    awakenCrest(ctx,i,state,breath);
    const lead=state.leads[i];
    wash(ctx,x,y,31,16,'#1678ee62');
    arc(ctx,x,y,22,10.8,0,TAU,'#47b3efba',1.2);
    if(lead<1) {
      ctx.save();
      ctx.globalAlpha*=1-lead;
      arc(ctx,x,y,22+14*lead,11+8*lead,0,TAU,ice,1.25);
      ctx.restore();
    }
    if(pulses[i]>0) igniteSector(ctx,i,state.runes[i],pulses[i]);
  }
  if(!reduced) {
    orbit(ctx,116,TAU*phase,.24+charge*.30+power*.26);
    orbit(ctx,56,-TAU*phase,.30+.50*power);
    if(release>0) {
      wave(ctx,release);
      starDust(ctx,release);
    }
  }
  if(flare>0) {
    ctx.globalAlpha*=flare;
    wash(ctx,0,0,134,82,'#1971ff9e');
    for(let j=0;j<6;j++) {
      const [x,y]=ground(106,j*PI/3);
      wash(ctx,x,y,24,16,'#3783eea9');
      diamond(ctx,x,y,4,2.7,ice);
    }
  }
  ctx.restore();
}
