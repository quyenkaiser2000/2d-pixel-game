import {clamp,ellipse,pixel,polygon} from '../engine/pixels.js';
import {gameFont} from '../engine/game-font.js';
import {drawPerson,sectRoles} from '../npcs/people.js';
import {arc,beveled,diamond,outline,TAU,wash} from '../maps/tong-mon/inlay-art.js';
import {drawPagoda} from './pagoda.js';
import {createArtCache} from '../engine/art-cache.js';

// The podiums and the lamp bases are hundreds of still strokes. Each one is
// drawn once into a copy at the screen's density; only the lights move.
const baseCaches=new Map();
function cachedBase(g,item,bounds,paint) {
  let cache=baseCaches.get(item);
  if(!cache) baseCaches.set(item,cache=createArtCache(bounds));
  cache(g,0,paint);
}

const gold='#d6a658',glint='#ffe6a0',ink='#112d33',jade='#a8ffda';

function label(g,y,text,width,size=9) {
  const frame=beveled(0,y,width/2,size*.5+3,2);
  polygon(g,'#112d2ff5',frame);
  outline(g,frame,gold);
  for(const side of [-1,1]) diamond(g,side*width/2,y,2,3,glint);
  g.textBaseline='middle';
  g.textAlign='center';
  g.font=gameFont(size);
  g.fillStyle='#fff3bf';
  g.fillText(text,0,y+.4,width-9);
}

function halo(g,y,r,t,color) {
  wash(g,0,y,r*1.6,r*1.5,'#60f4bc48');
  arc(g,0,y,r,r,0,TAU,'#ffe9a982',.75);
  for(let i=0;i<6;i++) {
    const a=t*.25+i*TAU/6;
    arc(g,0,y,r+3,r+3,a+.09,a+.7,color,.65);
    diamond(g,Math.cos(a)*r,y+Math.sin(a)*r,1.2,2,glint);
  }
}

// All courses share the same three visible planes so the uprights meet the
// carved cap even on the taller first-place pedestal.
function course(g,y,r,h,d,top,front,trim) {
  const pts=beveled(0,y,r,d,d*.7);
  for(let i=2;i<5;i++) {
    const a=pts[i+1],b=pts[i+2];
    const face=[a,b,[b[0],b[1]+h],[a[0],a[1]+h]];
    polygon(g,front,face);
    if(i!==3) polygon(g,i===2?'#08192962':'#fffab529',face);
    outline(g,face,ink,.75);
  }
  polygon(g,top,pts);
  outline(g,pts,trim,.85);
}

export const staffBounds={left:-14,top:-66,width:28,height:72};

export function staffBase(g) {
  ellipse(g,'#10283499',1,1,9,3.8);
  course(g,-5,7,3,3,'#a1b6a2','#4d6c67','#d9c88f');
  course(g,-8,5,3,2.3,'#738f7d','#25474a','#e0ba75');
  ellipse(g,ink,0,-8,3.8,1.6);

  // The shaft flares into the socket. Its left bevel picks up light from above.
  const shaft=[[-3,-9],[-2,-34],[-3,-43],[3,-43],[2,-34],[3,-9],[0,-8]];
  polygon(g,'#132932',shaft);
  polygon(g,'#477b71',[[-2.5,-9],[-1.6,-34],[-2.5,-42],[0,-42],[.6,-9]]);
  outline(g,[[-1.6,-10],[-1,-34],[-2,-41]],'#b6dbb3',.85,false);
  outline(g,[[.5,-9],[.5,-34],[1,-42]],'#34645a',.9,false);
  for(const h of [-43,-13,-10]) {
    ellipse(g,'#51392a',0,h+1,3.6,1.6);
    ellipse(g,'#c18a45',0,h,3.6,1.4);
    arc(g,0,h,3.2,1.2,.5,3.4,glint,.9);
  }
  diamond(g,0,-38,2.6,5,gold);
  diamond(g,0,-38,1.5,3,ink);
  diamond(g,0,-39,.85,2,jade);

  // The back lip sits behind the jewel, the two inner edges catch its light.
  arc(g,0,-48,6,2,Math.PI,TAU,'#876843',1.5);
  for(const side of [-1,1]) {
    const prong=[[0,-43],[7,-49],[8,-55],[5,-60],[6,-54],[4,-50],[0,-47]]
      .map(([x,h])=>[side*x,h]);
    polygon(g,side<0?'#d6a75e':'#916336',prong);
    outline(g,prong,ink,.95);
    outline(g,prong.slice(3),'#ffefaa',1.15,false);
    outline(g,prong.slice(0,3),side<0?glint:gold,.7,false);
  }
  arc(g,0,-48,5.5,2,0,Math.PI,glint,1.1);
  diamond(g,0,-45,3,3,'#85542e');
  diamond(g,0,-46,2.4,2.3,glint);
}

function jadeStaff(g,t,item) {
  const pulse=.5+.5*Math.sin(t*1.8);
  const y=-55+1.4*pulse;
  cachedBase(g,item,staffBounds,staffBase);

  g.save();
  g.globalCompositeOperation='lighter';
  g.globalAlpha*=.78+.22*pulse;
  wash(g,0,y,31,34,'#30efc85e');
  wash(g,0,y,14,18,'#35ffe6ba');
  wash(g,0,-44,5,18,'#56e6bd79');
  g.restore();

  diamond(g,0,y,4.2,7.2,'#064655');
  diamond(g,0,y,3.8,6.8,'#0ca393');
  polygon(g,'#7fffe7',[[-3.8,y],[0,y-6.8],[.8,y-1],[0,y+6.8]]);
  polygon(g,'#dffff2',[[0,y-6.8],[3.8,y],[.8,y-1]]);
  diamond(g,-.4,y,1.65,4.7,'#ffffe2');
  wash(g,0,y,7,9,'#baffed70');
  diamond(g,0,-65,1.1,2.2,glint);
  for(let i=0;i<4;i++) {
    const age=(t*.29+i*.25)%1;
    const x=(i%2?1:-1)*(7+3*Math.sin(age*4+i));
    g.save();
    g.globalAlpha*=Math.sin(Math.PI*age);
    diamond(g,x,-49-age*21,1,1.45,i%2?jade:glint);
    g.restore();
  }
}

const honors=[
  null,
  {metal:'#edb758',edge:'#fff1ac',dark:'#925526',aura:'#ffcb52',radius:27,height:26},
  {metal:'#b1d9ed',edge:'#efffff',dark:'#546f91',aura:'#72e5ff',radius:24,height:22},
  {metal:'#df895a',edge:'#ffd6a1',dark:'#89462d',aura:'#ff8951',radius:24,height:22}
];

// Project each course onto the same hexagonal footprint, with three front faces.
function dais(g,y,r,h,top,front,trim) {
  const d=r*.36,w=r*.61;
  const rim=[[-r,y],[-w,y-d],[w,y-d],[r,y],[w,y+d],[-w,y+d]];
  for(let i=3;i<6;i++) {
    const a=rim[i],b=rim[(i+1)%6];
    const face=[a,b,[b[0],b[1]+h],[a[0],a[1]+h]];
    polygon(g,front,face);
    if(i!==4) polygon(g,i===3?'#02132566':'#ffffc923',face);
    outline(g,face,'#0e2730',.9);
  }
  polygon(g,top,rim);
  outline(g,rim,trim,.85);
  outline(g,[rim[0],rim[5],rim[4]],'#ffffda73',.7,false);
}

export const honorBounds={left:-36,top:-45,width:72,height:60};

export function honorBase(g,rank,p=honors[rank]) {
  const {radius:r,height:h,metal,edge,dark}=p;
  ellipse(g,'#091e29a3',3,1,r+3,10);
  dais(g,-4,r,4,'#6f887e','#30474a','#b9bea2');
  dais(g,-7,r-2,3,'#48665f','#1c3339',metal);
  dais(g,-h+2,r-5,h-9,'#668677','#194247','#69877d');
  for(const s of [-1,1]) {
    const x=s*(r-9);
    pixel(g,x-2,-h+8,4,h-9,ink);
    pixel(g,x-1,-h+9,2,h-11,dark);
    pixel(g,x-1,-h+9,1,h-12,metal);
    diamond(g,x,-4,3,2,metal);
    const curl=[[8,-4],[13,-6],[r-6,-11],[r-6,-8],[r-10,-5]]
      .map(([u,v])=>[s*u,v]);
    outline(g,curl,metal,1,false);
  }
  dais(g,-h,r-2,4,'#607f75','#213b40',dark);
  dais(g,-h-2,r-1,2,'#51766c',dark,metal);
  const y=-h-2;
  ellipse(g,'#112f37',0,y,r-6,6.6);
  arc(g,0,y,r-6,6.6,0,TAU,metal,.9);
  arc(g,0,y,r-9,5,0,TAU,'#709787',.8);
  for(let i=0;i<12;i++) {
    const a=i*TAU/12;
    diamond(g,Math.cos(a)*(r-7.5),y+Math.sin(a)*5.8,1.4,.8,edge);
  }
  const cy=rank===1?-8:-6;
  for(const [width,height,color] of [[10,9,ink],[9,8,metal],[7.5,6.7,'#132d36']]) {
    polygon(g,color,beveled(0,cy,width,height,4));
  }
  for(const side of [-1,1]) diamond(g,side*9,cy,1.7,2.4,edge);
  g.textAlign='center';
  g.textBaseline='middle';
  g.font=gameFont(10);
  g.fillStyle=edge;
  g.fillText(String(rank),0,cy+.6);
}

function drawStatue(g,item,t,statue) {
  const {rank}=item,p=honors[rank],scale=rank===1?1.15:1;
  const phase=t*1.6+rank,breath=Math.sin(phase);
  cachedBase(g,item,honorBounds,c=>honorBase(c,rank,p));
  g.save();
  g.translate(0,-p.height-2);
  const y=statue?-30*scale:-18+breath*1.3;
  const r=statue?15*scale:12;
  g.save();
  g.globalCompositeOperation='lighter';
  g.globalAlpha*=.84+.12*breath;
  wash(g,0,y,r*1.85,r*2,p.aura+'70');
  wash(g,0,0,22,9,p.aura+'92');
  if(!statue) wash(g,0,-7,5,17,p.aura+'a0');
  g.restore();
  for(let i=0;i<6;i++) {
    const a=i*TAU/6-Math.PI/2;
    arc(g,0,y,r,r,a+.1,a+TAU/6-.1,p.metal,.9);
    arc(g,0,y,r+2,r+2,a+.3,a+.74,p.edge,.6);
    diamond(g,Math.cos(a)*r,y+Math.sin(a)*r,1.4,2,p.edge);
  }
  for(let i=0;i<9;i++) {
    const age=(t*.27+i/9)%1;
    const x=Math.sin(i*9+age*1.4)*(r+4);
    g.save();
    g.globalAlpha*=Math.sin(age*Math.PI);
    diamond(g,x,1-age*38,.9,1.6,p.edge);
    g.restore();
  }
  if(statue) {
    ellipse(g,'#0c2128b0',1,0,10,2.8);
    g.drawImage(statue,-36*scale,-50*scale,72*scale,56*scale);
  } else {
    // Facets surround a jade core suspended over a lotus socket.
    for(const s of [-1,1]) {
      const leaf=[[0,1],[s*8,-2],[s*12,-8],[s*5,-5],[0,-1]];
      polygon(g,'#265957',leaf);
      outline(g,leaf,p.metal);
      outline(g,[[0,0],[s*7,-3],[s*12,-8]],p.edge,.7,false);
    }
    diamond(g,0,y,7.5,12,ink);
    diamond(g,0,y,6.6,11,p.metal);
    diamond(g,0,y,5.5,9.5,'#116967');
    polygon(g,'#45d4b4',[[-5.5,y],[0,y-9.5],[1,y-1],[0,y+9.5]]);
    polygon(g,'#b6ffed',[[0,y-9.5],[5.5,y],[1,y-1]]);
    diamond(g,0,y,2.5,6,jade);
    diamond(g,0,y,1.3,4,'#ffffee');
    wash(g,0,y,11,14,'#70ffe884');
  }
  g.restore();
}

export function drawTowerSite(g,item,hero,atlas,time,reduced,statueImage) {
  const t=reduced?0:time,dx=Math.abs(hero.x-item.x),depth=item.y-hero.y;
  g.save();
  g.translate(item.x,item.y);
  if(item.type==='sky-tower') {
    const span=Math.min(154,180-depth*.33);
    g.globalAlpha*=1-.79*clamp((span-dx)/26,0,1)*clamp(depth/15,0,1)*clamp((item.h-depth)/48,0,1);
    drawPagoda(g,item,t,reduced);
  } else if(item.type==='tower-lamp') {
    if(dx<12 && depth>0 && depth<66) g.globalAlpha*=.3;
    jadeStaff(g,t+item.x*.1+item.y*.035,item);
  } else if(item.type==='tower-keeper') {
    if(dx<22 && depth>0 && depth<56) g.globalAlpha*=.35;
    halo(g,-39,13,t,gold);
    drawPerson(g,atlas,sectRoles.indexOf('elder'),0,0,51);
    if(dx>65 || depth<-25 || depth>85) label(g,-62,item.name,111);
  } else {
    const entry=hero.player?.towerBoard?.permanent?.[item.rank-1];
    const statue=statueImage(entry,item.rank);
    const height=statue?item.h-5:honors[item.rank].height+36;
    const half=depth>34?22:34;
    g.save();
    if(depth>0) g.globalAlpha*=1-.73*clamp((half-dx)/8,0,1)*clamp((height-depth)/10,0,1);
    drawStatue(g,item,t,statue);
    g.restore();
    if(entry && (dx>48 || depth>0 || depth<-85)) label(g,13,entry.name,item.rank===1?82:68,8);
  }
  g.restore();
}
