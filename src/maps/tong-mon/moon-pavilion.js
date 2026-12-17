import {canvas,ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {gameFont} from '../../engine/game-font.js';
import {beam,column,frontRect,slab} from './architecture-materials.js';
import {arc,beveled,diamond,outline,path,TAU,wash} from './inlay-art.js';
import {stairHalfWidthAt,swordHallView} from './island-layout.js';
import {stairTreadAt} from './layout.js';
import {drawMasonryCheeks,drawMasonryFlight,drawRetainingEdge,drawStairFootShadow,moonStone} from './masonry-art.js';
import {moonPlatform,moonStairs} from './moon-layout.js';
import {jewel,stoneCourse} from './seal-stone-art.js';
import {drawGateCutaway} from './great-gate-art.js';

const ink='#101c34',blue='#203860',brass='#97633b',gold='#dfb871',glint='#fff2c6',ice='#a9eaff';
const marble={edge:'#233e60',dark:'#486084',face:'#8da7ba',light:'#cde0df',trim:'#fbf1d4'};
const enamel={edge:ink,dark:'#18304f',face:'#395b7b',light:'#688fa5',trim:gold};
const jade={edge:'#172f4c',dark:'#3f627f',face:'#9ac4c9',light:'#e0fff1',trim:glint};
const stone=['#7592a6','#99b4be','#395375','#cededc',glint];
const sides=[-1,1];
const line=(g,pts,tone,w=1)=>outline(g,pts,tone,w,false);
const shift=(pts,y)=>pts.map(([u,v])=>[u,v+y]);
const sample=(f,n=24)=>Array.from({length:n+1},(_,i)=>f(i/n));
const mix=(a,b,t)=>a+(b-a)*t;
const [stair]=moonStairs;
const {depthScale,heightScale}=swordHallView;
// Screen origin is the threshold, with the front of the deck at depth 0.
const project=(x,d,z)=>[x*(1+Math.min(0,d)*.00052),d*depthScale-z*heightScale];
const balcony={left:-59,right:59,front:-26,back:-78,z:99};
const highRoof={x:0,r:82,d:-15,b:-88,z:144,rise:25,arch:8,hip:46};
const ridgeY=project(0,(highRoof.d+highRoof.b)/2,highRoof.z+highRoof.rise)[1];
const pearlY=ridgeY-19;
export const moonPavilionLanterns=[];
export const moonLanternPulse=(x,time)=>.46+.2*Math.sin(x+time*2.3);
for(const s of sides) {
  moonPavilionLanterns.push([s*37,-44,1],[s*124,-40,.77],[s*163,-40,.77]);
}

function gradient(g,x,y,u,v,tones) {
  const color=g.createLinearGradient(x,y,u,v);
  tones.forEach((t,i)=>color.addColorStop(i/(tones.length-1),t));
  return color;
}
function fillet(g,pts,k=1) {
  line(g,pts,ink,3.8*k);
  line(g,pts,brass,2.7*k);
  line(g,shift(pts,-.42*k),gold,1.67*k);
  line(g,shift(pts,-.95*k),glint,.6*k);
}
function star(g,x,y,r,tone) {
  polygon(g,tone,[[x,y-r*1.4],[x+r*.25,y-r*.22],[x+r,y],[x+r*.25,y+r*.24],
    [x,y+r*1.4],[x-r*.25,y+r*.24],[x-r,y],[x-r*.25,y-r*.22]]);
}

// The curl and hanging fitting start on the common hip of both slopes.
function hip(g,[x,y],side,size) {
  g.save();g.translate(x,y);g.scale(side*size,size);
  const hook=new Path2D('M-11 4 Q-2 0 1 -8 Q2 -13 6 -9 Q8 -6 4 -6 Q4 2 -11 4Z');
  g.fillStyle=gold;g.strokeStyle=ink;g.lineWidth=2.1;g.stroke(hook);g.fill(hook);
  line(g,[[-8,2],[-2,-1],[1,-5],[2,-9],[4,-10]],glint,.86);
  ellipse(g,brass,4,-8,1.2,1.2);
  line(g,[[-5,3],[-5,14]],ink,2.8);
  line(g,[[-5,3],[-5,14]],gold,1);
  ellipse(g,glint,-5,8,1.48,1.48);
  jewel(g,-5,14,2.15,3.4,ice);
  diamond(g,-5,21,1.15,3.1,'#93c6e3');
  g.restore();
}

// Front pitch and the two returning pitches are sampled from the same 3D
// corners. The eave arches above the entrance and turns up at the hips.
function roof(g,{x,r,d,b,z,rise,arch=0,hip:inset},upper) {
  const big=r>60,k=big?1:.74,mid=(d+b)*.5,corner=big?18:10;
  const backOffset=upper?30:big?18:11;
  const rim=[[x-r+backOffset,b,z+4],[x-r,d-corner,z+13*k],[x-r+corner,d,z+3],
    [x+r-corner,d,z+3],[x+r,d-corner,z+13*k],[x+r-backOffset,b,z+4]];
  const left=[x-r+inset,mid,z+rise],right=[x+r-inset,mid,z+rise];
  let cap=[left,left,left,right,right,right];
  if(upper) {
    const {left:l,right:u,front:v,back:w,z:h}=upper;
    cap=[[l,w,h],[l,v-7,h],[l+7,v,h],[u-7,v,h],[u,v-7,h],[u,w,h]];
  }
  const at=(i,s,t)=>{
    const rail=j=>mix(mix(cap[i][j],cap[i+1][j],s),mix(rim[i][j],rim[i+1][j],s),t);
    const curve=Math.sin(s*Math.PI);
    const lift=i===2?arch*curve**8-5*(1-(2*s-1)**6):i===0||i===4?-9*curve:-4*curve;
    return project(rail(0),rail(1),rail(2)-4*k*Math.sin(t*Math.PI)+lift*t**3);
  };
  const far=sample(s=>project(x+(2*s-1)*(r-backOffset),b,z+4-7*Math.sin(s*Math.PI)));
  polygon(g,blue,[...far,...sample(t=>at(4,1,1-t)),...sample(t=>at(0,0,t))]);
  fillet(g,far,.7);
  const rnd=randomFrom(Math.round(871*x+302*r+z));
  for(const i of [0,4,1,3,2]) {
    const transverse=t=>sample(s=>at(i,s,t),i===2?48:16);
    const ribs=s=>sample(t=>at(i,s,t),9);
    const edge=transverse(1),center=i===2;
    const [a,c]=at(i,.5,0),[u,v]=at(i,.5,1);
    const tile=gradient(g,a,c,u,v,['#0d1c3c','#274b83','#4776a0','#2b5387','#19365e','#142749']);
    const field=[...transverse(0),...ribs(1),...edge.slice().reverse(),...ribs(0).reverse()];
    polygon(g,tile,field);
    if(!center) polygon(g,i<2?'#8ac8eb2e':'#08133470',field);
    const count=Math.ceil(Math.hypot(rim[i][0]-rim[i+1][0],rim[i][1]-rim[i+1][1])/(center?3.7:5));
    const rows=Math.max(3,Math.round(Math.hypot(u-a,v-c)/6));
    for(let j=1;j<count;j++) {
      const rib=ribs(j/count);
      line(g,rib,'#04132cb0',1.52);
      line(g,rib.map(([px,py])=>[px-.64,py]),j%4?'#94cfea99':'#d2f6ffc7',.59);
    }
    for(let j=1;j<rows;j++) {
      line(g,transverse(j/rows),'#0b1a3ba8',1.12);
      for(let n=0;n<count;n++) if(rnd()>.31)
        line(g,[at(i,(n+.06)/count,(j+.12)/rows),at(i,(n+.75)/count,(j+.12)/rows)],'#c4f1ff76',.63);
    }
    if(i===0 || i===4) {
      fillet(g,edge,.68);
      continue;
    }
    // Only cast onto the facade, leaving clear sky under the upturned tips.
    g.save();
    g.globalCompositeOperation='source-atop';
    polygon(g,gradient(g,u,v,u,v+16,[ink,'#081223bf','#09162e00']),
      [...edge,...shift(edge,17*k).reverse()]);
    g.restore();
    polygon(g,ink,[...edge,...shift(edge,6*k).reverse()]);
    line(g,shift(edge,5.5*k),gold,.93);
    line(g,shift(edge,2.4*k),'#7195af',.76);
    line(g,transverse(.9),ink,2.1);
    line(g,transverse(.9),glint,.72);
    for(let j=0;j<count;j++) {
      const [px,py]=at(i,(j+.5)/count,1);
      ellipse(g,ink,px,py,1.64,1.34);
      ellipse(g,j%3?'#8fbbd6':glint,px-.22,py-.24,1,.79);
      if(j%2===1) diamond(g,px,py+3.74*k,1.35,1.06,gold);
    }
    if(center && upper) {
      polygon(g,gradient(g,a,c,a,c+15,['#071630df','#08152c00']),[...transverse(0),...transverse(.56).reverse()]);
    }
  }
  for(const j of [0,5,2,3,1,4]) {
    const ridge=sample(t=>at(Math.min(4,j),j===5?1:0,t));
    fillet(g,ridge,j===1||j===4?k:.67*k);
    if(j===1 || j===4) hip(g,ridge.at(-1),j===1?-1:1,k);
  }
  if(!upper) {
    const peak=sample(t=>project(x+(r-inset)*(2*t-1),mid,z+rise+4*(2*t-1)**4));
    fillet(g,peak,k);
    for(const s of sides) {
      const [a,c]=peak[s===1?peak.length-1:0];
      jewel(g,a,c-1,1.52,2.4,ice);
    }
  }
  if(big) {
    const [u,v]=at(2,.5,1);
    for(const s of sides) {
      const pts=[[0,-6],[4,-4],[10,-2],[14,-4],[12,-6],[10,-4],[15,-2],[19,-2],[24,1],[29,0]];
      fillet(g,pts.map(([a,b])=>[u+a*s,v+b]),.55);
    }
    jewel(g,u,v-3,3.1,6.3,ice);
    wash(g,u,v-4,16,11,'#68c8ff77');
  }
}

function post(g,x,d,z,h,r) {
  const [u,v]=project(x,d,z),[,top]=project(x,d,z+h);
  ellipse(g,'#09152f80',u+3,v+1,r*2.8,3.2);
  column(g,project,x,d,z,h,r,jade,marble);
  const shaft=gradient(g,u-r,0,u+r,0,['#112649b5','#ecfff236','#425a744a','#0a193da3']);
  polygon(g,shaft,[[u-r,v-6],[u-r*.82,top+5],[u+r*.82,top+5],[u+r,v-6]]);
  for(const y of [v-7,top+8]) {
    line(g,[[u-r,y],[u+r,y]],ink,2);
    line(g,[[u-r,y-.3],[u+r,y-.3]],gold,.82);
  }
}

function screen(g,x,d,base,h,width) {
  const [u,v]=project(x,d,base+h*.5);
  const r=width/2-1,ry=h*heightScale/2;
  const trim=beveled(u,v,r,ry,Math.min(4,r*.52));
  const glow=gradient(g,u,v-ry,u,v+ry,['#15284f','#35718b','#90e3e8','#ebfff4','#4f9297']);
  polygon(g,glow,trim);
  outline(g,trim,ink,3.5);outline(g,trim,gold,.78);
  g.save();path(g,trim);g.clip();
  for(let i=-2;i<=2;i++) line(g,[[u+i*r/3,v-ry],[u+i*r/3,v+ry]],blue,.82);
  for(const s of sides) {
    const top=v+s*ry;
    line(g,[[u-r,top-s*4],[u-r*.52,top-s*4],[u,top-s*8],[u+r*.52,top-s*4],[u+r,top-s*4]],ink,1.28);
    line(g,[[u-r,v+s*ry*.56],[u+r,v+s*ry*.56]],blue,.9);
  }
  line(g,[[u-r,v],[u+r,v]],ink,1.4);
  diamond(g,u,v,3.45,4.2,ink);diamond(g,u,v,2.46,3,gold);diamond(g,u,v,1.64,2.1,ice);
  g.restore();
  wash(g,u,v+ry*.42,r*1.6,ry,'#99f9fa58');
}

function colonnade(g,{left:l,right:r,front:d,z},h,bays) {
  const span=(r-l)/bays;
  const axes=Array.from({length:bays+1},(_,i)=>l+span*i);
  frontRect(g,project,l,r,d-5,z,z+h,ink);
  for(let i=0;i<bays;i++) screen(g,axes[i]+span/2,d-5,z+9,h-16,span-5);
  slab(g,project,l-1,r+1,d-5,d+3,z,z+5,enamel);
  for(const x of axes) post(g,x,d,z,h,2.85);
  beam(g,project,l-3,r+3,d+2,z+h-3,axes,enamel);
}

function lamp(g,x,y,s) {
  g.save();g.translate(x,y);g.scale(s,s);
  line(g,[[0,-19],[0,14]],ink,2.9);
  line(g,[[0,-19],[0,14]],gold,1.25);
  const cage=beveled(0,0,4.3,7.8,2.5);
  polygon(g,gradient(g,-4,0,4,0,['#ad562a','#ffb758','#fffbca','#f3bd65','#a35529']),cage);
  outline(g,cage,ink,1.6);
  for(const side of sides) {
    line(g,[[side*2,-7],[side*2.7,0],[side*2,7]],brass,.65);
    ellipse(g,brass,0,side*7,3.4,1.55);ellipse(g,glint,0,side*7-.5,3.25,.64);
  }
  diamond(g,0,12,1.35,3.55,ice);
  wash(g,0,0,19,18,'#ffd3878e');
  g.restore();
}

function pearl(g,x,y,r) {
  wash(g,x,y,r*3.4,r*3.4,'#71eaffac');
  const light=g.createRadialGradient(x-r*.3,y-r*.4,.1,x,y,r);
  light.addColorStop(0,'#ffffff');
  light.addColorStop(.44,'#e3fff9');
  light.addColorStop(.85,'#83dafb');
  light.addColorStop(1,'#5080b6');
  ellipse(g,light,x,y,r,r);
  arc(g,x,y,r,r,0,TAU,'#f3ffff',.72);
}

// The hollow bronze moon cradles a luminous pearl above the summit beam.
function crown(g,x,y,k) {
  g.save();g.translate(x,y);g.scale(k,k);
  wash(g,0,-19,44,33,'#5dd4ff92');
  arc(g,0,-19,24,24,-2.67,-.26,'#cdf8ff75',.73);
  for(const s of sides) {
    star(g,s*23,-25,1.9,ice);
    star(g,s*19,-33,1.35,glint);
    arc(g,0,-19,25,25,s*.55-.25,s*.55+.25,'#fff3bcc9',.82);
  }
  for(const s of sides) {
    g.save();g.scale(s,1);
    fillet(g,[[0,0],[6,-1],[13,-5],[23,-6],[30,-12],[28,-7],[23,-4],[19,-4],[15,0]],.88);
    line(g,[[1,1],[9,-4],[11,-9],[8,-14],[7,-10],[10,-5]],glint,.92);
    jewel(g,18,-5,2.2,3.3,ice);
    g.restore();
  }
  const moon=new Path2D('M-13 -36 C-32 -22 -17 1 1 -1 C14 -2 25 -14 20 -29 C17 -10 3 -6 -8 -12 C-17 -17 -17 -27 -13 -36Z');
  g.fillStyle=gradient(g,-16,-29,13,-6,[glint,gold,'#a36a37','#fff2ad','#d5ad67']);
  g.strokeStyle=ink;g.lineWidth=3;g.stroke(moon);g.fill(moon);
  g.lineWidth=1;g.strokeStyle=glint;g.stroke(moon);
  arc(g,0,-21,18.5,17,.38,3.61,'#704529',1.32);
  jewel(g,0,-4,4.2,7,ice);
  pearl(g,1,pearlY-ridgeY,8.2);
  star(g,4,-35,4.3,glint);
  wash(g,0,-19,19,19,'#abfaff99');
  star(g,-3,-22,4.5,'#fff');
  g.restore();
}

function moonGate(g) {
  const bay=beveled(0,-30,24,20,2);
  polygon(g,gradient(g,-24,0,24,0,[ink,'#284f74',ink,'#284f74',ink]),bay);
  outline(g,bay,ink,5);outline(g,bay,gold,1.5);
  for(const s of sides) {
    outline(g,beveled(s*12,-30,10,17,3),'#c4ab73',.82);
    diamond(g,s*12,-18,2,2.3,gold);
  }
  ellipse(g,blue,0,-34,15,15);
  for(const [r,tone,w] of [[17,brass,1],[15,gold,1.6],[13,ice,.7]])
    arc(g,0,-34,r,r,0,TAU,tone,w);
  for(let i=0;i<12;i++) {
    const a=TAU*i/12;
    diamond(g,Math.cos(a)*12.8,-34+Math.sin(a)*12.8,1.1,1.1,glint);
  }
  pearl(g,0,-34,9.6);
  ellipse(g,'#20456a',3,-36,8,8);
  star(g,4,-36,3.2,glint);
  line(g,[[0,-50],[0,-10]],ink,1.5);
  for(const s of sides) arc(g,s*3.4,-21,1.57,2,0,TAU,glint,1.12);
}

function silk(g,s) {
  g.save();g.scale(s,1);
  const veil=new Path2D('M12 -55 Q17 -35 26 -28 L22 -13 L28 -15 L30 -27 L30 -57Z');
  g.fillStyle=gradient(g,16,-37,29,-44,['#d5f5ff73','#b3d8ecda','#6276a9','#e6fffa','#7897bb','#284065']);
  g.strokeStyle='#283551';g.lineWidth=1.52;g.stroke(veil);g.fill(veil);
  g.lineWidth=.87;g.strokeStyle=glint;
  g.stroke(new Path2D('M13 -54 Q18 -35 27 -28 L23 -14 M17 -56 Q21 -39 29 -28 L27 -16'));
  jewel(g,28,-28,2,2.45,ice);
  g.restore();
}

function facade(g) {
  const axes=[-72,-32,32,72];
  frontRect(g,project,-72,72,-17,0,85,ink);
  for(const s of sides) {
    for(const x of [42.5,60.5]) screen(g,s*x,-17,8,52,17);
    post(g,s*52,-14,0,78,2);
    slab(g,project,s===1?32:-72,s===1?72:-32,-19,-7,0,6,enamel);
    const base=beveled(s*52,-11,15,3,1.6);
    polygon(g,blue,base);
    outline(g,base,gold,.75);
    for(let i=-2;i<=2;i++) diamond(g,s*52+i*5.5,-11,2.2,1.6,i?marble.face:glint);
    wash(g,s*52,-5,25,11,'#95faff80');
  }
  moonGate(g);
  for(const s of sides) silk(g,s);
  for(const x of axes) {
    post(g,x,-6,0,84,4.9);
    for(const z of [9,16,64,70]) slab(g,project,x-5,x+5,-9,-2,z,z+2,enamel);
    jewel(g,x,-14,2.6,4.5,ice);
  }
  beam(g,project,-80,80,-4,79,axes,enamel);
  for(const s of sides) {
    fillet(g,[[s*33,-41],[s*31,-49],[s*21,-57]],.75);
    line(g,[[s*32,-35],[s*32,-19]],gold,.88);
  }
  wash(g,0,-10,42,12,'#8dd7ef84');
  line(g,[[-22,-9],[22,-9]],ink,3.5);
  line(g,[[-22,-10],[22,-10]],glint,1.26);
}

function plaque(g) {
  const sign=beveled(0,-55,34,8.75,3);
  polygon(g,ink,shift(sign,2));
  polygon(g,gradient(g,0,-64,0,-46,['#213d5d','#193355','#0c1c38']),sign);
  outline(g,sign,ink,4);outline(g,sign,brass,2.8);
  outline(g,shift(sign,-.5),glint,1.2);
  for(const s of sides) jewel(g,s*34,-55,2.5,4.1,ice);
  g.font=gameFont(10);g.textAlign='center';g.textBaseline='middle';
  g.fillStyle=ink;g.fillText('Nguyệt Đài',0,-54,58);
  g.fillStyle=glint;g.fillText('Nguyệt Đài',0,-55.5,58);
}

function parapet(g,a,b,y,bays) {
  const t=(b-a)/bays;
  polygon(g,gradient(g,0,y,0,y+5,['#101e36ae','#101e3600']),[[a,y],[b,y],[b+5,y+5],[a+4,y+5]]);
  for(let i=0;i<bays;i++) {
    const x=a+i*t;
    polygon(g,gradient(g,0,y-9,0,y-1,[ink,'#425776']),beveled(x+t*.5,y-5,t*.5,4,1.5));
    for(let j=1;j<=3;j++) {
      const px=x+t*j/4;
      diamond(g,px,y-5,t*.14,2.8,gold);
      diamond(g,px,y-5,t*.105,2,j===2?ice:blue);
    }
  }
  line(g,[[a,y-10],[b,y-10]],ink,4.4);
  line(g,[[a,y-11],[b,y-11]],marble.light,2.4);
  for(let i=0;i<=bays;i++) {
    g.save();g.translate(a+i*t,y);
    stoneCourse(g,0,3.5,3,1,0,11,stone);
    stoneCourse(g,0,4,4,1.8,11,14,stone);
    jewel(g,0,-6,1.55,2.38,ice);
    g.restore();
  }
}

const flight={...stair,x:0,top:moonPlatform.landing,bottom:stair.bottom-stair.top};
function terrace(g) {
  const {halfWidth,bevel,front}=moonPlatform;
  const floor=beveled(0,-9,halfWidth,28,bevel);
  polygon(g,gradient(g,0,-28,0,20,[ink,'#5c7994','#a6bfce']),floor);
  g.save();path(g,floor);g.clip();
  for(let i=0;i<5;i++) {
    const y=19-i*10;
    line(g,[[-176,y],[176,y]],'#152b4578',1.2);
    line(g,[[-176,y+1],[176,y+1]],'#e0fcff6e',.75);
    for(let x=-165+13*(i%2);x<176;x+=26) line(g,[[x,y-10],[x,y]],'#162c475c',.94);
  }
  g.restore();
  for(const s of sides) {
    const edge=[[s*halfWidth,-18],[s*halfWidth,19-bevel],[s*(halfWidth-bevel),19],[s*31,19]];
    drawRetainingEdge(g,edge,front-19,moonStone,78);
    line(g,[[s*35,39],[s*167,39],[s*176,30]],ink,2.6);
    line(g,[[s*35,38],[s*167,38],[s*176,29]],marble.light,.82);
    line(g,[[s*35,22],[s*167,22],[s*176,13]],marble.light,1.1);
    for(let i=0;i<4;i++) {
      const x=s*(55+i*31);
      const a=x+s*15.5;
      const block=beveled(a,32,3.45,11,1.3);
      polygon(g,gradient(g,a-3,0,a+3,0,[marble.light,marble.face,marble.dark]),block);
      outline(g,block,'#162742bd',.82);
      for(const y of [23,39]) {
        line(g,[[a-4,y],[a+4,y]],ink,2.6);
        line(g,[[a-4,y-.7],[a+4,y-.7]],marble.light,1.4);
      }
      const trim=beveled(x,32,13.6,5.1,2.7);
      polygon(g,gradient(g,0,27,0,37,[ink,'#375674']),trim);
      outline(g,trim,marble.light,.8);
      for(const t of sides) line(g,[[x+t*11,32],[x+t*9,32],[x+t*8,30],[x+t*6,30],
        [x+t*5,32],[x+t*6,33],[x+t*7,32],[x+t*6,34],[x+t*3,33]],gold,.75);
      jewel(g,x,32,2.25,2.45,ice);
    }
    polygon(g,gradient(g,0,21,0,34,['#16213c9c','#14243c00']),
      [[s*32,21],[s*167,21],[s*167,34],[s*32,34]]);
  }
  drawStairFootShadow(g,flight,5,moonStone);
  for(const [r,tone] of [[12,ink],[11,gold],[10,'#26456c']]) {
    g.fillStyle=tone;g.fillRect(-r,0,2*r,flight.top);
  }
  for(const [r,tone] of [[8,gold],[6,blue],[3,ice]]) diamond(g,0,flight.top*.5,r,r*.55,tone);
  drawMasonryFlight(g,flight,moonStone);
  // A narrow runner follows each tread, changing shade only at the nosing.
  for(let y=flight.top;y<flight.bottom;) {
    const {nose,end}=stairTreadAt(flight,y);
    const r=stairHalfWidthAt(flight,y)*.35;
    g.fillStyle='#31537c';g.fillRect(-r,y,2*r,nose-y);
    g.fillStyle='#1a304f';g.fillRect(-r,nose,2*r,end-nose);
    line(g,[[-r,nose],[r,nose]],'#718eab',.92);
    diamond(g,0,nose,2,1.4,gold);
    for(const s of sides) line(g,[[s*(r-1),y],[s*(r-1),end]],gold,.93);
    y=end;
  }
  drawMasonryCheeks(g,flight,5,moonStone);
  for(const s of sides) {
    const x=stairHalfWidthAt(flight,flight.top),u=stairHalfWidthAt(flight,flight.bottom);
    polygon(g,gradient(g,s*x,0,s*(x-8),0,['#101e36b0','#101e3600']),
      [[s*x,flight.top],[s*(x-8),flight.top],[s*(u-8),flight.bottom],[s*u,flight.bottom]]);
    const cap=[[s*(x+2.5),flight.top],[s*(u+2.5),flight.bottom-5]];
    line(g,cap,blue,2);
    line(g,cap,gold,.63);
    for(const y of [21,29,37]) diamond(g,s*(x+2.5),y,1.4,2.3,glint);
  }
}

function pavilion(g) {
  terrace(g);
  for(const s of sides) {
    colonnade(g,{left:s<0?-132:65,right:s<0?-65:132,front:-38,z:0},53,4);
    roof(g,{x:s*99,r:42,d:-30,b:-88,z:55,rise:10,hip:14});
    colonnade(g,{left:s<0?-171:119,right:s<0?-119:171,front:-20,z:0},61,3);
    const tower={x:s*145,r:43,d:-10,b:-75,z:63,rise:17,arch:2,hip:35};
    roof(g,tower);
    const [x,y]=project(tower.x,(tower.d+tower.b)*.5,tower.z+tower.rise);
    crown(g,x,y,.46);
  }
  facade(g);
  roof(g,{x:0,r:98,d:6,b:-86,z:85,rise:15,arch:14,hip:35},balcony);
  for(const [x,y,k] of moonPavilionLanterns) lamp(g,x,y,k);
  plaque(g);
  colonnade(g,balcony,45,5);
  slab(g,project,-62,62,-32,-20,96,99,marble);
  parapet(g,-56,56,-90,5);
  roof(g,highRoof);
  crown(g,0,ridgeY,1);
}

function railings(g) {
  parapet(g,-165,-40,16,4);
  parapet(g,40,165,16,4);
  for(const s of sides) {
    for(const y of [flight.top,flight.bottom]) {
      g.save();g.translate(s*(stairHalfWidthAt(flight,y)+2.5),y);
      stoneCourse(g,0,4.7,4,1.2,0,8,stone);
      stoneCourse(g,0,5.4,5.1,2,8,11,stone);
      jewel(g,0,-14,2.1,3.3,ice);
      wash(g,0,-14,9,10,'#90fafa7d');
      g.restore();
    }
  }
}

let sprite,rails;
export function moonPavilionSprite(site) {
  if(sprite) return sprite;
  const w=398,h=278,anchor=13,k=3;
  const image=canvas(w*k,h*k),g=image.getContext('2d');
  g.setTransform(k,0,0,k,k*w/2,k*(h-anchor+stair.top-site.y));
  g.lineJoin='round';g.lineCap='round';
  pavilion(g);
  rails=canvas(352*k,60*k);
  const fg=rails.getContext('2d');
  fg.setTransform(k,0,0,k,176*k,6*k);
  fg.lineJoin='round';fg.lineCap='round';
  railings(fg);
  g.drawImage(rails,-176,-6,352,60);
  sprite={image,w,h,anchor};
  return sprite;
}

// The landing passes behind the front rail. Reuse the transparent layer
// over the player's feet without drawing the stone floor over them.
export function drawMoonPorchRail(ctx,hero) {
  const side=Math.abs(hero.x-stair.x);
  if(!rails || side>moonPlatform.halfWidth || hero.y>=stair.top+flight.top) return;
  ctx.drawImage(rails,stair.x-176,stair.top-6,352,60);
}

// The lake and minimap use the whole sprite. Split it at the same threshold
// used for walkability so that the stair never covers an approaching player.
function drawSlice(ctx,item,upper) {
  const {image,x,y,w,h,anchor}=item;
  const cut=stair.top-(y+anchor-h),k=image.width/w;
  const sy=upper?0:cut,height=upper?cut:h-cut;
  ctx.save();
  ctx.imageSmoothingEnabled=ctx.getTransform().a<k;
  ctx.drawImage(image,0,sy*k,image.width,height*k,x-w/2,y+anchor-h+sy,w,height);
  ctx.restore();
}

export function drawMoonPavilionBase(ctx,item) {
  drawSlice(ctx,item,false);
}

export function drawMoonPavilionUpper(ctx,item,time=0,reduced=true,hero,overlap=0) {
  if(overlap>0) {
    // Reveal just the player under a projecting wing. The foundation
    // below this clip was already drawn before the player.
    const top=item.y+item.anchor-item.h;
    ctx.save();
    ctx.beginPath();
    ctx.rect(item.x-item.w/2,top,item.w,stair.top-top);
    ctx.clip();
    ctx.imageSmoothingEnabled=ctx.getTransform().a<item.image.width/item.w;
    drawGateCutaway(ctx,item,item.image,hero,overlap);
    ctx.restore();
  } else drawSlice(ctx,item,true);
  if(reduced) return;
  ctx.save();ctx.translate(item.x,stair.top);
  ctx.globalCompositeOperation='lighter';
  const alpha=ctx.globalAlpha;
  ctx.globalAlpha=alpha*(.48+.19*Math.sin(time*1.7));
  wash(ctx,0,pearlY,26,23,'#77c8ff99');
  for(const [x,y,k] of moonPavilionLanterns) {
    ctx.globalAlpha=alpha*moonLanternPulse(x,time);
    wash(ctx,x,y,15*k,16*k,'#ffb5679a');
  }
  for(let i=0;i<6;i++) {
    const a=i*2.4+.34*time;
    ctx.globalAlpha=alpha*(.5+.49*Math.sin(time*2+i));
    star(ctx,Math.cos(a)*26,pearlY+Math.sin(a)*14,1.35,ice);
  }
  ctx.restore();
}
