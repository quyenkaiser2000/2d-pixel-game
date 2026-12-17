import {canvas,clamp,ellipse,pixel,polygon} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {drawStaticSprite} from './static-sprite.js';
import {beam,column,frontRect,lattice,slab} from './architecture-materials.js';
import {warmLantern} from './gate-art.js';
import {arc,contour,diamond,outline,TAU,wash} from './inlay-art.js';
import {glazedRoof,lotusWings} from './mountain-roof.js';
import {etch,jewel,mirrored,scroll} from './seal-stone-art.js';
import {swordHallView} from './island-layout.js';
import {bellFootings,galleryPosts} from './plaza-layout.js';
import {archiveBay,archiveLamp} from './tang-van-cac-art.js';
import {drawArchiveRoof} from './tang-van-roof.js';

const {depthScale,heightScale}=swordHallView;
const ink='#152638',gold='#e0af68',jade='#85ffdd';
const redWood={edge:'#2e2031',dark:'#522738',face:'#934237',light:'#cf7444',trim:'#edbd75'};
const plumWood={edge:'#1d172e',dark:'#342139',face:'#623447',light:'#985465',trim:'#efbf79'};
const stone={edge:'#1b2b41',dark:'#354558',face:'#506773',light:'#829791',trim:'#d3ca9e'};
const purpleStone={edge:'#27213c',dark:'#443954',face:'#706583',light:'#beafcc',trim:'#e6caa7'};
const heights={pavilion:130,'bell-arch':124,gallery:114,'island-structure':136};

function balustrade(ctx,project,left,right,d,wood) {
  for(const z of [3,13]) frontRect(ctx,project,left,right,d,z,z+2,wood.edge);
  frontRect(ctx,project,left,right,d,14,15.3,wood.trim);
  for(let x=left+2;x<right-6;x+=8) {
    outline(ctx,[[x,d,5],[x,d,11],[x+5,d,11],[x+5,d,8],[x+2,d,8]].map(p=>project(...p)),
      wood.light,1.5,false);
  }
}

// Lantern sockets are shared by the baked silk and the moving light pass.
const lights={
  pavilion:[[-33,-41,.74],[33,-41,.74]],
  gallery:[[-55,-24,.6],[-11,-24,.6],[11,-24,.6],[55,-24,.6]],
  'bell-arch':[[-29,-45,.68],[29,-45,.68]]
};

function canopy(g,type,roof,finial) {
  for(const [x,y,size] of lights[type]) {
    const cord=[[x,roof.crown+roof.depth+2],[x,y-6*size]];
    outline(g,cord,ink,2.7,false);
    outline(g,cord,gold,1,false);
    warmLantern(g,x,y,size);
    pixel(g,x-4*size,y-9*size,8*size,2,gold);
    diamond(g,x,y+10*size,2*size,3*size,'#ffde92');
    wash(g,x,y,17,17,'#ffb13a61');
  }
  glazedRoof(g,roof);
  lotusWings(g,roof.crown-.5,finial);
  jewel(g,0,roof.crown-5,5,9,jade);
  diamond(g,0,roof.crown-5,1.7,5,'#f6ffe1');
  wash(g,0,roof.crown-5,18,14,'#60ffcf52');
}

function post(g,project,x,d,z,half) {
  const [u,v]=project(x,d,0);
  ellipse(g,'#1623328a',u+1,v,half+4,2);
  column(g,project,x,d,0,z,half,redWood,stone);
  for(const h of [9,z-9]) slab(g,project,x-half-.7,x+half+.7,d-2,d+2,h,h+2,redWood,1);
  pixel(g,u-half,v-7,half*2,1,gold);
  jewel(g,u,v-13,1.6,3,jade);
}

function pavilion(base,cap,project) {
  const rear=-52,front=-22,axes=[-46,-20,20,46];
  const [u,v]=project(0,0,0);
  wash(base,u,v-19,58,22,'#172638cc');
  for(const x of [-39,39]) column(base,project,x,rear,0,59,3.3,redWood,stone);
  balustrade(base,project,-39,39,rear,redWood);
  beam(base,project,-43,43,rear,56,[-39,39],redWood);
  // The round moon window sits between two translucent amber screens.
  for(const px of [-25,25]) lattice(base,project,px,rear,13,9,29,redWood);
  ellipse(base,ink,u,v-52,15,15);
  arc(base,u,v-52,13,13,0,TAU,gold,1.3);
  ellipse(base,'#22605c',u,v-52,11,11);
  arc(base,u,v-52,9,9,.8,4.3,'#a0d7ad',1);
  jewel(base,u,v-52,4,7,jade);
  for(const x of axes) post(base,project,x,front,57,3.6);
  for(const [a,b] of [[-46,-20],[20,46]]) balustrade(base,project,a,b,front+2,redWood);
  beam(cap,project,-52,52,front,54,axes,redWood);
  mirrored(cap,()=>{
    etch(cap,[[12,-57],[20,-49],[28,-57]]);
    scroll(cap,9,-50,.55);
  });
  canopy(cap,'pavilion',{half:63,span:22,crown:-98,depth:34,lift:16,cols:20},.52);
}

function gallery(base,cap,project,item) {
  const axes=galleryPosts(item.bounds).map(post=>post.x+post.w/2-item.x);
  const front=-2/depthScale,half=item.bounds.w/2;
  const [u,v]=project(0,0,0);
  wash(base,u,v-14,half+10,18,'#132339b8');
  for(const x of axes) post(base,project,x,front,53,3.15);
  beam(cap,project,-half+8,half-8,front,49,axes,redWood);
  for(const x of axes) {
    etch(cap,[[x-7,-41],[x,-34],[x+7,-41]]);
    jewel(cap,x,-35,2,3,jade);
  }
  for(const x of [-33,33]) {
    pixel(cap,x-1,-43,2,14,gold);
    jewel(cap,x,-28,3.4,6,jade);
  }
  canopy(cap,'gallery',{half:84,span:57,crown:-73,depth:24,lift:11,cols:28},.62);
}

const bellPivot=-64;

function bronzeBell(density) {
  const image=canvas(48*density,54*density),g=image.getContext('2d');
  g.setTransform(density,0,0,density,24*density,2*density);
  g.lineJoin='round';
  arc(g,0,5,3,5,0,TAU,ink,3);
  arc(g,0,5,3,5,0,TAU,gold,1.45);
  g.translate(0,10);
  const metal=g.createLinearGradient(-17,0,17,0);
  for(const [stop,color] of [[0,'#513734'],[.17,'#bb8441'],[.35,'#ffda86'],[.54,'#bf813a'],
    [.86,'#614133'],[1,'#bf8848']]) metal.addColorStop(stop,color);
  contour(g,[[-6,0],[6,0],[11,7],[12,18],[18,25],[18,29],[-18,29],[-18,25],
    [-12,18],[-11,7]],true,.3);
  g.fillStyle=metal;
  g.fill();
  g.strokeStyle=ink;
  g.lineWidth=1.5;
  g.stroke();
  ellipse(g,ink,0,29,18,3.3);
  arc(g,0,29,17,3,0,TAU,gold,1.1);
  for(const [y,r] of [[6,10],[20,13],[24,17]]) {
    const band=[[-r,y],[0,y+1.6],[r,y]];
    outline(g,band,'#633822',2.8,false);
    outline(g,band,gold,1.2,false);
  }
  mirrored(g,()=>scroll(g,4,17,.52));
  jewel(g,0,14,3.6,5,jade);
  pixel(g,-1,29,2,6,gold);
  jewel(g,0,35,2.2,3.6,jade);
  return image;
}

function bellArch(base,cap,project,item) {
  const axes=bellFootings.map(footing=>footing.x+footing.w/2-item.x),d=-4/depthScale;
  const [u,v]=project(0,0,0);
  ellipse(base,'#17263842',u,v-5,21,4);
  for(const x of axes) {
    const [px,py]=project(x,d,0);
    ellipse(base,'#16233293',px+1,py+1,21,6);
    slab(base,project,x-18,x+18,-13/depthScale,3/depthScale,0,5,stone,2.5);
    slab(base,project,x-13,x+13,-11/depthScale,1/depthScale,5,11,stone,2);
    column(base,project,x,d,10,83,8.4,stone,stone);
    polygon(base,ink,[[px,py-60],[px+5,py-53],[px+5,py-20],[px,py-14],[px-5,py-20],[px-5,py-53]]);
    for(const sign of [-1,1]) etch(base,[[px,py-57],[px+sign*4,py-39],[px,py-17]]);
    jewel(base,px,py-37,3.5,9,jade);
    for(const z of [18,72,83]) slab(base,project,x-9,x+9,d-2,d+3,z,z+3,redWood,1.15);
  }
  beam(cap,project,-66,66,d+3,79,axes,redWood);
  mirrored(cap,()=>{
    etch(cap,[[20,-65],[28,-59],[36,-58],[46,-65]]);
    scroll(cap,39,-57,.72);
  });
  canopy(cap,'bell-arch',{half:74,span:43,crown:-98,depth:25,lift:14,cols:24},.81);
}

function annexDoors(g,x,y) {
  g.save();g.translate(x,y);
  // The transom and reveal sit behind the two front piers.
  const frame=[[-10,0],[-10,-21],[-6,-26],[6,-26],[10,-21],[10,0]];
  polygon(g,plumWood.edge,frame);
  outline(g,frame,plumWood.trim,1.25,false);
  arc(g,0,-19,7,5.6,Math.PI,TAU,'#ffcf79',1.32);
  for(const s of [-1,1]) {
    g.save();g.scale(s,1);
    const panel=[[.6,-.6],[8,-.6],[8,-19],[.6,-19]];
    polygon(g,'#61334d',panel);
    outline(g,panel,plumWood.trim,.76);
    outline(g,[[1.8,-2.3],[6.6,-2.3],[6.6,-17],[1.8,-17]],'#321f42',1.14);
    // Quill, stem and ring pull.
    polygon(g,'#f2cc92',[[2.4,-6.8],[3.9,-13.7],[6.2,-16],[5.5,-10.7]]);
    outline(g,[[2.6,-6.8],[4.8,-13.3]],'#9e584b',.76,false);
    arc(g,2.7,-6.4,1.1,1.58,0,TAU,'#ffe89e',.81);
    g.restore();
  }
  diamond(g,0,-21,2.6,3.2,'#f7c978');
  diamond(g,0,-21,1.6,2.1,'#f2d7ff');
  g.restore();
}

function bookFinial(g,x,y) {
  g.save();g.translate(x,y);
  ellipse(g,ink,0,.5,9,2.5);
  ellipse(g,gold,0,-.6,8,1.7);
  for(const s of [-1,1]) {
    g.save();g.scale(s,1);
    const folio=[[0,0],[0,-7],[5,-9],[11,-8],[12,-2],[5,-2.7]];
    polygon(g,'#8062aa',folio);
    outline(g,folio,plumWood.edge,2.5);
    outline(g,folio,gold,1.21);
    for(const v of [-4.9,-3]) outline(g,[[2,v],[5,v-1.3],[9,v-.9]],'#ffecbc',.71,false);
    g.restore();
  }
  jewel(g,0,-7,1.66,4,'#efcdff');
  g.restore();
}

function annex(base,cap,p,item) {
  const half=item.wall.w/2,back=-item.wall.h/depthScale,west=item.id==='library-west';
  const axes=west?[-60,-38,-14,14,38,60]:[-38,-14,14,38];
  cap.lineJoin=base.lineJoin='round';
  slab(base,p,-half,half,back,0,0,7,purpleStone);
  slab(base,p,-half-1,half+1,back,1,7,8,purpleStone);
  frontRect(base,p,-half+2,half-2,0,1.2,2.1,'#c5adc3');
  frontRect(base,p,-half,half,-7,8,59,plumWood.dark);
  for(let i=1;i<axes.length;i++) {
    const a=axes[i-1],b=axes[i];
    if(a<0 && b>0) annexDoors(base,...p(0,-7,8));
    else {
      frontRect(base,p,a+1,b-1,0,2.5,6.6,purpleStone.dark);
      frontRect(base,p,a+3,b-3,0,3.6,4.5,'#b59184');
      diamond(base,...p((a+b)/2,0,4.3),3,1.6,plumWood.trim);
      diamond(base,...p((a+b)/2,0,4.3),1.5,.9,plumWood.dark);
      const [x,y]=p(a+3.6,-7,43),[u,v]=p(b-3.6,-7,10);
      archiveBay(base,x,y,u,v,Math.abs(a+b)<65);
    }
  }
  for(const x of axes) {
    slab(base,p,x-3.9,x+3.9,-4,1,0,7,purpleStone,1);
    column(base,p,x,-3,8,49,2.5,plumWood,purpleStone);
    frontRect(base,p,x-2.7,x+2.7,-3,15,16.5,plumWood.trim);
  }
  beam(base,p,-half,half,-2,54,axes,plumWood);
  for(let i=0;i<3;i++) {
    const r=12-i,d=7-i*3.3;
    slab(base,p,-r,r,d-4,d,i*8/3,(i+1)*8/3,purpleStone,1);
  }
  const span=half+(west?6.2:4.6);
  let crest=drawArchiveRoof(cap,p,{left:-span,right:span,front:5,back:back-7,
    eave:63,rise:west?23:28,hip:west?25:21,gable:5});
  if(west) {
    // A recessed second storey emerges from the front slope at the ridge.
    const d=-23;
    slab(cap,p,-32,32,d-4,d+4,62,68,purpleStone);
    frontRect(cap,p,-30,30,d+4,63,66,plumWood.dark);
    frontRect(cap,p,-30,30,d+4,65,66,plumWood.trim);
    for(const x of [-19,0,19]) diamond(cap,...p(x,d+4,64),2.8,1.6,gold);
    frontRect(cap,p,-30,30,d,68,101,plumWood.dark);
    for(const x of [-19,0,19]) archiveBay(cap,...p(x-6.5,d,88),...p(x+6.5,d,71),false);
    for(const x of [-28,-9.5,9.5,28]) column(cap,p,x,d+2,68,31,1.8,plumWood,purpleStone);
    beam(cap,p,-30,30,d+3,96,[-28,-9.5,9.5,28],plumWood);
    crest=drawArchiveRoof(cap,p,{left:-37,right:37,front:-19,back:-48,eave:102,
      rise:14,hip:16,gable:3});
  }
  bookFinial(cap,...crest);
  for(const side of [-1,1]) {
    const [x,y]=p(side*14,0,36);
    outline(base,[[x,y-14],[x,y-5]],plumWood.edge,2.1,false);
    outline(base,[[x,y-14],[x,y-5]],gold,.87,false);
    archiveLamp(base,x,y,.66);
  }
}

export function smallBuildingSprite(item) {
  const {type}=item;
  const w=type==='gallery'?item.bounds.w+28:(item.width??item.w)+8;
  const h=heights[type];
  const density=3,anchor=6;
  const image=canvas(w*density,h*density),roofImage=canvas(w*density,h*density);
  const base=image.getContext('2d'),cap=roofImage.getContext('2d');
  for(const ctx of [base,cap]) {
    ctx.scale(density,density);
    ctx.imageSmoothingQuality='high';
  }
  const project=(x,d,z)=>[w/2+x,h-anchor+d*depthScale-z*heightScale];
  if(lights[type]) {
    base.translate(w/2,h-anchor);
    cap.translate(w/2,h-anchor);
    cap.lineJoin=base.lineJoin='round';
    const local=(x,d,z)=>[x,d*depthScale-z*heightScale];
    if(type==='pavilion') pavilion(base,cap,local);
    else if(type==='gallery') gallery(base,cap,local,item);
    else bellArch(base,cap,local,item);
  } else annex(base,cap,project,item);
  const bellImage=type==='bell-arch'?bronzeBell(density):undefined;
  return {image,roofImage,w,h,anchor,bellImage};
}

export function drawSmallBuilding(ctx,item,hero,time=0,reduced=false) {
  const {x,y,w,h,anchor,image,roofImage}=item,left=x-w/2,top=y+anchor-h;
  const depth=y-hero.y;
  const cover=clamp((w*.49-Math.abs(x-hero.x))/14,0,1)*
    clamp((depth+3)/12,0,1)*clamp((h-depth-13)/20,0,1);
  const lamps=lights[item.type],t=reduced?0:time;
  ctx.save();
  if(lamps) {
    ctx.imageSmoothingEnabled=true;
    ctx.globalAlpha*=1-.68*cover;
  }
  drawStaticSprite(ctx,image,left,top,w,h);
  if(item.bellImage) {
    ctx.save();
    ctx.translate(x,y+bellPivot);
    ctx.rotate(.072*Math.sin(t*2.1)+.024*Math.sin(t*1.07));
    ctx.drawImage(item.bellImage,-24,-2,48,54);
    wash(ctx,0,24,12,13,'#80ffdc42');
    ctx.restore();
  }
  if(!lamps) ctx.globalAlpha*=1-.68*cover;
  drawStaticSprite(ctx,roofImage,left,top,w,h);
  if(lamps) for(const [dx,dy] of lamps) {
    const radius=17+2*Math.sin(t*2.3+x+dx*.1);
    wash(ctx,x+dx,y+dy,radius,radius*1.14,'#ffa03556');
  }
  if(item.theme==='library' && graphics.light) for(const s of [-1,1]) {
    const dx=x+s*14,dy=y-36*heightScale,r=13+Math.sin(t*1.73+dx);
    wash(ctx,dx,dy,r,r*1.12,'#ffa64f79');
    wash(ctx,dx,dy,4,7,'#fff39a87');
    wash(ctx,dx,y-3,r,5,'#ffca6342');
  }
  ctx.restore();
}
