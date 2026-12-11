import {canvas,clamp,ellipse,pixel,polygon} from '../../engine/pixels.js';
import {beam,column,frontRect,lattice,paintTextureSample,slab} from './architecture-materials.js';
import {warmLantern} from './gate-art.js';
import {outline} from './inlay-art.js';
import {swordHallView} from './island-layout.js';
import {bellFootings,galleryPosts} from './plaza-layout.js';
import {libraryRoofMaterial} from './tang-van-cac-art.js';
import {drawProjectedRoof} from './van-kiem-roof.js';

const {depthScale,heightScale}=swordHallView;
const redWood={edge:'#402e28',dark:'#673c31',face:'#9a5540',light:'#ce8462',trim:'#d6ad78'};
const cedar={edge:'#38302a',dark:'#594236',face:'#815d47',light:'#b28764',trim:'#c6a473'};
const plumWood={edge:'#423544',dark:'#594351',face:'#775b65',light:'#ad858b',trim:'#cba681'};
const stone={edge:'#455457',dark:'#626c67',face:'#89968a',light:'#bbc4af',trim:'#d1d0b9'};
const purpleStone={edge:'#49404f',dark:'#645767',face:'#867587',light:'#b5a1b3',trim:'#d6bcc6'};
const bellStone={edge:'#46403e',dark:'#605957',face:'#857d78',light:'#b0a79d',trim:'#ccc1ad'};

const roofMaterial=([shadow,dark,mid,light,nose],tileSample)=>({
  glaze:[
    {bands:[mid,mid,dark,dark],texture:.48},
    {bands:[mid,dark,dark,shadow],texture:.55},
    {bands:[dark,dark,shadow,shadow],texture:.40},
    {bands:[mid,light,light,mid,dark],texture:.72}
  ],
  tileSample,highlights:nose,caps:[shadow,nose,light]
});
const pavilionTiles=roofMaterial(['#303346','#404358','#525570','#666b86','#abadc9'],[.467,.293,.064,.074]);
const copperTiles=roofMaterial(['#402d2a','#56392e','#784d38','#8f6547','#ba9271']);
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

function finial(ctx,x,y,c) {
  pixel(ctx,x-5,y-1,10,2,c.edge);
  pixel(ctx,x-3,y-4,6,3,c.face);
  polygon(ctx,c.edge,[[x,y-16],[x+4,y-9],[x+3,y-4],[x-3,y-4],[x-4,y-9]]);
  polygon(ctx,c.face,[[x,y-14],[x+3,y-9],[x+1,y-5],[x-2,y-6],[x-3,y-9]]);
  pixel(ctx,x-1,y-10,2,2,c.trim);
}

function pavilion(base,cap,project,texture) {
  const rear=-52,front=-22,axes=[-46,-20,20,46],wood=redWood;
  for(const x of [-39,39]) column(base,project,x,rear,0,59,3.3,wood,stone);
  balustrade(base,project,-39,39,rear,wood);
  beam(base,project,-43,43,rear,56,[-39,39],wood);
  for(const x of axes) column(base,project,x,front,0,57,3.6,wood,stone);
  for(const [a,b] of [[-46,-20],[20,46]]) balustrade(base,project,a,b,front+2,wood);
  beam(cap,project,-52,52,front,54,axes,wood);
  for(const x of [-34,34]) {
    const [px,py]=project(x,front+1,48);
    warmLantern(cap,px,py,.43);
  }
  const apex=drawProjectedRoof(cap,project,texture,{left:-63,right:63,front:-5,back:-62,eave:65,rise:41,hip:60},pavilionTiles);
  finial(cap,...apex,wood);
}

function gallery(base,cap,project,item,texture) {
  const {bounds}=item,axes=galleryPosts(bounds).map(post=>post.x+post.w/2-item.x);
  const front=-1/depthScale,half=bounds.w/2;
  for(const x of axes) column(base,project,x,front,0,53,3.15,cedar,stone);
  beam(cap,project,-half+8,half-8,front,49,axes,cedar);
  drawProjectedRoof(cap,project,texture,{left:-half-10,right:half+10,front:10,back:-64,eave:57,rise:20,hip:24});
}

function bronzeBell(ctx,x,y,texture) {
  const silhouette=[[x-3,y],[x+3,y],[x+7,y+5],[x+9,y+12],[x+11,y+19],[x+16,y+25],
    [x+17,y+28],[x+11,y+30],[x-11,y+30],[x-17,y+28],[x-16,y+25],[x-11,y+19],
    [x-9,y+12],[x-7,y+5]];
  const metal=ctx.createLinearGradient(x-17,y,x+17,y);
  for(const [stop,color] of [[0,'#614735'],[.2,'#9e7447'],[.44,'#d6a75e'],[.64,'#a07847'],[1,'#523c33']])
    metal.addColorStop(stop,color);
  outline(ctx,silhouette,'#46372c',1.8);
  polygon(ctx,metal,silhouette);
  if(texture) {
    ctx.save();
    ctx.clip();
    ctx.globalAlpha*=.64;
    paintTextureSample(ctx,texture,[.422,.448,.152,.168],x-16,y+6,32,21);
    ctx.restore();
  }
  ellipse(ctx,'#3e3029',x,y+28.8,15.4,2.2);
  ellipse(ctx,'#aa7c49',x,y+27.1,15.1,1.35);
  for(const [row,half] of [[7,7],[14,9],[22,13],[26,16]]) {
    outline(ctx,[[x-half,y+row],[x,y+row+1.7],[x+half,y+row]],'#69492f',1.5,false);
    outline(ctx,[[x-half,y+row-1],[x,y+row+.7],[x+half,y+row-1]],'#dfb77a',.65,false);
  }
  for(const shift of [-6,0,6]) {
    outline(ctx,[[x+shift,y+15],[x+shift+1.5,y+18],[x+shift,y+20],[x+shift-1.5,y+18]],'#e3bc7d',.7);
  }
  pixel(ctx,x-1,y+30,2,3,'#765331');
}

function bellArch(base,cap,project,item,texture) {
  const axes=bellFootings.map(footing=>footing.x+footing.w/2-item.x),wood=redWood,d=-4/depthScale;
  for(const x of axes) {
    slab(base,project,x-16,x+16,-13/depthScale,3/depthScale,0,5,bellStone,2.5);
    slab(base,project,x-12,x+12,-11/depthScale,1/depthScale,5,11,bellStone,2);
    column(base,project,x,d,10,83,8.4,bellStone,bellStone);
    const [px,py]=project(x,d,80);
    if(texture) paintTextureSample(base,texture,[.201,.47,.022,.33],px-4,py+6,8,41);
    for(const z of [18,72,83]) slab(base,project,x-9,x+9,d-2,d+3,z,z+3,bellStone,1.15);
  }
  beam(cap,project,-66,66,d+3,79,[],wood);
  for(const side of [-1,1]) {
    const [px,py]=project(axes[side<0?0:1],d+4,76);
    const hem=[[px,py],[px-side*11,py+9],[px-side*19,py+7],[px-side*26,py-3]];
    outline(cap,hem,'#674135',4,false);
    outline(cap,hem,'#ad6043',2.8,false);
    outline(cap,hem.map(([hx,hy])=>[hx,hy-1]),'#d99965',.75,false);
    polygon(cap,'#914c3c',[[px-2,py],[px+2,py],[px+side*4,py+24],[px+side,py+26]]);
    outline(cap,[[px,py],[px+side*1.5,py+13],[px+side*3,py+23]],'#d38c62',.9,false);
    pixel(cap,px+side*2-1,py+24,3,4,'#eccd9a');
  }
  const [x,y]=project(0,d+2,73);
  outline(cap,[[x,y-7],[x,y+6]],'#a88251',2,false);
  bronzeBell(cap,x,y+5,texture);
  drawProjectedRoof(cap,project,null,{left:-70,right:70,front:3,back:-27,eave:99,rise:9,hip:22},copperTiles);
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
  if(type==='pavilion') pavilion(base,cap,project,atlases.courtPavilion);
  else if(type==='bell-arch') bellArch(base,cap,project,item,atlases.bellArch);
  else if(type==='gallery') gallery(base,cap,project,item,atlases.swordHall);
  else annex(base,cap,project,item,atlases.libraryHall);
  return {image,roofImage,w,h,anchor};
}

export function drawSmallBuilding(ctx,item,hero) {
  const {x,y,w,h,anchor,image,roofImage}=item,left=x-w/2,top=y+anchor-h;
  const depth=y-hero.y;
  const cover=clamp((w*.49-Math.abs(x-hero.x))/14,0,1)*
    clamp((depth+3)/12,0,1)*clamp((h-depth-13)/20,0,1);
  ctx.drawImage(image,left,top,w,h);
  ctx.save();
  ctx.globalAlpha*=1-.68*cover;
  ctx.drawImage(roofImage,left,top,w,h);
  ctx.restore();
}
