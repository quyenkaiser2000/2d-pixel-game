import {detailLine,pixel,polygon} from '../../engine/pixels.js';
import {beveled,diamond,outline,path,wash} from './inlay-art.js';
import {jewel} from './seal-stone-art.js';
import {drawProjectedRoof} from './van-kiem-roof.js';
import {drawPorchRails} from './van-kiem-architecture.js';
import {frontRect,paintTextureSample} from './architecture-materials.js';
import {islandCompounds,swordHallPlan,swordHallView,swordStairFlights} from './island-layout.js';

import {lotusMount,paintRelic,relicAir,relicHeight} from './van-kiem-relic.js';
import {hangingSilk,palaceLamp,swordPortal} from './van-kiem-portal.js';
import {swordPalette} from './van-kiem-palette.js';

const crown={left:-117,right:117,front:-17,back:-113,eave:179,rise:38,hip:64,backInset:34,gable:27};
const canopy={left:swordHallPlan.main.left-41,right:swordHallPlan.main.right+41,
  front:swordHallPlan.main.front+16,back:swordHallPlan.main.back-11,eave:110,rise:43,hip:61,backInset:32,gable:26};
const spires=swordHallPlan.towers.map(tower=>{
  const upper={left:tower.left+7,right:tower.right-7,front:tower.front-12,back:tower.back+12};
  const roof={left:upper.left-11,right:upper.right+11,front:upper.front+9,back:upper.back-10,
    eave:151,rise:36,hip:26,backInset:11};
  return {tower,upper,roof};
});

const {depthScale,heightScale,doorY}=swordHallView;
const elevation=(d,z)=>doorY+d*depthScale-z*heightScale;
const ridgeY=roof=>elevation((roof.front+roof.back)/2,roof.eave+roof.rise);
const summit=ridgeY(crown);
const gables=[crown,canopy].map(({front,right,eave,gable})=>({
  jewelY:elevation(front+3,eave+gable-3)-5-doorY,
  dropY:elevation(front,eave+24)+22-doorY,
  outer:right-3
}));
export const swordHallHeight=Math.ceil(islandCompounds.sword.hall.y-summit+relicHeight);

export function drawSwordHallLight(ctx,axis,time,reduced,bounds) {
  ctx.save();
  ctx.globalCompositeOperation='screen';
  ctx.translate(axis,doorY);
  if(bounds.y<summit+36 && bounds.x<axis+125 && bounds.x+bounds.width>axis-125) {
    ctx.save();
    ctx.translate(0,summit-doorY);
    relicAir(ctx,time,reduced);
    ctx.restore();
  }
  const pulse=reduced?0:Math.sin(time*1.85);
  for(const {jewelY,dropY,outer} of gables) {
    wash(ctx,0,jewelY,20+3*pulse,24,'#489bff97');
    wash(ctx,0,jewelY,5,13,'#6defffbb');
    for(const x of [-outer,outer]) wash(ctx,x,dropY,9,13,'#67d3ff99');
  }
  wash(ctx,0,-30,26,39,'#558bff80');
  wash(ctx,0,0,26+pulse*4,10,'#ffcf88c4');
  wash(ctx,0,-11,5,29,'#fff9bdeb');
  for(const {roof} of spires) {
    const x=(roof.left+roof.right)/2;
    wash(ctx,x,ridgeY(roof)-doorY-6,19,26,'#5bdfff88');
    wash(ctx,Math.sign(x)*83,-48,25+pulse,30,'#ffb34577');
    wash(ctx,x,-52,25,25,'#ffb3456d');
  }
  ctx.restore();
}

const stone={
  top:'#98afca',front:'#425979',bevel:'#ced7df',edge:'#15223d',
  wood:'#192847',beam:'#614134',gold:swordPalette.gold
};
const sources={
  window:[.219,.655,.037,.111],
  carving:[.193,.849,.083,.061],
  pillar:[.402,.594,.016,.138]
};

function frontTexture(ctx,project,image,kind,left,right,depth,low,high,opacity=1) {
  if(!image) return;
  const [x,y]=project(left,depth,high),[end,bottom]=project(right,depth,low);
  ctx.save();
  ctx.globalAlpha*=opacity;
  paintTextureSample(ctx,image,sources[kind],x,y,end-x,bottom-y);
  ctx.restore();
}

function columnAxis({left,right},bays,index) {
  if(index===0) return left+4;
  if(index===bays) return right-4;
  return left+(right-left)*index/bays;
}

function coping(ctx,project,a,b,front,z,depth) {
  polygon(ctx,stone.bevel,[[a,front,z],[b,front,z],[b,front+depth,z],[a,front+depth,z]]
    .map(p=>project(...p)));
  frontRect(ctx,project,a,b,front+depth,z-3,z,'#576d89');
  const top=project(a,front+depth,z),end=project(b,front+depth,z);
  detailLine(ctx,...top,...end,'#e7e6cc');
}

function masonry(ctx,project,image,part,bays,porch) {
  const {left,right,front,back}=part;
  const base=swordHallView.groundHeight;
  polygon(ctx,stone.top,[[left,back,0],[right,back,0],[right,front,0],[left,front,0]].map(p=>project(...p)));
  const halfTop=porch ? porch.topWidth/2 : 0, halfBottom=porch ? porch.width/2 : 0;
  const spans=porch ? [[left,-halfTop,left,-halfBottom],[halfTop,right,halfBottom,right]] : [[left,right,left,right]];
  for(const [a,b,footA,footB] of spans) {
    ctx.save();
    path(ctx,[[a,front,3],[b,front,3],[footB,front+4,base],[footA,front+4,base]].map(p=>project(...p)));
    ctx.clip();

    frontRect(ctx,project,a,b,front,base,0,stone.edge);
    frontRect(ctx,project,a+1,b-1,front,base+6,-5,stone.front);
    frontRect(ctx,project,a,b,front,base+10,base+15,'#28314f');
    frontRect(ctx,project,a,b,front,base+12,base+13,stone.gold);
    coping(ctx,project,a,b,front,base+8,3);
    coping(ctx,project,a,b,front,-6,2);
    coping(ctx,project,a,b,front,0,4);

    // Stone reliefs fill the bays between the same axes used for the column bases above.
    for(let i=0;i<bays;i++) {
      const first=Math.max(a,columnAxis(part,bays,i)+5), last=Math.min(b,columnAxis(part,bays,i+1)-5);
      if(last-first<12) continue;
      const [lx,ty]=project(first,front,-11),[rx,by]=project(last,front,base+16);
      const frame=[[lx+2,ty],[rx-2,ty],[rx,ty+2],[rx,by-2],[rx-2,by],[lx+2,by],[lx,by-2],[lx,ty+2]];
      polygon(ctx,'#193051',frame);
      frontTexture(ctx,project,image,'carving',first+2,last-2,front,base+18,-13,.60);
      outline(ctx,frame,'#122938',2);
      outline(ctx,frame,stone.gold,.82);
      outline(ctx,frame.slice(0,3),'#213945',1.25,false);
      if(last-first>30) {
        jewel(ctx,(lx+rx)/2,(ty+by)/2,3.4,5.1,'#5cc7ff');
        for(const end of [lx,rx]) diamond(ctx,end,(ty+by)/2,1.4,2.2,'#f8d591');
      }
    }
    for(let i=0;i<=bays;i++) {
      const x=columnAxis(part,bays,i);
      if(x<a || x>b) continue;
      frontRect(ctx,project,x-5,x+5,front+3,base+5,-4,'#1c2b48');
      frontRect(ctx,project,x-4,x+3,front+3,base+6,-7,'#839bb4');
      frontRect(ctx,project,x-3,x-2,front+3,base+7,-8,'#c1d5e7');
      frontRect(ctx,project,x-1,x+1,front+3,base+17,-16,'#2f4366');
      frontRect(ctx,project,x-4,x+4,front+3,-12,-10,stone.gold);
      coping(ctx,project,x-5,x+5,front+3,-6,1.2);
      coping(ctx,project,x-6,x+6,front+3,base+8,1.2);
    }
    ctx.restore();
  }
}

function pilaster(ctx,project,image,x,d,height,width,base) {
  const foot=Math.min(8,height*.19), head=Math.min(8,height*.21);
  const low=base+foot,high=base+height-head;
  const half=width/2, cap=half*.84;
  const shaft=[[x-half,d,low],[x+half,d,low],[x+cap,d,high],[x-cap,d,high]].map(p=>project(...p));
  const [sx,top]=shaft[3], [right,bottom]=shaft[1];
  const bevel=ctx.createLinearGradient(sx-1,0,right,0);
  bevel.addColorStop(0,'#5d7398');
  bevel.addColorStop(.24,'#e4e4d3');
  bevel.addColorStop(.57,'#a6b5cc');
  bevel.addColorStop(1,'#354972');
  polygon(ctx,'#07162b99',shaft.map(([x,y])=>[x+3,y-1]));
  outline(ctx,shaft,stone.edge,1.9);
  polygon(ctx,bevel,shaft);
  frontTexture(ctx,project,image,'pillar',x-cap+.85,x+cap-.85,d,low+2,high-2,.19);
  if(height>60) {
    const [u,y]=project(x,d,high);
    for(const dz of [low+6,high-7]) {
      const [X,Y]=project(x,d,dz);
      const ring=beveled(X,Y,half+1.25,2.3,1);
      polygon(ctx,'#172547',ring);
      outline(ctx,ring,stone.gold,.9);
      diamond(ctx,X,Y,2.3,1.6,'#ffefaa');
    }
    const mid=(y+bottom)/2;
    diamond(ctx,u,mid,half*.55,(bottom-y)*.39,stone.edge);
    diamond(ctx,u,mid,half*.35,(bottom-y)*.32,stone.gold);
    jewel(ctx,u,mid,1.7,3.7,'#7ae4ff');
  }
  detailLine(ctx,sx+.65,top+1,shaft[0][0]+.65,bottom-1,'#d0dac3af',.65);
  for(const z of [low+2,high-4]) {
    frontRect(ctx,project,x-half-.5,x+half+.5,d,z-1,z+2,stone.edge);
    frontRect(ctx,project,x-half,x+half,d,z,z+1.4,stone.gold);
  }

  frontRect(ctx,project,x-half-2.2,x+half+2.2,d+2,base,base+foot*.53,'#38496a');
  coping(ctx,project,x-half-2.2,x+half+2.2,d+1,base+foot*.54,2.2);
  frontRect(ctx,project,x-half-1,x+half+1,d+1,base+foot*.54,low,'#8695ac');
  coping(ctx,project,x-half-1,x+half+1,d,low,1.4);

  frontRect(ctx,project,x-cap-1,x+cap+1,d+.8,high,high+head*.35,'#516584');
  coping(ctx,project,x-cap-2,x+cap+2,d+1,high+head*.55,1.8);
  frontRect(ctx,project,x-cap-2.5,x+cap+2.5,d+2,high+head*.56,base+height,'#aec0d1');
  frontRect(ctx,project,x-cap-2.5,x+cap+2.5,d+2,high+head*.59,high+head*.72,'#526c8c');
}

// Keep individual panes recessed under the lintel. Light falls on the sill
// and the inside of the frame, away from the outer stone piers.
function lightBay(ctx,project,left,right,front,low,high) {
  const [x,y]=project(left,front,high),[r,b]=project(right,front,low);
  const w=r-x,h=b-y;
  const shade=ctx.createLinearGradient(0,y,0,b);
  shade.addColorStop(0,'#07192ce3');
  shade.addColorStop(.34,'#112655de');
  shade.addColorStop(.65,'#e88737a6');
  shade.addColorStop(1,'#75452bcb');
  pixel(ctx,x,y,w,h,shade);
  wash(ctx,x+w/2,b-h*.33,w*.67,h*.54,'#ffeb9eed');
  const panes=w>27?3:1;
  for(let i=0;i<panes;i++) {
    const px=x+w*(i+.5)/panes,cy=y+h*.61;
    const radius=Math.min(4,w/panes*.33),rise=Math.min(7,h*.2);
    const tracery=[[px,cy-rise],[px+radius,cy],[px,cy+rise],[px-radius,cy]];
    for(const [color,width] of [[stone.edge,1.9],['#d7b573',.9]]) {
      outline(ctx,[[px,y],tracery[0]],color,width,false);
      outline(ctx,tracery,color,width);
      outline(ctx,[tracery[2],[px,b]],color,width,false);
    }
    diamond(ctx,px,cy,1.35,2.3,'#fff4b6');
    if(i===0) continue;
    const bar=x+w*i/panes;
    pixel(ctx,bar-1,y,2,h,stone.edge);
    pixel(ctx,bar-1,y,1,h,'#bd985e');
  }
  for(const py of [y+h*.32,b-3]) {
    pixel(ctx,x,py,w,2,stone.edge);
    pixel(ctx,x,py,w,1,'#bd985e');
  }
  if(h>30) {
    const arch=[[x,y],[x,y+h*.67],[x+w*.09,y+h*.47],[x+w*.24,y+h*.39],
      [x+w*.28,y+h*.32],[x+w*.5,y+h*.24],[x+w*.72,y+h*.32],[x+w*.76,y+h*.39],
      [r-w*.09,y+h*.47],[r,y+h*.67],[r,y]];
    polygon(ctx,'#122443ed',arch);
    for(const [c,size] of [[stone.edge,3.3],[stone.gold,1.7],['#fff1c5',.65]])
      outline(ctx,arch,c,size,false);
    for(const s of [-1,1]) {
      const px=x+w/2;
      const hook=[[.4,.48],[.32,.33],[.23,.32],[.19,.23],[.28,.17],[.36,.23],[.32,.27]]
        .map(([u,v])=>[px+u*w*s,y+v*h]);
      outline(ctx,hook,'#d39952',1.05,false);
    }
    const knee=b-h*.19;
    pixel(ctx,x,knee,w,b-knee,'#17213a');
    for(const py of [knee,knee+2,b-1]) pixel(ctx,x,py,w,1,stone.gold);
    for(let i=0;i<panes;i++) {
      const px=x+w*(i+.5)/panes;
      diamond(ctx,px,(knee+b)/2+.5,w/panes*.43,h*.062,stone.gold);
      diamond(ctx,px,(knee+b)/2+.5,w/panes*.27,h*.043,'#2c547b');
    }
  }
  pixel(ctx,x-1,b,w+2,1,'#d9c984');
  pixel(ctx,x,b+1,w,1,'#142347');
}

function facade(ctx,project,image,part,low,high,bays,entrance=false) {
  const {left,right,front}=part;
  frontRect(ctx,project,left,right,front,low,high,stone.wood);
  if(low>0) {
    frontRect(ctx,project,left-2,right+2,front+2,low-5,low+1.8,stone.edge);
    frontRect(ctx,project,left-2,right+2,front+2,low-3,low-1.7,stone.gold);
    coping(ctx,project,left-2,right+2,front+1,low+1.8,1.4);
  }
  const width=(right-left)/bays;
  for(let i=0;i<bays;i++) {
    const a=left+i*width, b=a+width, center=entrance && i===Math.floor(bays/2);
    if(center) continue;
    const step=low+5,inset=7,trim=high-low-15;
    frontRect(ctx,project,a+4,b-4,front,step,high-7,'#162442');
    frontRect(ctx,project,a+inset-1,b-inset+1,front,step+1,step+trim+1,'#a99a65');
    frontRect(ctx,project,a+inset,b-inset,front,step,step+trim,'#354b87');
    frontTexture(ctx,project,image,'window',a+inset,b-inset,front,step,step+trim,.28);
    lightBay(ctx,project,a+inset,b-inset,front,step,step+trim);
  }
  for(let i=0;i<=bays;i++)
    pilaster(ctx,project,image,columnAxis(part,bays,i),front+3,high-low,entrance?11:7,low);
  frontRect(ctx,project,left-3,right+3,front+4,high-5,high,stone.beam);
  frontRect(ctx,project,left-3,right+3,front+4,high-1,high,stone.gold);
  for(let i=0;i<=bays;i++) {
    const x=columnAxis(part,bays,i);
    frontRect(ctx,project,x-2.5,x+2.5,front+5,high-11,high-5,'#304671');
    frontRect(ctx,project,x-4,x+4,front+6,high-8,high-5,'#8d9abb');
    frontRect(ctx,project,x-6,x+6,front+7,high-6,high-3,'#516895');
    frontRect(ctx,project,x-5,x+5,front+7,high-4,high-3,'#c2b187');
    const [px,py]=project(x,front+7,high-6);
    polygon(ctx,'#b4b594',[[px,py-2],[px+2,py],[px,py+1],[px-2,py]]);
  }
  // Project the cast shadow from the overhang onto the recessed window heads.
  const [x,y]=project(left,front,high);
  const shade=ctx.createLinearGradient(0,y,0,y+22);
  shade.addColorStop(0,'#070e25ed');
  shade.addColorStop(1,'#070e2500');
  pixel(ctx,x,y,right-left,22,shade);
}

export function paintSwordHall(ctx,image,item) {
  const {main,galleries}=swordHallPlan;
  const project=(x,d,z)=>[item.width/2+x,swordHallHeight+elevation(d,z)-item.y];
  const roof=parts=>drawProjectedRoof(ctx,project,image,parts);
  paintRelic(ctx,item.width/2,swordHallHeight+summit-item.y);
  for(const gallery of galleries) {
    masonry(ctx,project,image,gallery,4);
    facade(ctx,project,image,gallery,0,104,3);
    roof({left:gallery.left-13,right:gallery.right+13,front:gallery.front+13,
      back:gallery.back-12,eave:104,rise:30,hip:25,backInset:6});
  }
  for(const {tower,upper,roof:spire} of spires) {
    masonry(ctx,project,image,tower,1);
    facade(ctx,project,image,tower,0,77,1);
    roof({left:tower.left-6,right:tower.right+6,front:tower.front+12,
      back:tower.back-12,eave:77,rise:25,hip:25,backInset:6});
    facade(ctx,project,image,upper,89,spire.eave,1);
    const crest=roof(spire);
    lotusMount(ctx,...crest,.61);
    const axis=(tower.left+tower.right)/2;
    palaceLamp(ctx,...project(axis,tower.front+9,66),.94);
  }

  masonry(ctx,project,image,main,3,swordStairFlights[0]);
  facade(ctx,project,image,main,0,110,3,true);
  for(const side of [-1,1]) {
    hangingSilk(ctx,...project(side*56,10,94),side);
    palaceLamp(ctx,...project(side*83,11,93));
  }
  roof(canopy);
  swordPortal(ctx,...project(0,0,0),item.name);
  const upper={left:-76,right:76,front:-31,back:-116};
  // The recessed pavilion casts a stepped shadow down the lower pitch.
  const [u,v]=project(0,upper.front,126);
  polygon(ctx,'#030e27ad',[[u-78,v-10],[u+77,v-10],[u+86,v+12],[u-72,v+9]]);
  facade(ctx,project,image,upper,126,crown.eave,5);
  const crest=roof(crown);
  for(const s of [-1,1]) palaceLamp(ctx,...project(s*60,-21,159),.68);
  wash(ctx,...crest,72,45,'#47aeff7a');
  lotusMount(ctx,...crest,1.32);
  ctx.save();
  ctx.translate(item.width/2-item.x,swordHallHeight-item.y);
  drawPorchRails(ctx);
  ctx.restore();
}
