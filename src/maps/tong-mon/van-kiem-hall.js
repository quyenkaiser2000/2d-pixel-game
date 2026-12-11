import {detailLine,pixel,polygon} from '../../engine/pixels.js';
import {outline,path} from './inlay-art.js';
import {drawProjectedRoof,drawSwordCrest} from './van-kiem-roof.js';
import {frontRect,paintTextureSample} from './architecture-materials.js';
import {swordHallPlan,swordHallView,swordStairFlights} from './island-layout.js';

export const swordHallHeight=247;

const stone={
  top:'#a7b3a2',front:'#708478',bevel:'#c9d1ba',edge:'#3c514d',joint:'#52665c',
  wood:'#314849',beam:'#675f4b',gold:'#c5ab78'
};
const sources={
  entrance:[.423,.570,.151,.212],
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
  frontRect(ctx,project,a,b,front+depth,z-3,z,'#95a693');
  const top=project(a,front+depth,z),end=project(b,front+depth,z);
  detailLine(ctx,...top,...end,'#d3d8bd');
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
    frontRect(ctx,project,a,b,front,base+10,base+15,'#5b7368');
    coping(ctx,project,a,b,front,base+8,3);
    coping(ctx,project,a,b,front,-6,2);
    coping(ctx,project,a,b,front,0,4);

    // Stone reliefs fill the bays between the same axes used for the column bases above.
    for(let i=0;i<bays;i++) {
      const first=Math.max(a,columnAxis(part,bays,i)+5), last=Math.min(b,columnAxis(part,bays,i+1)-5);
      if(last-first<12) continue;
      const [lx,ty]=project(first,front,-11),[rx,by]=project(last,front,base+16);
      const frame=[[lx+2,ty],[rx-2,ty],[rx,ty+2],[rx,by-2],[rx-2,by],[lx+2,by],[lx,by-2],[lx,ty+2]];
      polygon(ctx,'#506a61',frame);
      polygon(ctx,'#81998a',frame.map(([x,y])=>[x+(x<(lx+rx)/2?1:-1),y+(y<(ty+by)/2?1:-1)]));
      frontTexture(ctx,project,image,'carving',first+2,last-2,front,base+18,-13,.87);
      outline(ctx,frame.slice(0,3),'#b3c0a7',.8,false);
      outline(ctx,frame.slice(3,7),'#344f48',.85,false);
    }
    for(let i=0;i<=bays;i++) {
      const x=columnAxis(part,bays,i);
      if(x<a || x>b) continue;
      frontRect(ctx,project,x-5,x+5,front+3,base+5,-4,'#4c665c');
      frontRect(ctx,project,x-4,x+3,front+3,base+6,-7,'#9daf99');
      frontRect(ctx,project,x-3,x-2,front+3,base+7,-8,'#c7d1b7');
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
  bevel.addColorStop(0,'#779181');
  bevel.addColorStop(.24,'#ccd6c0');
  bevel.addColorStop(.57,'#a6b9a4');
  bevel.addColorStop(1,'#4c6b64');
  outline(ctx,shaft,'#344d48',1.45);
  polygon(ctx,bevel,shaft);
  frontTexture(ctx,project,image,'pillar',x-cap+.85,x+cap-.85,d,low+2,high-2,.56);
  detailLine(ctx,sx+.65,top+1,shaft[0][0]+.65,bottom-1,'#d0dac3af',.65);

  frontRect(ctx,project,x-half-2.2,x+half+2.2,d+2,base,base+foot*.53,'#4b675f');
  coping(ctx,project,x-half-2.2,x+half+2.2,d+1,base+foot*.54,2.2);
  frontRect(ctx,project,x-half-1,x+half+1,d+1,base+foot*.54,low,'#8ea591');
  coping(ctx,project,x-half-1,x+half+1,d,low,1.4);

  frontRect(ctx,project,x-cap-1,x+cap+1,d+.8,high,high+head*.35,'#647e71');
  coping(ctx,project,x-cap-2,x+cap+2,d+1,high+head*.55,1.8);
  frontRect(ctx,project,x-cap-2.5,x+cap+2.5,d+2,high+head*.56,base+height,'#a7b7a1');
  frontRect(ctx,project,x-cap-2.5,x+cap+2.5,d+2,high+head*.59,high+head*.72,'#58746b');
}

function facade(ctx,project,image,part,low,high,bays,entrance=false) {
  const {left,right,front}=part;
  frontRect(ctx,project,left,right,front,low,high,stone.wood);
  if(low>0) {
    frontRect(ctx,project,left-2,right+2,front+2,low-4,low+1.8,'#4a625a');
    coping(ctx,project,left-2,right+2,front+1,low+1.8,1.4);
  }
  const width=(right-left)/bays;
  for(let i=0;i<bays;i++) {
    const a=left+i*width, b=a+width, center=entrance && i===Math.floor(bays/2);
    const step=center?low:low+5;
    const inset=center?Math.max(5,(width-56)/2):7;
    const trim=center?54:high-low-15;
    frontRect(ctx,project,a+4,b-4,front,step,high-7,'#263e42');
    frontRect(ctx,project,a+inset-1,b-inset+1,front,step+1,step+trim+1,'#a99a65');
    frontRect(ctx,project,a+inset,b-inset,front,step,step+trim,'#42696b');
    frontTexture(ctx,project,image,center?'entrance':'window',a+inset,b-inset,front,step,step+trim);
    pilaster(ctx,project,image,columnAxis(part,bays,i),front+3,high-low,entrance?9:7,low);
  }
  pilaster(ctx,project,image,columnAxis(part,bays,bays),front+3,high-low,entrance?9:7,low);
  frontRect(ctx,project,left-3,right+3,front+4,high-5,high,stone.beam);
  frontRect(ctx,project,left-3,right+3,front+4,high-1,high,stone.gold);
  for(let i=0;i<=bays;i++) {
    const x=columnAxis(part,bays,i);
    frontRect(ctx,project,x-2.5,x+2.5,front+5,high-11,high-5,'#3c5651');
    frontRect(ctx,project,x-4,x+4,front+6,high-8,high-5,'#879a82');
    frontRect(ctx,project,x-6,x+6,front+7,high-6,high-3,'#617d70');
    frontRect(ctx,project,x-5,x+5,front+7,high-4,high-3,'#c2b187');
    const [px,py]=project(x,front+7,high-6);
    polygon(ctx,'#b4b594',[[px,py-2],[px+2,py],[px,py+1],[px-2,py]]);
  }
}

export function paintSwordHall(ctx,image,item,paintSign) {
  const {main,galleries,towers}=swordHallPlan;
  const {doorY,depthScale,heightScale}=swordHallView;
  const project=(x,d,z)=>[item.width/2+x,swordHallHeight+doorY-item.y+d*depthScale-z*heightScale];
  for(const gallery of galleries) {
    masonry(ctx,project,image,gallery,4);
    facade(ctx,project,image,gallery,0,39,4);
    drawProjectedRoof(ctx,project,image,{left:gallery.left-11,right:gallery.right+11,front:gallery.front+12,
      back:gallery.back-12,eave:39,rise:16,hip:19});
  }
  for(const tower of towers) {
    masonry(ctx,project,image,tower,1);
    facade(ctx,project,image,tower,0,50,1);
    drawProjectedRoof(ctx,project,image,{left:tower.left-7,right:tower.right+7,front:tower.front+12,
      back:tower.back-12,eave:49,rise:23,hip:25});
    const upper={left:tower.left+8,right:tower.right-8,front:tower.front-12,back:tower.back+12};
    facade(ctx,project,image,upper,62,84,1);
    const crest=drawProjectedRoof(ctx,project,image,{left:upper.left-6,right:upper.right+6,front:upper.front+7,
      back:upper.back-9,eave:83,rise:19,hip:20});
    drawSwordCrest(ctx,image,...crest,6);
  }
  masonry(ctx,project,image,main,3,swordStairFlights[0]);
  facade(ctx,project,image,main,0,67,3,true);
  drawProjectedRoof(ctx,project,image,{left:main.left-18,right:main.right+18,front:main.front+16,
    back:main.back-14,eave:67,rise:35,hip:54});
  const upper={left:-76,right:76,front:-40,back:-116};
  facade(ctx,project,image,upper,86,113,3);
  const crest=drawProjectedRoof(ctx,project,image,{left:-93,right:93,front:-24,back:-150,eave:112,rise:36,hip:42});
  drawSwordCrest(ctx,image,...crest,13);
  const [x,y]=project(0,2,55);
  paintSign(x,y);
}
