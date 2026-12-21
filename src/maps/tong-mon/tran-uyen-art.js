import {ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {sealContact,sealGateFootprint,sealNorthStair,sealPlaza,sealTerraceStair} from './island-layout.js';
import {arc,beveled,diamond,outline,path,TAU,wash} from './inlay-art.js';
import {drawMasonryFlight,drawStairFootShadow,sealStone} from './masonry-art.js';
import {stairPitch,stairRiserHeight} from './layout.js';

const {x:cx,y:cy,rx,ry,chamfer,terrace}=sealPlaza;
const flank=rx-chamfer,corner=ry-chamfer,porch=terrace.w/2;
const junction=corner+rx-porch;
const entry=sealNorthStair.width/2,flight=sealTerraceStair.width/2;
const face=terrace.face-cy,foot=terrace.bottom-cy;
// Keep each reactive light on the stone that carries it, including the high
// end of each staircase. These are world coordinates in the terrain stamp.
const finialPiers=[-1,1].flatMap(side=>[
  [cx+side*flank,cy-ry,21,7],
  [cx+side*rx,cy-corner,22,8],
  [cx+side*rx,cy+corner+13,26,8],
  [cx+side*porch,terrace.y+4,21,7],
  [cx+side*(entry+3),sealNorthStair.bottom,16,6],
  [cx+side*(flight+3),sealTerraceStair.top+2,16,6]
]);
export const sealFinials=finialPiers.map(([x,y,h])=>[x,y-h-4]);
const ink='#211e35',bronze='#a77c5c',gilt='#dbb078',edge='#a59eb6';
const flags=['#67617b','#655f75','#605e75','#716883','#6b667c','#716d85'];
const stones=['#453f5b','#514967','#554d67','#494460','#524d69'];
const stone={...sealStone,tread:['#958fa5','#a49aaa','#938ea9'],riser:['#58516f','#4a465f'],
  nose:'#ccc1cc',joint:'#726d88',shadow:'#28243b'};
const line=(g,points,color,width=1)=>outline(g,points,color,width,false);
const move=(p,x,y)=>p.map(([a,b])=>[a+x,b+y]);
const between=([x,y],[u,v],t)=>[x+(u-x)*t,y+(v-y)*t];
const choose=(random,list)=>list[Math.floor(random()*list.length)];

function giltLine(g,points) {
  line(g,points,ink,2.6);
  line(g,points,bronze,1.2);
  line(g,points.slice(0,2),gilt,.8);
}

export function gem(g,x,y,w,h) {
  diamond(g,x,y,w+1.5,h+1.5,ink);
  diamond(g,x,y,w+.6,h+.6,gilt);
  diamond(g,x,y,w,h,'#363459');
  diamond(g,x,y,w*.65,h*.72,'#7a85bf');
  pixel(g,x-1,y-1,1,1,'#d3edfc');
}

// Parallel offsets preserve the 45° chamfers of the walkable octagon.
function ring(inset) {
  return beveled(0,0,rx-inset,ry-inset,chamfer-(2-Math.SQRT2)*inset);
}

export function tile(g,p,shade) {
  polygon(g,shade,p);
  outline(g,p,'#342f4699',.95);
  line(g,move(p.slice(0,2),0,1),'#d3c3da55',.9);
}

function court(g,random) {
  polygon(g,ink,ring(0));
  for(let row=0;row<4;row++) {
    const outer=ring(15*row),inner=ring(15*row+15);
    for(let i=0;i<8;i++) {
      const j=(i+1)%8;
      const a=t=>between(outer[i],outer[j],t),b=t=>between(inner[i],inner[j],t);
      const count=Math.max(2,Math.round(Math.hypot(outer[i][0]-outer[j][0],outer[i][1]-outer[j][1])/31));
      for(let k=0;k<count;k++) {
        const lo=k/count,hi=(k+1)/count;
        const p=[a(lo),a(hi),b(hi),b(lo)];
        tile(g,p,choose(random,row===0?stones:flags));
        if(random()<.26) {
          const [x,y]=between(p[0],p[1],.44);
          line(g,[[x,y],[x+2,y+3],[x+1,y+5],[x+4,y+9]],'#312944a6',.9);
        }
      }
    }
  }
  polygon(g,'#58536b',ring(60));
  // Slender inlaid border, with the same stone and metal as the three stele sockets.
  outline(g,ring(16),ink,3);
  outline(g,ring(16),bronze,1.15);
  outline(g,ring(19),'#c1a38199',.9);
  for(const [x,y] of ring(16)) gem(g,x,y,5,3.4);
  for(const [bx,by] of sealPlaza.braziers) {
    const x=bx-cx,y=by-cy;
    ellipse(g,'#272337',x,y,21,10);
    ellipse(g,'#55495c',x,y,19,9);
    arc(g,x,y,19,9,0,TAU,'#c49568',1);
    for(const side of [-1,1]) diamond(g,x+side*19,y,3,2,gilt);
    wash(g,x,y,40,21,'#e884472d');
  }
}

function apron(g,random) {
  const top=terrace.y-cy;
  g.save();
  path(g,[[-porch,top],[porch,top],[porch,face],[-porch,face]]);
  g.clip();
  for(let row=0,y=top;y<face;row++,y+=15) {
    for(let x=-porch-(row%2)*18;x<porch;x+=36) {
      tile(g,[[x,y],[x+36,y],[x+36,y+15],[x,y+15]],choose(random,flags));
    }
  }
  for(const side of [-1,1]) {
    g.save();
    g.scale(side,1);
    polygon(g,'#17193128',[[42,top],[porch,top],[porch,face],[42,face]]);
    outline(g,beveled(94,191,36,52,8),'#38314b',4);
    outline(g,beveled(94,191,36,52,8),'#9d7f68',1);
    for(const y of [146,236]) {
      const sign=y===146?1:-1;
      giltLine(g,[[64,y+sign*12],[64,y+sign*4],[68,y],[81,y]]);
      gem(g,69,y+6*sign,3,2);
    }
    pixel(g,39,top,5,face-top,'#403852');
    pixel(g,41,top,1,face-top,'#ae8c6f');
    g.restore();
  }
  g.restore();
}

function weather(g,random) {
  g.save();
  const outlinePoints=ring(0);
  outlinePoints.splice(4,2,[porch,junction],[porch,face],[-porch,face],[-porch,junction]);
  path(g,outlinePoints);
  g.clip();
  for(let k=0;k<1900;k++) {
    const x=random()*rx*2-rx,y=random()*(ry+face)-ry;
    pixel(g,x,y,1+random()*3,1,k%4?'#25203933':'#d7ced839');
  }
  for(const side of [-1,1]) {
    wash(g,side*183,2,42,111,'#26233f8f');
    wash(g,side*porch,201,24,90,'#26233faf');
  }
  g.restore();
}

// Wall tops have thickness in the ground plane. Vertical faces drop straight
// down from the front edge; sloping returns keep their masonry courses level.
export function wall(g,a,b,height,random) {
  const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
  const blocks=Math.max(1,Math.round(length/28));
  const x=-dy/length*4,y=dx/length*3;
  const pos=(t,z,depth=1)=>[a[0]+dx*t+depth*x,a[1]+dy*t+depth*y-z];
  const cap=(l,r,z)=>[pos(l,z,-1),pos(r,z,-1),pos(r,z),pos(l,z)];
  const section=(l,r,z,h)=>[pos(l,z),pos(r,z),pos(r,h),pos(l,h)];
  polygon(g,'#201b345c',move(cap(0,1,0),4,4));
  if(dx>0) {
    polygon(g,ink,section(0,1,height,0));
    const rows=height>=19?3:2;
    for(let row=0;row<rows;row++) {
      const h=(height-4)/rows,z=height-2-h*row;
      for(let i=0;i<=blocks;i++) {
        const t=(i-row%2*.5)/blocks,l=Math.max(0,t),r=Math.min(1,t+1/blocks);
        if(r<=l) continue;
        const shape=section(l,r,z,z-h);
        polygon(g,choose(random,stones),shape);
        outline(g,shape,'#29223c',.85);
        line(g,move(shape.slice(0,2),0,1),'#aaa0b076',.65);
      }
    }
    polygon(g,'#201d36ba',section(0,1,height,height-3));
    polygon(g,'#635d79',section(0,1,3,1));
    line(g,[pos(0,height-1),pos(1,height-1)],bronze,1.1);
    if(!dy) {
      // A shadowed relief frieze above a second, projecting plinth on the
      // exposed southern facade. Its toe lines up with the terrace boundary.
      const deep=height>=20;
      if(deep) {
        polygon(g,'#29253d',section(0,1,10,1));
        polygon(g,'#554e6c',section(0,1,7,2));
        for(let i=1;i<3;i++) {
          const t=i/3;
          line(g,[pos(t,7),pos(t,2)],ink,1.3);
          line(g,[pos(t+.02,7),pos(t+.02,2)],'#837896',.7);
        }
        polygon(g,'#76728b',section(0,1,10,8));
        line(g,[pos(0,10),pos(1,10)],edge,.9);
        line(g,[pos(0,2),pos(1,2)],'#7e7185',1);
      }
      const mid=a[0]+dx/2,v=a[1]+y-height/2-(deep?5:0);
      g.save();
      g.translate(mid,v);
      const w=Math.min(29,dx/2-8);
      polygon(g,ink,beveled(0,0,w,3.8,2));
      for(const side of [-1,1]) {
        g.save();
        g.scale(side,1);
        line(g,[[4,0],[8,-2],[13,-2],[15,0],[13,2],[10,2],[10,0],[12,0]],'#aa896d',1);
        line(g,[[16,0],[w-2,0]],bronze,1);
        g.restore();
      }
      gem(g,0,0,3,2.2);
      g.restore();
    }
  }
  const top=cap(0,1,height);
  polygon(g,'#817d96',top);
  outline(g,top,ink,1.25);
  line(g,[pos(0,height,.83),pos(1,height,.83)],'#c2b6c4',1);
  line(g,[pos(0,height,-.46),pos(1,height,-.46)],'#4e4765',1);
  for(let i=1;i<blocks;i++) {
    line(g,[pos(i/blocks,height,-1),pos(i/blocks,height)],'#433d55',1.2);
    line(g,[pos(i/blocks+.009,height,-1),pos(i/blocks+.009,height)],edge,.75);
    if(random()<.35) {
      const [u,v]=pos(i/blocks,height,.6);
      line(g,[[u-2,v],[u+1,v+2],[u,v+4],[u+1,v+6]],'#312b42',.85);
      for(let n=0;n<12;n++) {
        const px=u+random()*5-3,py=v+random()*3-1;
        pixel(g,px,py,1+random()*2,1,n<6?'#343843':n<10?'#526462':'#7c8876');
      }
    }
  }
}

// A cut stone pier with stepped feet, recessed shaft and a bronze jewel setting.
export function pier(g,x,y,h,span,spire=false) {
  g.save();
  g.translate(x,y);
  ellipse(g,'#17132973',2,2,span+3,4);
  const course=(w,from,to,body,cap)=>{
    const rim=beveled(0,-to,w,w*.49,Math.max(2,w*.32));
    const lower=move(rim,0,to-from);
    for(let i=3;i<=5;i++) {
      polygon(g,[ink,body,'#857f98'][i-3],[rim[i],rim[i+1],lower[i+1],lower[i]]);
    }
    line(g,lower.slice(3,7),ink,1);
    polygon(g,cap,rim);
    outline(g,rim,ink,.95);
    line(g,rim.slice(3,7),'#bdb4c4',.9);
  };
  course(span,0,3,'#4b455d','#827995');
  course(span-1,3,5,'#594e67','#786e87');
  course(span-2,5,h-4,'#47415c','#706d81');
  if(h>=16) {
    const mid=-(h-4)/2+1;
    line(g,[[0,mid-5],[0,mid+5]],ink,4);
    gem(g,0,mid,2.4,3);
  }
  course(span-1,h-4,h-2,bronze,'#a78471');
  course(span,h-2,h,'#575369','#938da2');
  if(spire) {
    ellipse(g,ink,0,-h,span*.78,span*.34);
    polygon(g,'#463955',[[0,-h-11],[5,-h-4],[3,-h],[0,-h+2],[-3,-h],[-5,-h-4]]);
    line(g,[[-4,-h-3],[0,-h-11],[4,-h-3]],gilt,1.15);
    gem(g,0,-h-4,2.5,4);
    wash(g,0,-h-4,10,11,'#6895f270');
  } else {
    diamond(g,0,-h,span*.72,span*.33,'#49435b');
    diamond(g,0,-h,span*.43,span*.20,'#d2ae83');
  }
  g.restore();
}

function battlements(g,random,compact=false) {
  for(const side of [-1,1]) {
    const flankX=side*flank,far=side*(entry+6);
    const rail=(a,b,h)=>a[0]<=b[0]?wall(g,a,b,h,random):wall(g,b,a,h,random);
    rail([far,-ry],[flankX,-ry],14);
    rail([flankX,-ry],[side*rx,-corner],14);
    wall(g,[side*rx,-corner],[side*rx,corner+18],14,random);
    pier(g,side*rx,0,17,6);
    // The lower diagonal shows the full exposed footing of the raised court.
    rail([side*rx,corner+15],[side*porch,junction+15],22);
    pier(g,side*(rx+porch)/2,corner+(rx-porch)/2+15,26,6);
    rail([side*porch,junction+15],[flankX,ry],12);
    rail([flankX,ry],[side*entry,ry],12);
    if(compact){
      rail([flankX,ry+17],[side*entry,ry+17],18);
      pier(g,flankX,ry+17,24,7,true);
      continue;
    }
    wall(g,[side*porch,terrace.y-cy+5],[side*porch,face+6],11,random);
    pier(g,flankX,ry,15,6);
    pier(g,side*(entry+5),ry,14,6);
    pier(g,side*porch,(terrace.y-cy+face)/2,16,6);
    // Place the wall's toe exactly on the blocked edge of the platform.
    const wallY=foot-3;
    const middle=side*(porch+flight)/2;
    for(const x of [side*porch,side*flight]) rail([x,wallY],[middle,wallY],foot-face);
    for(const x of [side*porch,middle]) pier(g,x,wallY,foot-face+4,7);
  }
}

export function stair(g,flight) {
  const {x,top,bottom,width,reverse}=flight;
  const half=width/2,pitch=stairPitch(flight),count=Math.round((bottom-top)/pitch);
  const random=randomFrom(top*37);
  if(!reverse) drawStairFootShadow(g,flight,9,stone);
  drawMasonryFlight(g,flight,stone,random);
  // Keep every projecting nose on the same pixel row as the actor's foot lift.
  for(let row=0;row<count;row++) {
    const y=top+Math.round(row*pitch),end=top+Math.round((row+1)*pitch);
    const rise=stairRiserHeight(end-y);
    const riserY=reverse?y:end-rise,lip=reverse?y+rise:end-rise-1;
    const treadY=reverse?y+rise:y,run=end-y-rise;
    const level=(reverse?row:count-row-1)/(count-1);
    pixel(g,x-half,treadY,width,run,`rgba(34,29,54,${.24*(1-level)})`);
    pixel(g,x-half,reverse?y:end-1,width,1,'#252239');
    pixel(g,x-half,lip,width,1,level>.55?'#d3c9d6':'#bcb2c6');
    for(let seam=x-half+13+row%2*11;seam<x+half-7;seam+=26) {
      pixel(g,seam,treadY,1,run,'#6e647d');
      pixel(g,seam,riserY,1,rise,'#2b2744');
      pixel(g,seam+1,riserY+1,1,1,'#797188');
    }
    for(const side of [-1,1]) {
      const u=x+side*(half-11);
      pixel(g,u-2,lip,5,1,'#eaca98');
      pixel(g,u-2,riserY+1,5,1,'#86614d');
      const chip=x+side*(5+Math.floor(random()*(half-20)));
      pixel(g,chip,lip,2,1,'#776f88');
      pixel(g,chip-1,treadY+1,2,1,'#5a526e8a');
    }
  }
  for(const side of [-1,1]) {
    const u=x+side*(half+3);
    g.save();
    g.translate(u,0);
    g.scale(side,1);
    // The shade of each sloping cap reaches furthest across the high landing.
    const start=top-(reverse?4:10),end=bottom-(reverse?10:4);
    const shade=g.createLinearGradient(-4,0,-19,0);
    shade.addColorStop(0,side<0?'#18132ec9':'#18132e9f');
    shade.addColorStop(1,'#26213c00');
    polygon(g,shade,[[-5,top],[-5,bottom],[reverse?-19:-10,bottom],[reverse?-10:-19,top]]);
    const cheek=[[-4,start],[4,start-1],[4,end-1],[-4,end]];
    polygon(g,'#241d38',[[-6,top],[-3,start],[5,start],[5,bottom],[0,bottom],[-6,end]]);
    polygon(g,side<0?'#55506a':'#69607b',[[-3,start],[-3,end],[-6,bottom],[-6,top]]);
    polygon(g,side<0?'#918ca3':'#807995',cheek);
    outline(g,cheek,ink,1);
    line(g,[[-3,start],[-3,end]],'#c2b8ce',1.1);
    giltLine(g,[[1,start],[1,end]]);
    for(let i=1;i<=2;i++) {
      const v=start+(end-start)*i/3;
      line(g,[[-4,v],[4,v-1]],'#413b59',1);
      line(g,[[-4,v+1],[4,v]],edge,.8);
    }
    gem(g,0,(start+end)/2,2,3);
    g.restore();
    pier(g,u,reverse?top+2:bottom,11,6);
  }
}

export function gateThreshold(ctx) {
  ctx.save();
  ctx.translate(sealContact.x,sealContact.y);
  // The canopy casts a shallow shadow across the rear of the landing.
  polygon(ctx,'#17152f44',[[-99,-14],[-75,-23],[87,-23],[113,-12],[99,0],[85,4],
    [81,11],[46,11],[41,5],[-38,5],[-48,9],[-76,9],[-82,1]]);
  const half=sealGateFootprint.offset-sealGateFootprint.halfWidth;
  for(const side of [-1,1]) {
    const x=(half-5)*side;
    outline(ctx,[[x,-15],[x,21],[x-6*side,26],[x-16*side,26]],'#26233e',3,false);
    outline(ctx,[[x,-15],[x,21],[x-6*side,26],[x-16*side,26]],'#a38a75',1,false);
    diamond(ctx,x,0,4,3,'#302944');
    diamond(ctx,x,0,2,1.5,'#e0b67d');
  }
  const rim=beveled(0,0,22,10,7);
  polygon(ctx,'#35304cbf',rim);
  outline(ctx,rim,'#b29172',1);
  outline(ctx,beveled(0,0,19,8,6),'#736381',1);
  diamond(ctx,0,0,12,6,'#b89a7d');
  diamond(ctx,0,0,9,5,'#332941');
  diamond(ctx,0,0,5,3,'#a794cc');
  ctx.restore();
}

// Draw once into the terrain stamp, using the same geometry as collision.
export function drawTranUyen(ctx,{threshold=true}={}) {
  const random=randomFrom(11703);
  ctx.save();
  ctx.lineJoin='round';
  ctx.translate(cx,cy);
  polygon(ctx,'#1d182f7e',move(ring(-4),4,16));
  pixel(ctx,-porch+1,terrace.y-cy+3,porch*2+4,terrace.bottom-terrace.y+4,'#1a163075');
  court(ctx,random);
  apron(ctx,random);
  weather(ctx,random);
  battlements(ctx,random);
  ctx.translate(-cx,-cy);
  stair(ctx,sealNorthStair);
  stair(ctx,sealTerraceStair);
  for(const [x,y,h,span] of finialPiers) pier(ctx,x,y,h,span,true);
  if(threshold)gateThreshold(ctx);
  ctx.restore();
}

// A freestanding seal has an exit stair instead of the long gate terrace.
export function drawSealDais(ctx) {
  const random=randomFrom(11703);
  ctx.save();
  ctx.lineJoin='round';
  ctx.translate(cx,cy);
  polygon(ctx,'#140e237a',move(ring(-9),7,19));
  polygon(ctx,ink,move(ring(0),0,15));
  court(ctx,random);
  battlements(ctx,random,true);
  ctx.translate(-cx,-cy);
  stair(ctx,sealNorthStair);
  stair(ctx,{...sealTerraceStair,top:cy+ry-1,bottom:cy+ry+38});
  for(const [x,y,h,span] of finialPiers){
    if(y<terrace.y) pier(ctx,x,y,h,span,true);
  }
  ctx.restore();
}
