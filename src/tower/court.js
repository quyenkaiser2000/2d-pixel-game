import {canvas,clamp,ellipse,pixel,polygon,randomFrom} from '../engine/pixels.js';
import {bridgeOffset} from '../maps/tong-mon/bridges.js';
import {arc,beveled,diamond,outline,path,TAU,wash} from '../maps/tong-mon/inlay-art.js';
import {courtStone,drawMasonryCheeks,drawMasonryFlight,drawRetainingEdge,drawStairFootShadow} from '../maps/tong-mon/masonry-art.js';
import {towerHall,towerKeeper,towerLamps,towerRailBounds,towerRidge,towerStair,towerStatues,towerWalls} from './site.js';
import {artFrame,artTime,createArtCache} from '../engine/art-cache.js';
// Redraw a quarter step apart from the other animated pieces.
const lightLane=.5;

const ink='#193b40',metal='#c7a15f',light='#ffe4a2',jade='#a4ffd8';
const stone={...courtStone,tread:['#b3c1ad','#d0ceb0','#bdc6ab'],riser:['#6c897b','#5a7d73'],
  wall:['#243e41','#54736b','#395a58','#a4b497','#8fa795','#d9d8b3','#48675f','#718c7a','#44645e','#bcc9a8']};
const [west,north,south]=towerWalls;
const court=[...west,...north,...south.slice().reverse()];
const flags=['#abb6a1','#b6bda6','#a6b29e','#b2bba5','#bbc0a6','#a8b5a3'];
const {x:cx,y:cy}=towerKeeper;
const polar=(r,a)=>[cx+r*Math.cos(a),cy+.46*r*Math.sin(a)];
const ten=Array.from({length:10},(_,i)=>i*TAU/10-Math.PI/2);

function upland(g,land,random) {
  const {x,y,rx,ry}=towerRidge;
  for(let i=0;i<3300;i++) {
    const px=x+(random()*2-1)*rx,py=y+(random()*2-1)*ry;
    if(land.marginAt(px,py)<8 || land.biomeAt(px,py)!==0) continue;
    ellipse(g,i%3?'#293f432e':'#c3bb6240',px,py,2+random()*6,1+random()*2);
    if(i%3===0) pixel(g,px-1,py,1+random()*3,1,i%2?'#d0cb89a0':'#2d4f42');
  }
}

// Follow the final bridge tangent before opening out into the square landing.
function approach(g,{along,end,length,width},random) {
  function point(t,k) {
    const u=t*t*(3-2*t);
    const [x,y]=bridgeOffset(along(end-3+(length-end+3)*t),k*width/2);
    const [left,bottom]=west[1],right=north[0][0];
    return [x+((left+right-k*(right-left))*.5-x)*u,y+(bottom+2-y)*t**6];
  }
  const track=k=>Array.from({length:15},(_,i)=>point(i/14,k));
  polygon(g,ink,[...track(1),...track(-1).reverse()]);
  for(let row=0;row<10;row++) {
    const a=row/10,b=(row+.94)/10,joint=row%2?.22:-.22;
    for(const [left,right] of [[-1,joint-.012],[joint+.012,1]]) {
      const slab=[point(a,left),point(a,right),point(b,right),point(b,left)];
      polygon(g,flags[Math.floor(random()*flags.length)],slab);
      outline(g,slab.slice(0,2),'#eee6bc',.8,false);
      for(let n=0;n<8;n++) {
        const [px,py]=point(a+random()*.085,left+random()*(right-left));
        pixel(g,px,py,2+random()*3,1,n%2?'#31524745':'#f4f5c83d');
      }
    }
  }
  for(const side of [-1,1]) {
    for(const [k,c,w] of [[1,ink,5],[.99,'#98a792',3],[.96,'#ede1b4',1],[.81,'#44685f',3],[.81,metal,1]]) {
      outline(g,track(side*k),c,w,false);
    }
    for(const n of [3,6,9]) {
      const [x,y]=point(n/10,side*.81);
      diamond(g,x,y,4,3,ink);
      diamond(g,x,y,2,1.6,light);
    }
  }
  const [x,y]=point(.55,0);
  for(const [r,c] of [[15,ink],[13,metal],[12,'#396e66']]) diamond(g,x,y,r,r*.67,c);
  for(const side of [-1,1]) {
    outline(g,[[x,y+6],[x+side*8,y],[x+side*4,y],[x,y-6]],light,1,false);
  }
  diamond(g,x,y,2,4,jade);
}

function paving(g,random) {
  polygon(g,ink,court);
  drawRetainingEdge(g,south.slice(1,-1),17,stone,314);
  g.save();
  path(g,court);
  g.clip();
  for(let j=0;j<17;j++) for(let i=0;i<11;i++) {
    const x=west[0][0]-33+i*35+(j%2)*17,y=north[1][1]-4+j*14;
    pixel(g,x,y,35,14,'#697e73');
    pixel(g,x+1,y+1,34,13,flags[Math.floor(random()*flags.length)]);
    pixel(g,x+1,y+1,34,1,'#ebebc6b0');
    pixel(g,x+1,y+1,1,12,'#e5e9c5a3');
    pixel(g,x+2,y+13,33,1,'#68796245');
    for(let k=0;k<13;k++) {
      const px=x+1+random()*28,py=y+2+random()*10;
      pixel(g,px,py,1+random()*5,k%4?1:2,k%2?'#f4f2c737':'#3353462e');
    }
    if(random()<.18) outline(g,[[x+9,y],[x+7,y+4],[x+9,y+6],[x+5,y+10]],'#425f545e',.8,false);
  }
  for(const [w,c] of [[29,'#556c6377'],[24,'#e4dfb2'],[22,'#57786d'],[18,'#839a85'],[8,'#344f4f']]) outline(g,court,c,w);
  for(const s of [-1,1]) {
    const x=cx+s*112,y=cy-12;
    // Worn side panels with cloud scrolls at the four corners.
    const panel=beveled(x,y,24,40,9);
    polygon(g,'#829e8785',panel);
    outline(g,panel,'#697e66',3);
    outline(g,panel,'#efdb9c');
    for(const a of [-1,1]) for(const b of [-1,1]) {
      const line=[[19,15],[19,29],[14,35],[4,35],[4,31],[11,31],[15,26],[11,23],[8,26]]
        .map(([u,v])=>[x+a*u,y+b*v]);
      outline(g,line,'#5c786e',3,false);
      outline(g,line,'#d6d298',1,false);
    }
    for(const [w,c] of [[14,'#4c695f'],[11,'#d7c98e'],[9,'#456461'],[4,'#aec3a0']]) diamond(g,x,y,w,w*1.35,c);
  }
  g.restore();
}

// A coping slab has depth in the ground plane. Its front edge projects
// vertically down to the foundation, including on the diagonal returns.
function parapet(g,a,b,h,random) {
  if(a[0]>b[0]) [a,b]=[b,a];
  const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
  const nx=-dy*4/length,ny=dx*2.8/length;
  const at=(t,z,d=1)=>[a[0]+t*dx+nx*d,a[1]+t*dy+ny*d-z];
  const slab=(from,to,z)=>[at(from,z,-1),at(to,z,-1),at(to,z),at(from,z)];
  const face=(from,to,top,foot)=>[at(from,top),at(to,top),at(to,foot),at(from,foot)];
  const count=Math.max(1,Math.round(length/17));
  polygon(g,'#112b3670',slab(0,1,0).map(([x,y])=>[x+4,y+4]));
  if(dx) {
    polygon(g,ink,face(0,1,h,0));
    const blocks=['#506e68','#526960','#5e7970','#496963'];
    for(let row=0;row<2;row++) {
      const height=(h-4)/2,z=h-2-row*height;
      for(let i=0;i<=count;i++) {
        const start=(i-row*.5)/count;
        const l=Math.max(0,start),r=Math.min(1,start+1/count);
        if(l>=r) continue;
        const shape=face(l,r,z,z-height);
        polygon(g,blocks[Math.floor(random()*blocks.length)],shape);
        outline(g,shape,'#263f40',.8);
        outline(g,[at(l,z-.9),at(r,z-.9)],'#bbcfab70',.7,false);
      }
    }
    polygon(g,'#162c32ae',face(0,1,h,h-3));
    polygon(g,'#829886',face(0,1,2,1));
    outline(g,[at(0,h-1),at(1,h-1)],'#bb9761',1,false);
    if(dx>32) {
      // Carve a mirrored cloud motif into the face, aligned with its slope.
      g.save();
      g.translate(...at(.5,h*.5));
      g.transform(1,dy/dx,0,1,0,0);
      const span=Math.min(20,dx*.5-6);
      const frame=beveled(0,0,span,3.5,2);
      polygon(g,'#0c2834',frame);
      outline(g,frame,'#d1bb80',.95);
      for(const side of [-1,1]) {
        const curl=[[2,0],[5,-1.8],[span-2,-1.8],[span-4,1.5],[5,1.5],[6,0]];
        outline(g,curl.map(([x,y])=>[side*x,y]),'#ffcf79',1,false);
      }
      diamond(g,0,0,3,2.6,metal);
      diamond(g,0,0,1.7,1.6,'#abffe6');
      g.restore();
    }
  }
  const cap=slab(0,1,h);
  polygon(g,'#96aa95',cap);
  outline(g,cap,'#102738',1.5);
  for(const [d,color] of [[-.63,'#4b6969'],[.32,'#849e89'],[.76,'#fff0bf']])
    outline(g,[at(0,h,d),at(1,h,d)],color,1,false);
  for(let i=1;i<count;i++) {
    const t=i/count;
    outline(g,[at(t,h,-1),at(t,h)],'#445c56',1.1,false);
    outline(g,[at(t+1/length,h,-1),at(t+1/length,h)],'#d3d5ad',.8,false);
    if(random()<.5) {
      const [x,y]=at(t,h,.5);
      outline(g,[[x,y],[x-2,y+1],[x-1,y+3]],'#344e47',.8,false);
      for(let j=0;j<7;j++) pixel(g,x+random()*5-3,y+random()*2-1,1,1,j%2?'#586e50':'#788952');
    }
  }
}

function pier(g,x,y,h,drop) {
  g.save();
  g.translate(x,y);
  const course=(r,top,bottom,body,cap)=>{
    const rim=beveled(0,-top,r,r*.51,r*.34);
    const foot=rim.map(([u,v])=>[u,v+top-bottom]);
    for(let i=3;i<=5;i++) {
      polygon(g,[ink,body,'#819584'][i-3],[rim[i],rim[i+1],foot[i+1],foot[i]]);
    }
    outline(g,foot.slice(3,7),ink,1,false);
    polygon(g,cap,rim);
    outline(g,rim,ink,.9);
    outline(g,rim.slice(3,7),'#d3d6b0',.85,false);
  };
  if(drop) {
    course(6,-11,-15,'#314c48','#778f7a');
    course(4,0,-11,'#44635d','#82977e');
    diamond(g,0,8,2.3,4,ink);
    diamond(g,0,8,1.2,2.5,'#a39769');
  }
  course(6,3,0,'#3b5854','#839981');
  course(5,5,3,'#506c64','#a6b399');
  course(4,h-4,5,'#1e444b','#667f72');
  course(5,h-2,h-4,'#b3813e','#ffd586');
  course(6,h,h-2,'#57766d','#a8b69b');
  diamond(g,0,-h,4,2,'#3c625b');
  diamond(g,0,-h,2.3,1.2,light);
  diamond(g,0,2-h*.5,2.3,3.6,'#ffcc74');
  diamond(g,0,2-h*.5,1.4,2.5,'#5ce5c7');
  g.restore();
}

function rail(g,points,random) {
  const front=points===south;
  const h=front?12:15;
  const posts=[points[0]];
  for(let i=1;i<points.length;i++) {
    const [x,y]=points[i-1],dx=points[i][0]-x,dy=points[i][1]-y;
    const count=Math.max(1,Math.round(Math.hypot(dx,dy)/54));
    for(let j=1;j<=count;j++) {
      const next=[x+dx*j/count,y+dy*j/count];
      parapet(g,posts.at(-1),next,h,random);
      posts.push(next);
    }
  }
  for(const [x,y] of posts) {
    // Staff sockets serve as the end stones at the bridge and garden gates.
    if(towerLamps.some(lamp=>Math.hypot(lamp.x-x,lamp.y-y)<9)) continue;
    pier(g,x,y,h+5,front && y>south[1][1]+3);
  }
}

// Preserve fine diagonal carving through zoom changes. The terrain tiles
// carry the foundation only. Reuse the same rail art for the overview.
let railArt;
export function drawTowerRails(g) {
  const {x:left,y:top,w,h}=towerRailBounds,scale=3;
  if(!railArt) {
    railArt=canvas(w*scale,h*scale);
    const layer=railArt.getContext('2d'),random=randomFrom(2165);
    layer.setTransform(scale,0,0,scale,-left*scale,-top*scale);
    layer.lineJoin='round';
    for(const line of towerWalls) rail(layer,line,random);
  }
  g.save();
  g.imageSmoothingEnabled=true;
  g.drawImage(railArt,left,top,w,h);
  g.restore();
}

function lotus(g) {
  for(const {x,y,rank} of towerStatues) {
    for(const [w,c] of [[8,'#e2d9ab'],[6,'#486762'],[4,metal],[3,'#213f43']])
      outline(g,[[cx,cy],[x,y]],c,w,false);
    const r=rank===1?37:33;
    for(const [f,c] of [[1.04,ink],[1,metal],[.95,'#335d58'],[.82,'#938559'],[.78,'#173e3b']])
      ellipse(g,c,x,y,r*f,r*f*.43);
    for(let i=0;i<16;i++) {
      const a=i*TAU/16;
      diamond(g,x+Math.cos(a)*r*.9,y+Math.sin(a)*r*.39,1.6,1.2,light);
    }
  }
  const shade=g.createLinearGradient(0,cy-31,0,cy+31);
  shade.addColorStop(0,'#142d35');
  shade.addColorStop(.55,'#30645b');
  shade.addColorStop(1,'#193d43');
  for(const [r,c] of [[71,'#e6d7a5'],[69,ink],[66.5,metal],[65,shade]]) ellipse(g,c,cx,cy,r,r*.46);
  for(let i=0;i<80;i++) {
    const a=i*TAU/80;
    outline(g,[polar(64,a),polar(i%4===0?56:61,a)],i%4===0?light:'#9b9c71',1,false);
  }
  for(const a of ten) {
    for(const [offset,r,c,edge] of [[TAU/20,49,'#385e55','#9f9f70'],[0,52,'#377565','#c5ae72']]) {
      const p=a+offset;
      const petal=[[7,0],[26,-.27],[r*.78,-.18],[r,0],[r*.78,.18],[26,.27]].map(([d,u])=>polar(d,p+u));
      polygon(g,c,petal);
      polygon(g,'#1a4144a8',[petal[0],...petal.slice(3)]);
      outline(g,petal,edge);
    }
  }
  for(const r of [56,20,16]) arc(g,cx,cy,r,r*.46,0,TAU,metal,1.2);
  for(const a of ten) {
    const [x,y]=polar(60,a);
    diamond(g,x,y,5,3,ink);
    diamond(g,x,y,3.5,2.5,metal);
    diamond(g,x,y,2,1.5,'#326357');
  }
}

export function drawTowerCourt(g,land) {
  const random=randomFrom(2165);
  g.save();
  g.lineJoin='round';
  upland(g,land,random);
  paving(g,random);
  approach(g,land.crossings.find(bridge=>bridge.id==='thong-thien'),random);
  for(const side of [-1,1]) {
    const [x,y]=side<0?west[0]:north.at(-1);
    for(let i=3;i>=0;i--) {
      const left=x+side*(i*5-5)-(side<0?5:0);
      pixel(g,left,y+1,6,45,ink);
      pixel(g,left,y+2,5,43,i%2?'#9dac94':'#849b87');
      pixel(g,left,y+2,1,43,'#d9d3aa');
      pixel(g,left,y+18+i%2*8,5,1,'#637d74');
    }
  }
  for(const {x,y} of towerLamps) {
    const shadow=g.createLinearGradient(x,y,x+21,y+11);
    shadow.addColorStop(0,'#102436ab');
    shadow.addColorStop(1,'#10243619');
    polygon(g,shadow,[[x-3,y+1],[x+4,y-1],[x+18,y+6],[x+24,y+8],
      [x+22,y+13],[x+15,y+11],[x+14,y+9],[x+5,y+5]]);
  }
  const shadow=g.createLinearGradient(0,towerHall.y-23,0,towerHall.y+36);
  shadow.addColorStop(0,'#0f223bcb');
  shadow.addColorStop(1,'#1a2f3a00');
  polygon(g,shadow,[[-114,-37],[108,-37],[135,8],[98,35],[-72,28],[-112,-5]]
    .map(([dx,dy])=>[towerHall.x+dx,towerHall.y+dy]));
  lotus(g);
  drawStairFootShadow(g,towerStair,9,stone);
  drawMasonryFlight(g,towerStair,stone);
  drawMasonryCheeks(g,towerStair,9,stone);
  for(const side of [-1,1]) {
    const x=towerStair.x+side*36,y=towerStair.bottom-16;
    pixel(g,x-6,y,12,16,ink);
    pixel(g,x-5,y+3,9,12,'#92a58e');
    pixel(g,x-6,y+1,12,2,light);
    pixel(g,x-7,y+12,14,3,'#466960');
    diamond(g,x,y,7,4,'#c9b177');
    diamond(g,x,y-4,5,7,ink);
    diamond(g,x,y-4,3,5,jade);
  }
  g.restore();
}

// The ten stones record permanent clears. Light runs beneath actors, even
// when a visitor is standing in the middle of a channel.
export function drawTowerLightLayer(g,t,lit,reduced) {
  g.globalCompositeOperation='lighter';
  wash(g,cx,cy,78,40,'#47db985d');
  wash(g,cx,towerStair.top+7,49,26,'#ffc45465');
  for(const s of [-1,1]) wash(g,cx+36*s,towerStair.bottom-20,14,15,'#6effc388');
  for(const {x,y} of towerLamps) {
    const pulse=Math.sin((t+x*.1+y*.035)*1.8);
    wash(g,x,y,31+2*pulse,14+pulse,'#48edc35c');
  }
  for(let i=0;i<ten.length;i++) {
    const a=ten[i],pulse=.5+.5*Math.sin(t*1.8-i*TAU/10);
    const [x,y]=polar(60,a);
    if(i<lit) {
      wash(g,x,y,12,8,'#59ecbb88');
      diamond(g,x,y,3.8,2.4,jade);
    }
    g.save();
    g.globalAlpha*=.22+pulse*.73;
    arc(g,cx,cy,54,24.84,a-.16,a+.16,'#99efc086',1);
    outline(g,[polar(35,a-.16),polar(52,a),polar(35,a+.16)],'#8efacc96',1,false);
    g.restore();
  }
  for(const {x,y,rank} of towerStatues) {
    const u=reduced?.68:.49+.5*((t*.26+rank/3)%1);
    const px=cx+(x-cx)*u,py=cy+(y-cy)*u;
    g.save();
    g.globalAlpha*=Math.sin((u-.49)*TAU);
    wash(g,px,py,11,8,'#81f5b897');
    diamond(g,px,py,2,1.4,'#ffebaa');
    g.restore();
  }
  if(!reduced) for(let i=0;i<32;i++) {
    const a=i*2.4,age=(t*(.106+.015*(i%3))+i*.618)%1;
    const px=cx+Math.cos(a)*(i%2?139:85)+Math.sin(a+age*6)*7;
    const py=cy+Math.sin(a)*71-age*36;
    g.save();
    g.globalAlpha*=Math.sin(age*Math.PI)*.8;
    pixel(g,px,py,1+i%2,1,i%4?jade:light);
    g.restore();
  }
}

// The light is additive throughout, so its copy is added onto the court.
export const towerLightBounds={left:cx-218,top:cy-113,width:404,height:200};
const lightCache=createArtCache({...towerLightBounds,blend:'lighter'});

export function drawTowerLight(g,hero,time,reduced) {
  const near=clamp(1-Math.hypot(hero.x-cx,hero.y-cy)/184,0,1);
  const lit=hero.player?.tower?.highest??0,frame=reduced?-1:artFrame(time,lightLane);
  g.save();
  g.globalAlpha*=.55+near*.4;
  lightCache(g,frame+':'+lit,c=>drawTowerLightLayer(c,reduced?0:artTime(frame,lightLane),lit,reduced));
  g.restore();
}
