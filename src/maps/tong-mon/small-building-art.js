import {canvas,clamp,ellipse,pixel,polygon} from '../../engine/pixels.js';
import {drawStaticSprite} from './static-sprite.js';
import {beam,column,frontRect,lattice,slab} from './architecture-materials.js';
import {warmLantern} from './gate-art.js';
import {arc,contour,diamond,outline,TAU,wash} from './inlay-art.js';
import {glazedRoof,lotusWings} from './mountain-roof.js';
import {etch,jewel,mirrored,scroll} from './seal-stone-art.js';
import {swordHallView} from './island-layout.js';
import {bellFootings,galleryPosts} from './plaza-layout.js';
import {libraryRoofMaterial} from './tang-van-cac-art.js';
import {drawProjectedRoof} from './van-kiem-roof.js';

const {depthScale,heightScale}=swordHallView;
const ink='#152638',gold='#e0af68',jade='#85ffdd';
const redWood={edge:'#2e2031',dark:'#522738',face:'#934237',light:'#cf7444',trim:'#edbd75'};
const plumWood={edge:'#423544',dark:'#594351',face:'#775b65',light:'#ad858b',trim:'#cba681'};
const stone={edge:'#1b2b41',dark:'#354558',face:'#506773',light:'#829791',trim:'#d3ca9e'};
const purpleStone={edge:'#49404f',dark:'#645767',face:'#867587',light:'#b5a1b3',trim:'#d6bcc6'};

const roofMaterial=([shadow,dark,mid,light,nose],tileSample)=>({
  glaze:[
    {bands:[mid,mid,dark,dark],texture:.48},
    {bands:[mid,dark,dark,shadow],texture:.55},
    {bands:[dark,dark,shadow,shadow],texture:.40},
    {bands:[mid,light,light,mid,dark],texture:.72}
  ],
  tileSample,highlights:nose,caps:[shadow,nose,light]
});
const annexTiles=roofMaterial(['#30273b','#45354e','#593f5a','#735575','#bba0ba'],libraryRoofMaterial.tileSample);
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

function facade(ctx,project,{half,front,back,z,height,bays,wood,foot,door=false}) {
  const d=front-3,bay=2*half/bays;
  slab(ctx,project,-half,half,back,d,0,z,foot);
  frontRect(ctx,project,-half+3,half-3,d,z,z+height,wood.dark);
  frontRect(ctx,project,-half+3,half-3,d+.1,z+2,z+height-10,wood.face);
  for(let i=0;i<bays;i++) {
    const x=(i+.5)*bay-half;
    if(door && i===Math.floor(bays/2)) {
      const span=bay*.38;
      frontRect(ctx,project,x-span-2,x+span+2,d,z,z+height-8,wood.edge);
      frontRect(ctx,project,x-span,x+span,d+.2,z+2,z+height-10,wood.light);
      frontRect(ctx,project,x-span+2,x+span-2,d+.3,z+3,z+height-12,wood.dark);
      frontRect(ctx,project,x-.7,x+.7,d+.4,z+2,z+height-11,wood.edge);
      for(const side of [-1,1]) {
        const [px,py]=project(x+side*4,d+1,z+11);
        ellipse(ctx,wood.trim,px,py,1.1,1.1);
      }
    } else lattice(ctx,project,x,d+.5,z+7,Math.min(9,bay*.32),height-17,wood);
  }
  const axes=Array.from({length:bays+1},(_,i)=>i===0 ? -half+4 : i===bays ? half-4 : i*bay-half);
  for(const x of axes) column(ctx,project,x,d+1,z,height,2.75,wood,foot);
  beam(ctx,project,-half,half,d+2,z+height-4,axes,wood);
}

function annex(base,cap,project,item,texture) {
  const half=item.wall.w/2,back=-item.wall.h/depthScale,west=item.depth>29;
  facade(base,project,{half,front:0,back,z:7,height:35,bays:west?5:4,wood:plumWood,foot:purpleStone});
  drawProjectedRoof(cap,project,texture,{left:-half-8,right:half+8,front:7,back:back-10,
    eave:49,rise:west?19:26,hip:west?24:27},annexTiles);
  if(west) {
    const upper=-26;
    frontRect(cap,project,-30,30,upper,69,92,plumWood.dark);
    for(const x of [-19,0,19]) lattice(cap,project,x,upper,74,5,12,plumWood);
    beam(cap,project,-30,30,upper+1,90,[-27,-10,10,27],plumWood);
    drawProjectedRoof(cap,project,texture,{left:-36,right:36,front:upper+5,back:back-10,eave:96,
      rise:13,hip:15},annexTiles);
  }
}

export function smallBuildingSprite(item,atlases) {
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
  } else annex(base,cap,project,item,atlases.libraryHall);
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
  ctx.restore();
}
