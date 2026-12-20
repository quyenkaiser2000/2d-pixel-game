import {clamp,pixel,polygon,randomFrom} from '../engine/pixels.js';
import {contour,outline,path} from './tong-mon/inlay-art.js';
import {iceFringe} from './snow-rime.js';

// The same beds wrap around a shoulder. Only the exposed planes catch
// light from the upper left. Adjacent ranges have different mineral tones.
export const stoneTones=[
  ['#101d34','#172b43','#243d57','#33536e','#496c86','#63869d','#85a6ba','#abc5d6'],
  ['#101d33','#1c3048','#2b455d','#3e5d74','#557389','#708da2','#92adc2','#c2d6e1'],
  ['#101e35','#163045','#214459','#305b70','#497788','#668fa2','#8eb8c6','#b7d7df']
];
const line=(g,p,c,w=1)=>outline(g,p,c,w,false);
const mix=([x,y],[u,v],t)=>[x+(u-x)*t,y+(v-y)*t];
const shift=(points,dx,dy)=>points.map(([x,y])=>[x+dx,y+dy]);
const fill=(g,points,c)=>{
  contour(g,points,true,.21);
  g.fillStyle=c;
  g.fill();
};


// Frost clings to the leading lip, with short wind-scoured runs of
// blue ice between the banks. Marks on top follow the foreshortened plane.
function powder(g,back,lip,depth,rand) {
  const x0=lip[0][0],w=lip.at(-1)[0]-x0;
  if(w<5 || depth<1) return;
  const yAt=(points,x)=>{
    const i=points.findIndex(p=>p[0]>=x);
    if(i<0) return points.at(-1)[1];
    if(i===0) return points[0][1];
    const a=points[i-1],b=points[i];
    return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);
  };
  // Short stepped highlights and pockets of uncovered shale.
  for(let j=0;j<w*.29;j++) {
    const x=x0+w*rand(),y=yAt(back,x),room=yAt(lip,x)-y;
    const t=rand(),v=y+room*t,r=(1+rand()*5)*Math.min(1,room/5);
    const rim=t<.3 || t>.87;
    const c=rim && rand()<.32;
    polygon(g,c?'#6e97b1a6':'#88b6db52',[[x-r,v],[x-r*.58,v-r*.39],[x+r*.67,v-r*.56],[x+r,v],[x-r*.1,v+r*.38]]);
    pixel(g,x-r*.67,v-r*.42,r*1.4,1,c?'#abcadd':'#ffffffc0');
  }
  for(let i=0;i<w/14;i++) {
    const x=x0+rand()*w,y=yAt(lip,x)-depth*(.45+rand()*.8);
    const run=[[x-8,y+1],[x-2,y-1],[x+3,y-.6],[x+7,y-1.85]];
    line(g,run,'#98b9d694',.82);
    line(g,shift(run,0,1),'#fbffff',1);
  }
}

function shelfFrost(g,points,depth,rand) {
  for(let i=1;i<points.length;i++) {
    const a=points[i-1],b=points[i];
    if(Math.abs(b[1]-a[1])>Math.abs(b[0]-a[0])*.85 || rand()<.25) continue;
    const r=Math.min(depth*1.19,5.7);
    const [x,y]=mix(a,b,.41+rand()*.21);
    const run=[a,[x-r*.42,y-r*.25],[x+r*.58,y],b];
    line(g,shift(run,.7,r*.37),'#7babc9',1.37);
    line(g,run,'#d1eafa',1.64);
    pixel(g,x-r*.66,y-.44,r*1.37,1,'#ffffff');
    if(rand()>.53) pixel(g,x+r*.5,y+.7,1,r*.42+1,'#b7ebfc');
  }
}

// A broken cornice, thicker on its lee side. The downhill edge is
// sampled once for the underside, the powder cap and the roots of the ice.
function cornice(g,front,back,depth,room,rand,tips) {
  const lip=[],crest=[],underside=[];
  const x0=front[0][0],w=front.at(-1)[0]-x0;
  const wind=rand()*6.28;
  for(let i=1;i<front.length;i++) {
    const a=front[i-1],b=front[i];
    const steps=Math.max(1,Math.ceil((b[0]-a[0])/3.6));
    for(let j=i===1?0:1;j<=steps;j++) {
      const [x,v]=mix(a,b,j/steps);
      const u=(x-x0)/w;
      const thickness=depth*(.65+.18*Math.sin(wind+u*10)+rand()*.31);
      const y=v+depth*((rand()-.5)*.4+.16*Math.cos(u*27+wind));
      lip.push([x,y-thickness*.51]);
      crest.push([x,y-thickness*(.72+rand()*.19)]);
      underside.push([x,y+thickness*(.24+rand()*.24)]);
    }
  }
  const shape=[...back,...lip.slice().reverse()];
  const lower=underside.slice().reverse();
  fill(g,[...lip,...shift(lower,1,depth*.32+1)],'#0a223cb0');
  // Long icicles only grow under a free edge. Leave bare sections of rock
  // between drip sites, and never extend a point through the shelf below.
  if(room>7 && w>8) {
    const groups=Math.min(4,Math.ceil(.46+rand()*w/25));
    for(let j=0;j<groups;j++) {
      const center=(j+.14+rand()*.72)/groups;
      const span=Math.min(.23,11/w),count=2+Math.floor(rand()*4);
      const reach=Math.min(room*.94,depth*(2.68+rand()*3.85),34);
      for(let k=0;k<count;k++) {
        const u=clamp(center+span*(2*k/(count-1)-1),.04,.95);
        const x=x0+u*w;
        const n=underside.findIndex(([a])=>a>x);
        if(n<1) continue;
        const p=underside[n-1],q=underside[n];
        const [,y]=mix(p,q,(x-p[0])/(q[0]-p[0]));
        const h=reach*(.22+rand()*.78),r=Math.min(.6+h*.115,2.37);
        iceFringe(g,x,y-depth*.39,r,h);
        if(h>9 && k===1) tips.push([x,y+h*.25]);
      }
    }
  }
  fill(g,[...lip,...lower],'#5482a6');
  fill(g,[...lip,...shift(lower,-.3,-depth*.37)],'#98c3df');
  fill(g,shape,'#c6def1');
  fill(g,[...back,...crest.slice().reverse()],'#dbeaf8');
  const reflection=lip.map(([x,y],i)=>[x,y-depth*(.16+.32*Math.sin(i*.87+wind)**2)]);
  fill(g,[...reflection,...lip.slice().reverse()],'#adcee947');
  line(g,crest,'#f9fefe',.62+depth*.087);
  g.save();path(g,shape);g.clip();
  const minY=Math.min(...back.map(p=>p[1]));
  const height=Math.max(...lip.map(p=>p[1]))-minY;
  for(let j=0;j<w*height/14;j++) {
    const u=rand();
    pixel(g,x0+u*w,minY+rand()*height,1+rand()*4,1,u+rand()>.99?'#8fb6d055':'#ffffffc9');
  }
  const detail=randomFrom(Math.floor(x0*1237+minY*3517));
  powder(g,back,lip,depth,detail);
  g.restore();
  shelfFrost(g,lip,depth,detail);
}

// Thin frost feathers and isolated mineral seams stay inside the rock
// plane. They break up long drops without turning every cut into a stripe.
function weather(g,at,w,h,rand) {
  if(h<13 || w<4) return;
  const n=Math.ceil(w*h/190);
  for(let j=0;j<n;j++) {
    const u=rand(),v=rand();
    const [x,y]=at(u,v);
    const lit=rand()<.42;
    for(let i=0;i<7;i++) {
      pixel(g,x+rand()*6-3,y+rand()*6-3,1+rand()*2,1,lit?'#bae2f555':'#0b1b327a');
    }
  }
  if(h>20 && rand()<.62) {
    const u=rand(),v=.13+rand()*.67;
    const start=at(u-.3,v+.02),half=at(u,v),end=at(u+.29,v-.04);
    const span=[start,half,end];
    line(g,shift(span,.8,1.25),'#0b2138b5',1.83);
    line(g,span,'#91bad4',1.4);
    line(g,[start,half],'#d0effb',1.15);
    pixel(g,half[0],half[1]-.62,1.9,1,'#ffffff');
  }
  if(h>30 && rand()<.14) {
    const seam=[at(.3,.72),at(.5,.62),at(.47,.45),at(.81,.27),at(.72,.21)];
    line(g,seam,'#5fd7e744',4.6);
    line(g,seam,'#7cdae7c4',1.21);
    line(g,seam.slice(1,3),'#c3ffff',.84);
  }
}

// Split stone planes on their own local axes so the mineral seams turn
// around corners rather than lying flat across the whole screen.
export function facet(g,a,b,c,d,tone,colors,rand,beds,alpine=true) {
  const at=(s,t)=>mix(mix(a,b,s),mix(d,c,s),t);
  const width=Math.max(c[0]-d[0],b[0]-a[0]),h=Math.max(c[1]-b[1],d[1]-a[1]);
  const face=[a,b,c,d];
  polygon(g,colors[tone],face);
  if(width<2 || h<3) return;
  g.save();path(g,face);g.clip();
  // Freshly split surfaces and long dark clefts alternate with scuffed
  // areas. The low edge of a cut reflects the blue light off the snow.
  const cut=.13+.68*rand(),knee=.37+rand()*.33;
  polygon(g,colors[tone-1]+'d9',[a,at(cut,.03),at(cut*.69,knee),at(cut*.9,knee+.06),at(cut*.36,1),d]);
  polygon(g,'#1526475e',[a,b,at(.9,.17),at(cut,.09),at(.18,.21)]);
  polygon(g,colors[tone+1]+'91',[at(cut,.03),at(cut+.22,.09),at(cut*.69,knee),at(cut*.36,1),at(cut*.56,.52)]);
  for(let i=0;i<width*h/150;i++) {
    const u=rand(),v=rand(),w=.02+rand()*.17,length=.04+rand()*.36;
    polygon(g,rand()>.5?'#d1eaff26':'#07152d49',
      [at(u,v),at(u+w,v-.05),at(u+w*.6,v+length),at(u-.04,v+length*.83)]);
  }
  if(width>5 && h>7) {
    for(const v of beds) {
      const u=.24+rand()*.48;
      const seam=[at(0,v),at(u-.12,v-.056),at(u,v+.009),at(u+.17,v-.019),at(1,v)];
      line(g,shift(seam,-.3,1.1),alpine?'#b9e1ed73':'#8dac9760',.82);
      line(g,seam,alpine?'#0c1e32c7':'#142a2e80',.93);
      if(rand()<.44) line(g,[seam[2],at(u-.13,v+.14),at(u-.08,v+.21),at(u-.16,v+.4)],'#0b1f349e',.87);
    }
    line(g,[a,at(.04,.26),at(.12,.32),at(.04,.62),d],'#0a1c35b8',1.4);
    if(alpine && tone>=3) line(g,[at(.11,.33),at(.1,.59),at(.066,.63)],'#acd2de9e',1);
  }
  for(let j=0;j<width*h/32;j++) {
    const [x,y]=at(rand(),rand());
    pixel(g,x,y,1+rand()*2.7,1,j%2?'#a6d1ee5a':'#07172664');
  }
  if(alpine)weather(g,at,width,h,randomFrom(Math.floor(a[0]*1007+b[1]*723)));
  g.restore();
}

// One outcrop with a back slope, a broken upper rim and a wider foot.
// Project several cross sections. The joining points are shared exactly
// between adjacent sides, including the recessed strip beneath a ledge.
export function shoulder(g,block,colors,rand,tips,foot,cover=cornice) {
  const {x,y,w,d,h,lean,cap,tilt,rank}=block;
  const n=Math.max(4,Math.min(9,Math.round(w/8)));
  const ribs=Array.from({length:n+1},(_,i)=>{
    const u=i===0?-1:i===n?1:(i+(rand()-.5)*.49)*2/n-1;
    return {u,depth:Math.sqrt(Math.max(0,1-u*u))*(.76+rand()*.34),
      top:(rand()-.48)*Math.min(8,h*.14),joint:(rand()-.46)*Math.min(6,h*.11)};
  });
  const section=(t,s,offset)=>ribs.map(({u,depth,top,joint},i)=>{
    const rise=t*(top+u*tilt)+(t===1?0:joint);
    const dx=(i===0 || i===n?0:rand()-.5)*Math.min(4,w/n);
    return [x+t*lean+s*w*u+dx,y+d*s*depth-h*t+rise+offset];
  });
  const bottom=section(0,1,0);
  // Sink front blocks into the bank and keep the higher layers behind
  // the same contact line. A flat cut at the rim would expose air below.
  for(const p of bottom) {
    const ground=foot(p[0]);
    p[1]=rank===2?clamp(p[1],ground-3,ground+.62):Math.min(ground,p[1]);
  }
  const rim=section(1,cap,0);
  const terrace=h>22 && w>15;
  const tier=.24+rand()*.42;
  const waist=terrace?section(tier,.81+rand()*.15,0):bottom;
  const neck=terrace?waist.map(([u,v])=>[u+(x+lean*tier-u)*.095,v-Math.min(4,h*.081)]):bottom;
  // Omit reflections belonging to rock hidden by this nearer shoulder.
  for(let j=tips.length-1;j>=0;j--) {
    const [px,py]=tips[j];
    if(Math.abs(x-px)<w+2 && py<y+d && py>y-h-d-Math.abs(tilt)-6) tips.splice(j,1);
  }
  // Fill each tier behind its facets to keep subpixel joins opaque.
  polygon(g,colors[0],[...rim,...bottom.slice().reverse()]);
  const bands=terrace?[[bottom,waist],[waist,neck],[neck,rim]]:[[bottom,rim]];
  for(const [j,[base,edge]] of bands.entries()) {
    const top=j===bands.length-1;
    const beds=terrace && j===1?[]:h<27?[.32+rand()*.45]:[.23+rand()*.16,.62+rand()*.15];
    for(let i=0;i<n;i++) {
      const a=edge[i],b=edge[i+1],c=base[i+1],p=base[i];
      const normal=(b[1]-a[1]+c[1]-p[1])/Math.max(2,b[0]-a[0]+c[0]-p[0]);
      const light=Math.atan(normal)*1.61+(top?.35:-.25)+(rank===0?.47:0);
      const tone=clamp(Math.round(2.9+light+rand()-.5),1,6);
      if(terrace && j===1) polygon(g,colors[4],[a,b,c,p]);
      else facet(g,a,b,c,p,tone,colors,rand,beds,cover===cornice);
    }
  }
  if(terrace) {
    const start=Math.floor(rand()*(n-1)),end=Math.min(n,start+1+Math.ceil(rand()*3));
    const lip=waist.slice(start,end+1);
    cover(g,lip,neck.slice(start,end+1),Math.min(3.9,h*.083),h*tier-2,rand,tips);
  }
  // Upper plane narrows into a chipped skyline. The deep edge catches
  // powder; dark shale remains visible at the broken sides.
  const thickness=Math.min(h*.27,1.54+w*.107);
  const back=rim.map(([u,v],i)=>[u+(x+lean-u)*.09,
    v-(.26+ribs[i].depth*1.55)*d*cap-thickness*(.64+rand()*.65)]);
  polygon(g,colors[5],[...back,...rim.slice().reverse()]);
  const room=h*(terrace?1-tier:1)-3;
  cover(g,rim,back,thickness,room,rand,tips);
  const middle=Math.floor(n*.5);
  return mix(back[middle],rim[middle],.48);
}
