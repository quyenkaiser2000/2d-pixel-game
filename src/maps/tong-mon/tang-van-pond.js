import {ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {arc,diamond,outline,TAU,wash} from './inlay-art.js';
import {islandStructures,libraryBankScale,libraryPond,libraryPondLamps,libraryPondRim as rim,libraryPondWaterline as water} from './island-layout.js';
import {drawMoonLotus} from './moon-lotus.js';
import {archiveKoi} from './tang-van-koi.js';
import {drawPondKoi} from './pond-koi.js';

const {x:cx,y:cy}=libraryPond;
const pitch=.6,ink='#201e3e',gilt='#d9a969',ivory='#ffe6ae';
const stroke=(g,a,b,c,w=1)=>outline(g,[a,b],c,w,false);
const mix=([x,y],[u,v],t)=>[x+(u-x)*t,y+(v-y)*t];
const blossoms=[[3226,580,.79,1],[3301,568,.57,0],[3332,631,.93,3],[3308,649,.59,2],[3204,616,.67,4]];

function stonework(g) {
  const rng=randomFrom(4571);
  for(const {lip,edge,foot,line} of rim) {
    // The solid underlay closes the triangular sliver at a change of slope.
    polygon(g,ink,[lip,edge,foot,line]);
  }
  for(let i=0;i<rim.length;i++) {
    const a=rim.at(i-1),b=rim[i];
    const count=Math.ceil(Math.hypot(a.edge[0]-b.edge[0],(a.edge[1]-b.edge[1])/pitch)/23);
    const near=b.edge[0]<a.edge[0];
    for(let j=0;j<count;j++) {
      const pair=key=>[mix(a[key],b[key],j/count),mix(a[key],b[key],(j+1)/count)];
      const [p,q]=pair(near?'edge':'lip'),[r,s]=pair(near?'foot':'line');
      const along=t=>[mix(p,r,t),mix(q,s,t)];
      polygon(g,ink,[p,q,s,r]);
      polygon(g,near?'#64577b':'#454260',[...along(.18),...along(.83).reverse()]);
      stroke(g,...along(.35),near?'#a18b92':'#807699',.84);
      stroke(g,...along(.83),near?'#373153':'#1b3452',1.25);
      if(!near) stroke(g,r,s,'#89b8ccba',.9);
      stroke(g,p,r,ink,.92);

      const [l,m]=pair('lip'),[u,v]=pair('edge');
      const course=t=>[mix(l,u,t),mix(m,v,t)];
      polygon(g,['#79718d','#96879d','#89809a','#7e748f'][Math.floor(rng()*4)],[l,m,v,u]);
      stroke(g,...course(.82),'#b1a2b1',1.04);
      stroke(g,...course(.34),'#433a62',1.9);
      stroke(g,...course(.34),gilt,.68);
      stroke(g,l,m,near?'#ede1c6':'#554765',1.28);
      stroke(g,u,v,near?'#413958':'#e1d2be',1.15);
      for(let k=0;k<4;k++) {
        const [x,y]=mix(...course(.54+rng()*.18),rng());
        g.fillStyle=k%2?'#392e5255':'#ded5cc80';
        g.fillRect(x,y,.5+1.8*rng(),.57);
      }
      stroke(g,l,u,ink,1.1);
      stroke(g,mix(l,m,.06),mix(u,v,.06),'#ffe3bb9c',.76);
    }
  }
  // A folded brass clasp straddles each joint between the long runs.
  for(const {lip,edge} of rim) {
    const [x,y]=mix(lip,edge,.5);
    g.save();g.translate(x,y);g.scale(1,pitch);
    g.rotate(Math.atan2((edge[1]-lip[1])/pitch,edge[0]-lip[0]));
    const clasp=[[-5,-2.7],[-2,-3],[0,-5.8],[2,-3],[5,-2.7],[5,2.7],[2,3],[0,5.8],[-2,3],[-5,2.7]];
    polygon(g,ink,clasp);outline(g,clasp,gilt,.83);
    diamond(g,0,0,4,3.3,ivory);
    diamond(g,0,0,2.9,2.3,'#6d5390');
    diamond(g,-.4,-.15,1.5,1.1,'#ffd6fe');
    g.restore();
  }
}

let mask;
function clipWater(g) {
  if(!mask) {
    mask=new Path2D();
    for(const p of water) mask.lineTo(...p);
    mask.closePath();
  }
  g.clip(mask);
}

function inkBed(g) {
  const rng=randomFrom(8119);
  const grad=g.createLinearGradient(cx-12,cy-65,cx+6,cy+78);
  for(const [n,c] of [[0,'#17203e'],[.32,'#34315c'],[.62,'#1c3052'],[1,'#3f7290']]) grad.addColorStop(n,c);
  polygon(g,grad,water);
  wash(g,cx,cy,85,60,'#080e2be8');
  wash(g,cx+52,cy-21,61,44,'#9470cb92');
  wash(g,cx-48,cy+32,60,33,'#4dc3bb61');
  // Cobbles are visible only on the shallow shelf under the wall.
  for(let i=0;i<water.length;i++) {
    for(let j=0;j<16;j++) {
      const p=mix(water.at(i-1),water[i],rng());
      const [x,y]=mix(p,[cx,cy],rng()**2*.21);
      const r=.8+3.5*rng();
      ellipse(g,'#0b132a8c',x+.4,y+.85,r+.45,r*.55);
      ellipse(g,j%2?'#596e9887':'#466b8580',x,y,r,r*.51);
      arc(g,x,y,r*.85,r*.42,3.65,5.31,'#a2ced083',.58);
    }
  }
  for(let i=0;i<164;i++) {
    const x=cx+rng()*206-103,y=cy+rng()*158-79;
    g.fillStyle=i%3?'#c1c9ff23':'#100f393d';
    g.fillRect(x,y,.77+rng()**2*11,.36+rng()*.64);
  }
  for(const [x,y,s] of blossoms) wash(g,x+1,y+3,26*s,13*s,'#05162adb');
  for(const [w,tint] of [[15,'#0e19345c'],[7,'#19142e86'],[2,'#0c182dcb']]) outline(g,water,tint,w);
}

export function drawArchivePond(g) {
  g.save();
  g.lineJoin='round';
  const foot=libraryPond.outline;
  outline(g,foot,'#1b142e4f',8);
  outline(g,foot,'#18163191',3.2);
  polygon(g,ink,foot);
  polygon(g,ink,rim.map(r=>r.edge));
  g.save();clipWater(g);
  inkBed(g);
  g.restore();
  stonework(g);
  g.restore();
}

// The eastern bays of the west wing reach over the water. The arch
// and eaves darken their traces where they meet the small cross waves.
const wing=islandStructures.find(item=>item.id==='library-west');
function windowReflections(g,t) {
  const a=g.globalAlpha;
  for(let i=0;i<24;i++) {
    const phase=t*1.8-i*.57;
    const x=wing.x+1.6*Math.sin(phase)+.94*Math.cos(i*2.8+t);
    const y=wing.y+56+i*1.64+.32*Math.sin(phase);
    g.globalAlpha=a*(.23+.14*Math.sin(i*4+t*1.2))*(1-i/26);
    if(i<13) {
      for(const u of [21,26,31,42,47,52,56]) {
        g.fillStyle=(i+u)%4?'#ffcb81':'#ffebaa';
        g.fillRect(x+u,y,(u%3)+2.48,.96);
      }
    } else {
      g.fillStyle=i===13?'#fae394':'#9074ce';
      g.fillRect(x+16,y,44-(i-14),1);
    }
  }
  g.globalAlpha=a;
}

// Both lamps now stand on the far side, behind the dry stone surround.
// Clip each reflection at the waterline rather than moving the wick to the rim.
function reflections(g,t) {
  const a=g.globalAlpha;
  for(const [x,y] of libraryPondLamps) {
    const imageY=y+35*libraryBankScale+2*6.4;
    if(graphics.light) wash(g,x,imageY,18+Math.sin(t*1.85+x),30,'#ffb65faa');
    for(let i=0;i<15;i++) {
      const phase=i*.87-t*1.55+x*.13;
      const px=x+1.5*Math.sin(phase)+.84*Math.cos(i*3+t*.76);
      const width=(4.7+2.3*Math.sin(phase+.65)+2.1*Math.cos(i*1.42))*(1-i/19);
      const py=imageY-7+i*1.82+.28*Math.sin(phase);
      g.globalAlpha=a*(1-i/17)*(.66+.28*Math.sin(i+t*1.8));
      g.fillStyle='#f6ad68';g.fillRect(px-width,py,width*2,1.06);
      g.fillStyle='#ffedb6';g.fillRect(px-width*.38,py-.4,width*.72,.81);
    }
    g.globalAlpha=a;
  }
}

const rng=randomFrom(3814);
const glints=Array.from({length:38},()=>({
  x:cx+(rng()-.5)*181,y:cy+(rng()-.5)*126,
  offset:rng(),speed:.11+.1*rng(),length:1+rng()**2*9
}));

export function drawArchiveWater(g,time,reduced) {
  const t=reduced?2.8:time,alpha=g.globalAlpha;
  g.save();
  clipWater(g);
  // Fish live below the lamp reflections, wind glints and floating pads.
  drawPondKoi(g,cx,cy+2,archiveKoi,reduced?16:t,reduced);
  windowReflections(g,t);
  reflections(g,t);
  for(const {x,y,offset,speed,length} of glints) {
    const age=(offset+t*speed)%1;
    const crest=Math.sin(age*Math.PI)**2;
    g.globalAlpha=alpha*.66*crest;
    g.fillStyle=offset>.78?'#edd8ff':'#acd8ee';
    g.fillRect(x+(age-.5)*8,y+.7*Math.sin(age*TAU),length*crest+.6,.72);
  }
  g.imageSmoothingEnabled=g.getTransform().a<3;
  for(const [x,y,s,index] of blossoms) {
    const sway=t*1.23+index*1.56;
    const age=(t/(5.8+index*.6)+index*.31)%1;
    const r=(6+24*(1-(1-age)**2))*s;
    g.globalAlpha=alpha*Math.min(1,age*13)*(1-age)**2;
    arc(g,x,y+1,r,r*pitch,.18,2.65,'#c6e7ffca',.81);
    arc(g,x,y+1,r,r*pitch,3.74,5.38,'#9dc9e4ab',.82);
    g.globalAlpha=alpha;
    drawMoonLotus(g,x+.67*Math.cos(sway*.57),y+.55*Math.sin(sway),s,index);
  }
  g.restore();
}
