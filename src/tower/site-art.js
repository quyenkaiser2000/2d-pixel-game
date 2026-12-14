import {canvas,clamp,ellipse,pixel,polygon,randomFrom} from '../engine/pixels.js';
import {gameFont} from '../engine/game-font.js';
import {drawPerson,sectRoles} from '../npcs/people.js';
import {arc,beveled,diamond,outline,path,sealInlay,TAU,wash} from '../maps/tong-mon/inlay-art.js';
import {courtStone,drawMasonryCheeks,drawMasonryFlight,drawStairFootShadow} from '../maps/tong-mon/masonry-art.js';
import {towerHall,towerKeeper,towerStair,towerStatues} from './site.js';

const gold='#d6a658',glint='#ffe6a0',ink='#112d33',jade='#a8ffda';
const tiers=[
  {y:-15,r:126,h:43,slope:31},{y:-84,r:105,h:23,slope:30},
  {y:-131,r:87,h:23,slope:29},{y:-178,r:70,h:22,slope:28},{y:-223,r:55,h:20,slope:30}
];

export function drawTowerCourt(g) {
  const random=randomFrom(2165);
  const rim=[[2046,1608],[2310,1608],[2345,1643],[2345,1730],[2304,1799],
    [2230,1812],[2111,1800],[2040,1731],[2040,1618]];
  const inset=(sx,sy,dy=0)=>rim.map(([x,y])=>[2190+(x-2190)*sx,1703+(y-1703)*sy+dy]);
  polygon(g,'#253f426b',inset(1.04,1.03,9));
  polygon(g,'#415e5d',inset(1,1,9));
  outline(g,inset(1,1,5),'#7e917c',3);
  polygon(g,'#8f9d89',rim);
  outline(g,rim,'#e3d9af',2);
  outline(g,inset(.97,.96),'#4e6963',3);
  outline(g,inset(.95,.93),'#dbc798');
  g.save();
  path(g,inset(.93,.90));
  g.clip();
  for(let row=0;row<14;row++) for(let col=0;col<10;col++) {
    const x=2017+col*36+(row%2)*18,y=1600+row*16;
    pixel(g,x,y,35,15,['#b7baa1','#a9af98','#b1b69d','#adaf99'][Math.floor(random()*4)]);
    pixel(g,x,y,35,1,'#e8deba80');
    pixel(g,x,y+1,1,14,'#d8dcbd80');
    pixel(g,x+random()*19,y+random()*12,3+random()*7,1,'#726b5752');
  }
  for(const {x,y,rank} of towerStatues) {
    const radius=rank===1?34:30;
    outline(g,[[towerKeeper.x,towerKeeper.y],[x,y]],'#526f66',4,false);
    outline(g,[[towerKeeper.x,towerKeeper.y],[x,y]],'#e6ca8c',1,false);
    sealInlay(g,x,y,radius,radius*.46,['#596f66','#41605c','#d2c48a','#cceac3']);
  }
  const {x,y}=towerKeeper;
  sealInlay(g,x,y,64,31,['#446963','#385653','#dabd7f','#c4ffdd'],12);
  for(let i=0;i<8;i++) {
    const a=i*TAU/8;
    outline(g,[[x,y],[x+30*Math.cos(a-.31),y+15*Math.sin(a-.31)],
      [x+45*Math.cos(a),y+22*Math.sin(a)],[x+30*Math.cos(a+.31),y+15*Math.sin(a+.31)]],'#89b79e');
  }
  g.restore();
  const shadow=g.createLinearGradient(0,1620,0,1695);
  shadow.addColorStop(0,'#152737b8');
  shadow.addColorStop(1,'#15273700');
  polygon(g,shadow,[[2107,1609],[2314,1612],[2344,1660],[2310,1690],[2150,1683],[2105,1650]]);
  drawStairFootShadow(g,towerStair,9,courtStone);
  drawMasonryFlight(g,towerStair,courtStone);
  drawMasonryCheeks(g,towerStair,9,courtStone);
  for(const sign of [-1,1]) {
    const px=x+sign*36;
    pixel(g,px-5,1675,10,13,'#405655');
    pixel(g,px-4,1675,6,11,'#8e9b7e');
    pixel(g,px-6,1674,12,3,'#e2cd99');
    diamond(g,px,1671,5,5,'#356c5d');
    diamond(g,px,1670,3,4,jade);
  }
}

function label(g,y,text,width,size=9) {
  const frame=beveled(0,y,width/2,size*.5+3,2);
  polygon(g,'#112d2ff5',frame);
  outline(g,frame,gold);
  g.textBaseline='middle';
  g.textAlign='center';
  g.font=gameFont(size);
  g.fillStyle='#fff3bf';
  g.fillText(text,0,y+.4,width-7);
}

// Each roof is a fan of curved tile courses. The two front hips flow into the
// upturned eaves instead of overlaying a detached finial over a flat trapezoid.
function roof(g,{r,slope,y,h},crown) {
  const bottom=y-h,top=bottom-slope,neck=crown?4:r*.52;
  const course=(u,t)=>{
    const side=Math.max(0,(Math.abs(u)-.59)/.41);
    const arch=1-(1-t)**1.9;
    return [u*(neck+(r-neck)*t),top+arch*slope-(side*14+side**6*7)*t-Math.abs(u)**3*3*t];
  };
  const count=Math.round(r/2);
  const row=t=>Array.from({length:count+1},(_,i)=>course(i*2/count-1,t));
  const eave=row(1);
  for(const [offset,color,width] of [[6,'#16262e',6],[5,'#643c2c',4],[6,'#cf8b4c',1]]) {
    outline(g,eave.map(([x,y])=>[x,y+offset]),color,width,false);
  }
  for(const [x,y] of eave) {
    pixel(g,x-1,y+4,2,3,'#3d2c27');
    pixel(g,x-1,y+4,2,1,glint);
  }
  for(let i=0;i<count;i++) {
    const u=i*2/count-1,v=(i+1)*2/count-1;
    const strip=p=>Array.from({length:11},(_,j)=>course(p,j/10));
    const points=strip(u);
    polygon(g,u<-.59?'#286260':u<.59?'#1e484e':'#173743',[...points,...strip(v).reverse()]);
    outline(g,points,'#102731',1.9,false);
    outline(g,points.map(([x,y])=>[x+.8,y]),i%4===0?'#68a592':'#48877d',.85,false);
  }
  for(const t of [.2,.42,.66,.92,1]) outline(g,row(t),t===1?gold:'#102834ad',t===1?2:1,false);
  for(const side of [-1,1]) for(const corner of [.59,1]) {
    const rib=Array.from({length:11},(_,i)=>course(side*corner,i/10));
    const [x,py]=rib.at(-1);
    rib.push([x+side*4,py-3],[x+side*5,py-7],[x+side*2,py-8],[x,py-6]);
    outline(g,rib,'#3c3325',4,false);
    outline(g,rib,gold,2.2,false);
    outline(g,rib.map(([x,y])=>[x,y-1]),glint,.7,false);
  }
  diamond(g,0,bottom+2,6,7,ink);
  diamond(g,0,bottom+1,5,6,gold);
  diamond(g,0,bottom+1,3,4,jade);
}

function storey(g,tier,level) {
  const {y,r,h}=tier,base=level===0,span=Math.round(r*.5),edge=Math.round(r*.74);
  const corners=[[-edge,y-14],[-span,y],[span,y],[edge,y-14]];
  for(let i=0;i<3;i++) {
    const [x0,y0]=corners[i],[x1,y1]=corners[i+1];
    g.save();
    g.transform(1,(y1-y0)/(x1-x0),0,1,x0,y0);
    const w=x1-x0,bays=i===1?(base?5:3):1,bay=w/bays;
    pixel(g,0,-h,w,h+2,i===1?'#422223':'#2a2624');
    for(let j=0;j<bays;j++) {
      const left=j*bay+4;
      const luminous=g.createLinearGradient(0,-h+5,0,-2);
      luminous.addColorStop(0,'#974c2a');
      luminous.addColorStop(.62,i===2?'#de8542':'#ffcc66');
      luminous.addColorStop(1,'#fb9a47');
      pixel(g,left,-h+7,bay-8,h-11,luminous);
      for(let k=1;k<5;k++) pixel(g,left+k*(bay-8)/5,-h+7,1,h-11,'#643726');
      pixel(g,left,-h+10,bay-8,1,'#7d3928');
      pixel(g,left,-8,bay-8,1,'#6c392a');
      diamond(g,left+(bay-8)/2,-h*.42,3,4,glint);
    }
    pixel(g,-3,-h,w+6,9,'#181a22a0');
    for(let k=0;k<=bays;k++) {
      const x=k*bay;
      pixel(g,x-3,-h,6,h,'#482529');
      pixel(g,x-2,-h,4,h,'#8f402e');
      pixel(g,x-2,9-h,1,h-10,'#d88950');
      for(const y of [-4,7-h]) pixel(g,x-3,y,6,2,gold);
    }
    pixel(g,-4,-3,w+8,7,'#445c57');
    pixel(g,-5,-4,w+10,2,'#d7d6b0');
    pixel(g,-4,2,w+8,1,'#90a18d');
    if(!base || i!==1) {
      for(let x=1;x<=w;x+=7) pixel(g,x,-7,2,4,'#93af97');
      pixel(g,0,-8,w,1,'#d1bf84');
    }
    g.restore();
  }
  roof(g,tier,level===tiers.length-1);
  if(base) {
    pixel(g,-19,y-30,38,32,'#3f2522');
    for(const side of [-1,1]) {
      const x=side*9;
      pixel(g,x-8,y-29,16,30,'#803e27');
      outline(g,beveled(x,y-14,7,13,2),gold);
      diamond(g,x,y-14,5,9,gold);
      diamond(g,x,y-14,4,7,'#94562a');
      diamond(g,x,y-14,2,4,glint);
    }
    label(g,y-31,towerHall.name,110,10);
  }
}

export function towerSprite() {
  const {w,h,anchor}=towerHall;
  const image=canvas(w*2,h*2),g=image.getContext('2d');
  g.setTransform(2,0,0,2,w,(h-anchor)*2);
  g.lineJoin='round';
  for(const [y,color] of [[0,ink],[-3,'#7a8c7f'],[-6,'#536659'],[-12,'#bfd0b6']]) {
    const ledge=[[-100,y-19],[-67,y],[67,y],[100,y-19],[100,y-43],[-100,y-43]];
    polygon(g,color,ledge);
    outline(g,ledge,'#324c48');
  }
  for(let i=-6;i<=6;i++) if(Math.abs(i)>3) diamond(g,i*10,-9,4,3,'#c6b77b');
  pixel(g,-33,-14,66,11,'#798274');
  for(let i=0;i<3;i++) pixel(g,-33,-14+4*i,66,2,'#deceb3');
  tiers.forEach((tier,i)=>storey(g,tier,i));
  pixel(g,-2,-295,4,24,'#896235');
  pixel(g,-1,-296,1,25,glint);
  for(let i=0;i<4;i++) {
    ellipse(g,'#735137',0,-273-i*3,10-i*2,3);
    ellipse(g,gold,0,-274-i*3,9-i*2,2);
  }
  diamond(g,0,-291,6,10,gold);
  diamond(g,0,-291,4,7,jade);
  return {...towerHall,image};
}

function halo(g,x,y,phase) {
  wash(g,x,y,23,22,'#6afad274');
  arc(g,x,y,11,11,phase,phase+TAU,gold,.9);
  for(let i=0;i<4;i++) {
    const a=phase+i*TAU/4;
    diamond(g,x+11*Math.cos(a),y+11*Math.sin(a),1.6,2.6,glint);
  }
}

function drawStatue(g,rank,entry,t,statue) {
  const metal=[null,gold,'#c5e6de','#d19474'][rank];
  const height=rank===1?20:15;
  ellipse(g,'#17332e6e',4,2,24,9);
  for(const [y,r,color] of [[0,23,ink],[-3,22,'#84988c'],[-6,18,'#375755'],[-height,18,'#678f82'],[-height-3,21,metal]]) {
    const plinth=beveled(0,y,r,6,5);
    polygon(g,color,plinth);
    outline(g,plinth,ink);
  }
  ellipse(g,'#30645b',0,-height-3,17,5);
  label(g,-height*.42,String(rank),20,8);
  g.translate(0,-height-4);
  if(!statue) {
    const y=-15+Math.sin(t*1.7+rank)*1.5;
    wash(g,0,y,18,25,'#a3ffce66');
    diamond(g,0,y,7,12,ink);
    diamond(g,0,y,6,11,metal);
    diamond(g,0,y,4,8,'#3a9183');
    polygon(g,jade,[[0,y-8],[0,y+2],[-4,y]]);
    if(entry) label(g,rank===1?37:32,entry.name,82,8);
    return;
  }
  const scale=rank===1?1.15:1;
  halo(g,0,-31*scale,t*.32);
  g.drawImage(statue,-36*scale,-50*scale,72*scale,56*scale);
  label(g,rank===1?37:32,entry.name,82,8);
}

export function drawTowerSite(g,item,hero,atlas,time,reduced,statueImage) {
  const t=reduced?0:time,dx=Math.abs(hero.x-item.x),depth=item.y-hero.y;
  g.save();
  g.translate(item.x,item.y);
  if(item.type==='sky-tower') {
    g.globalAlpha*=1-.76*clamp((132-dx)/32,0,1)*clamp(depth/15,0,1)*clamp((item.h-depth)/62,0,1);
    g.drawImage(item.image,-item.w/2,item.anchor-item.h,item.w,item.h);
    halo(g,0,-291,t*.43);
    for(const {y,h,r} of tiers) for(const side of [-1,1]) {
      const x=side*(r-9),py=y-h-13;
      pixel(g,x,py,1,19,'#834c32');
      wash(g,x,py+9,14,19,'#ffaa4777');
      diamond(g,x,py+9,4,7,gold);
      diamond(g,x,py+9,2,5,glint);
      const age=(t*.27+r/13+side*.32)%1;
      diamond(g,x+Math.sin(t+side*y)*5,py-age*30,1,1.8,jade);
    }
  } else if(item.type==='tower-keeper') {
    halo(g,0,-42,t*.4);
    drawPerson(g,atlas,sectRoles.indexOf('elder'),0,0,51);
    pixel(g,16,-34,2,34,gold);
    diamond(g,17,-36,4,7,ink);
    diamond(g,17,-36,3,5,jade);
    if(dx>49 || depth<0 || depth>85) label(g,-62,item.name,111);
  } else {
    const entry=hero.player?.towerBoard?.permanent?.[item.rank-1];
    if(dx<22 && depth>0 && depth<(entry?item.h-23:40)) g.globalAlpha*=.32;
    drawStatue(g,item.rank,entry,t,statueImage(entry,item.rank));
  }
  g.restore();
}
