import {detailLine,pixel,polygon} from '../../engine/pixels.js';
import {beveled,diamond,outline,path,wash} from './inlay-art.js';
import {jewel} from './seal-stone-art.js';
import {drawProjectedRoof,drawSwordCrest} from './van-kiem-roof.js';
import {drawPorchRails} from './van-kiem-architecture.js';
import {frontRect,paintTextureSample} from './architecture-materials.js';
import {swordHallPlan,swordHallView,swordStairFlights} from './island-layout.js';

// Extra clearance above the crest. The hall still sits on the same threshold.
export const swordHallHeight=314;
const crown={left:-94,right:94,front:-20,back:-140,eave:162,rise:49,hip:42,backInset:18};
const spires=swordHallPlan.towers.map(tower=>{
  const upper={left:tower.left+8,right:tower.right-8,front:tower.front-12,back:tower.back+12};
  const roof={left:upper.left-10,right:upper.right+10,front:upper.front+7,back:upper.back-9,
    eave:121,rise:31,hip:20,backInset:5};
  return {tower,upper,roof};
});

// Reuse the roof projection so the floating lights stay fastened to the three finials.
const crestLights=[crown,...spires.map(({roof})=>roof)].map(({left,right,front,back,eave,rise},index)=>{
  const {doorY,depthScale,heightScale}=swordHallView;
  const size=index===0?16:8;
  return {offset:(left+right)/2,size,y:doorY+(front+back)*.5*depthScale-(eave+rise)*heightScale-size*.36};
});

export function drawSwordHallLight(ctx,axis,time,reduced) {
  ctx.save();
  ctx.globalCompositeOperation='screen';
  for(const {offset,size,y} of crestLights) {
    const x=axis+offset,phase=time*1.43+offset*.015;
    const pulse=reduced?.5:.5+.5*Math.sin(phase);
    wash(ctx,x,y,size*(2.1+pulse),size*2.6,'#57fbe485');
    wash(ctx,x,y,size*.47,size*1.7,'#a8ffe7b5');
    if(reduced) continue;
    for(let i=0;i<6;i++) {
      const age=(time*.24+i/6+size*.06)%1;
      const u=x+size*Math.sin(phase*.8+i*2.4+age*2.6)*(1.4-age*.93);
      const v=y+size*(.5-3.6*age);
      const r=Math.sin(age*Math.PI)*size*.088;
      diamond(ctx,u,v,r,r*2.8,i%3?'#d5fff6':'#ffdf90');
    }
  }
  const {doorY,heightScale,depthScale}=swordHallView;
  for(const s of [-1,1]) {
    const pulse=reduced?0:Math.sin(time*1.86+s);
    wash(ctx,axis+s*49,doorY+7*depthScale-71*heightScale+11,16+pulse*3,20,'#72ffe084');
    wash(ctx,axis+s*68,doorY-32,32,26,'#ffd27f38');
  }
  ctx.restore();
}

const stone={
  top:'#8aaea1',front:'#47646a',bevel:'#ccd5bc',edge:'#193443',
  wood:'#1d3d49',beam:'#624834',gold:'#d6ae69'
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
  frontRect(ctx,project,a,b,front+depth,z-3,z,'#557672');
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
    frontRect(ctx,project,a,b,front,base+10,base+15,'#294751');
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
      polygon(ctx,'#193945',frame);
      frontTexture(ctx,project,image,'carving',first+2,last-2,front,base+18,-13,.60);
      outline(ctx,frame,'#122938',2);
      outline(ctx,frame,stone.gold,.82);
      outline(ctx,frame.slice(0,3),'#213945',1.25,false);
      if(last-first>30) {
        jewel(ctx,(lx+rx)/2,(ty+by)/2,3.4,5.1,'#73e6cc');
        for(const end of [lx,rx]) diamond(ctx,end,(ty+by)/2,1.4,2.2,'#f8d591');
      }
    }
    for(let i=0;i<=bays;i++) {
      const x=columnAxis(part,bays,i);
      if(x<a || x>b) continue;
      frontRect(ctx,project,x-5,x+5,front+3,base+5,-4,'#1b3644');
      frontRect(ctx,project,x-4,x+3,front+3,base+6,-7,'#829a91');
      frontRect(ctx,project,x-3,x-2,front+3,base+7,-8,'#c7d5bf');
      frontRect(ctx,project,x-1,x+1,front+3,base+17,-16,'#345359');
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
  bevel.addColorStop(0,'#779181');
  bevel.addColorStop(.24,'#ccd6c0');
  bevel.addColorStop(.57,'#a6b9a4');
  bevel.addColorStop(1,'#4c6b64');
  polygon(ctx,'#07162b99',shaft.map(([x,y])=>[x+3,y-1]));
  outline(ctx,shaft,stone.edge,1.9);
  polygon(ctx,bevel,shaft);
  frontTexture(ctx,project,image,'pillar',x-cap+.85,x+cap-.85,d,low+2,high-2,.38);
  detailLine(ctx,sx+.65,top+1,shaft[0][0]+.65,bottom-1,'#d0dac3af',.65);
  for(const z of [low+2,high-4]) {
    frontRect(ctx,project,x-half-.5,x+half+.5,d,z-1,z+2,stone.edge);
    frontRect(ctx,project,x-half,x+half,d,z,z+1.4,stone.gold);
  }

  frontRect(ctx,project,x-half-2.2,x+half+2.2,d+2,base,base+foot*.53,'#4b675f');
  coping(ctx,project,x-half-2.2,x+half+2.2,d+1,base+foot*.54,2.2);
  frontRect(ctx,project,x-half-1,x+half+1,d+1,base+foot*.54,low,'#8ea591');
  coping(ctx,project,x-half-1,x+half+1,d,low,1.4);

  frontRect(ctx,project,x-cap-1,x+cap+1,d+.8,high,high+head*.35,'#647e71');
  coping(ctx,project,x-cap-2,x+cap+2,d+1,high+head*.55,1.8);
  frontRect(ctx,project,x-cap-2.5,x+cap+2.5,d+2,high+head*.56,base+height,'#a7b7a1');
  frontRect(ctx,project,x-cap-2.5,x+cap+2.5,d+2,high+head*.59,high+head*.72,'#58746b');
}

// Keep individual panes recessed under the lintel. Light falls on the sill
// and the inside of the frame, away from the outer stone piers.
function lightBay(ctx,project,left,right,front,low,high,door) {
  const [x,y]=project(left,front,high),[r,b]=project(right,front,low);
  const w=r-x,h=b-y;
  const shade=ctx.createLinearGradient(0,y,0,b);
  shade.addColorStop(0,'#07192ce3');
  shade.addColorStop(.38,'#0e2b4260');
  shade.addColorStop(.68,'#29888612');
  shade.addColorStop(1,'#38635965');
  pixel(ctx,x,y,w,h,shade);
  wash(ctx,x+w/2,b-h*.33,w*.73,h*.67,door?'#8fffe14a':'#96ffe865');
  if(!door) {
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
  }
  pixel(ctx,x-1,b,w+2,1,'#d9c984');
  pixel(ctx,x,b+1,w,1,'#19394b');
}

function pendant(ctx,x,y) {
  pixel(ctx,x,y,1,11,stone.gold);
  wash(ctx,x,y+11,13,17,'#5cffe086');
  polygon(ctx,stone.edge,beveled(x,y+11,4,7,2));
  outline(ctx,beveled(x,y+11,3.5,6.5,2),stone.gold,1);
  diamond(ctx,x,y+11,2.8,5,'#83fee1');
  diamond(ctx,x-.6,y+11,1.3,3.6,'#fffacb');
  for(const d of [-1,1]) pixel(ctx,x+d,y+18,1,4,'#d1a768');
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
    const step=center?low:low+5;
    const inset=center?Math.max(5,(width-56)/2):7;
    const trim=center?56:high-low-15;
    frontRect(ctx,project,a+4,b-4,front,step,high-7,'#263e42');
    frontRect(ctx,project,a+inset-1,b-inset+1,front,step+1,step+trim+1,'#a99a65');
    frontRect(ctx,project,a+inset,b-inset,front,step,step+trim,'#42696b');
    frontTexture(ctx,project,image,center?'entrance':'window',a+inset,b-inset,front,step,step+trim);
    lightBay(ctx,project,a+inset,b-inset,front,step,step+trim,center);
  }
  for(let i=0;i<=bays;i++)
    pilaster(ctx,project,image,columnAxis(part,bays,i),front+3,high-low,entrance?9:7,low);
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
  if(entrance) for(const side of [-1,1]) pendant(ctx,...project(side*49,front+7,high-12));
}

export function paintSwordHall(ctx,image,item,paintSign) {
  const {main,galleries}=swordHallPlan;
  const {doorY,depthScale,heightScale}=swordHallView;
  const project=(x,d,z)=>[item.width/2+x,swordHallHeight+doorY-item.y+d*depthScale-z*heightScale];
  for(const gallery of galleries) {
    masonry(ctx,project,image,gallery,4);
    facade(ctx,project,image,gallery,0,47,4);
    drawProjectedRoof(ctx,project,image,{left:gallery.left-11,right:gallery.right+11,front:gallery.front+12,
      back:gallery.back-12,eave:47,rise:22,hip:19,backInset:6});
  }
  for(const {tower,upper,roof} of spires) {
    masonry(ctx,project,image,tower,1);
    facade(ctx,project,image,tower,0,60,1);
    drawProjectedRoof(ctx,project,image,{left:tower.left-7,right:tower.right+7,front:tower.front+12,
      back:tower.back-12,eave:60,rise:29,hip:25,backInset:6});
    facade(ctx,project,image,upper,75,121,1);
    const crest=drawProjectedRoof(ctx,project,image,roof);
    drawSwordCrest(ctx,image,...crest,8);
  }
  masonry(ctx,project,image,main,3,swordStairFlights[0]);
  facade(ctx,project,image,main,0,83,3,true);
  drawProjectedRoof(ctx,project,image,{left:main.left-18,right:main.right+18,front:main.front+16,
    back:main.back-14,eave:83,rise:38,hip:54,backInset:18});
  const upper={left:-76,right:76,front:-31,back:-116};
  facade(ctx,project,image,upper,106,162,5);
  const crest=drawProjectedRoof(ctx,project,image,crown);
  drawSwordCrest(ctx,image,...crest,16);
  const [x,y]=project(0,2,70);
  paintSign(x,y);
  ctx.save();
  ctx.translate(item.width/2-item.x,swordHallHeight-item.y);
  drawPorchRails(ctx);
  ctx.restore();
}
