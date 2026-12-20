import {detailLine, ellipse, pixel, polygon,randomFrom} from '../../engine/pixels.js';
import {drawStill} from '../../engine/art-cache.js';
import {flagstone} from './mountain-art.js';
import {jewel,stoneCourse} from './seal-stone-art.js';
import {sedge} from './tran-uyen-ground.js';
import {ascentFlights} from './ascent-layout.js';
import {drawCitadelGround} from './citadel-ground.js';
import {beveled,diamond,outline,wash} from './inlay-art.js';
import {jadeCourtStone,drawRetainingEdge} from './masonry-art.js';
import {bellFootings, citadelFlights, citadelStairCheek, courtAxis, courtRails, courtWalls, galleries,
  gatePavilions, lowerCourt, mainCourt, pavilionPlatform,
  ritualTablet, skywalk, upperCourt, wallOverhang} from './plaza-layout.js';

const pale=['#96a89b','#a6b19f','#9bad9f','#93a49a','#adb39f'];
const slate=['#92a79f','#a6b4a6','#aeb7a4','#99aaa0','#9fb1a2'];
const sand=['#9faa94','#aab09b','#b4b59f','#99a799','#a9b3a1'];
const belt=['#475f65','#5b7272','#637c79','#556c71','#4f686a'];
const axialStone=['#aaa995','#b2b59f','#bbc0a8','#b9b69d','#abb6a0'];
const shale=['#344e54','#64817c','#223d45','#526e6c','#a4bfaa'];
const celadon=['#708e85','#a0b498','#415e5e','#a8bba1','#f8e4b3'];

const hash=(x,y)=>{let h=(x*374761393+y*668265263)|0;h=(h^(h>>>13))*1274126177|0;return((h^(h>>>16))>>>0)/4294967296;};
const vnoise=(x,y)=>{const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
  const a=hash(xi,yi),b=hash(xi+1,yi),c=hash(xi,yi+1),e=hash(xi+1,yi+1);return a+(b-a)*u+(c-a)*v+(a-b-c+e)*u*v;};

/* Hồ khoét thẳng vào mặt lát quảng trường: chỉ vẽ bờ đá + nước, phần đá lát xung quanh giữ nguyên. */
export function cutBasin(ctx,{x,y,rx,ry,deckX=0,deckY=0,bridges=[]},look={}) {
  const S={gap:[88,100,104],top:[218,221,208],cheek:[150,160,158],shade:[34,66,76],water:c=>c,...look};
  const left=Math.floor(x-rx-1), top=Math.floor(y-ry-1), w=Math.ceil(rx*2)+3, h=Math.ceil(ry*2)+3;
  const art=typeof document!=='undefined'?document.createElement('canvas'):new OffscreenCanvas(w,h);
  art.width=w;art.height=h;
  const g=art.getContext('2d'), img=g.createImageData(w,h), d=img.data;
  const rectDist=(px,py,r)=>Math.hypot(Math.max(r.x-px,0,px-r.x-r.w),Math.max(r.y-py,0,py-r.y-r.h));
  for(let j=0;j<h;j++) for(let i=0;i<w;i++) {
    const px=left+i+.5,py=top+j+.5,dx=px-x,dy=py-y,dist=Math.hypot(dx,dy)||.001;
    const oN=Math.hypot(dx/rx,dy/ry); if(oN>1) continue;
    const iN=deckX?Math.hypot(dx/deckX,dy/deckY):9; if(iN<1) continue;
    let walk=99; for(const r of bridges){const k=rectDist(px,py,r); if(k===0){walk=-1;break;} walk=Math.min(walk,k);}
    if(walk<0) continue;
    const bank=Math.min(dist*(1/oN-1), deckX?dist*(1-1/iN):99, walk), n=vnoise(px*.045,py*.07);
    let c;
    if(bank<1.5) c=S.gap;
    else if(bank<3.5) c=S.top;
    else if(bank<5.5) c=S.cheek;
    else if(bank<7.5) c=S.shade;
    else {
      const depth=Math.min(1,(bank-7.5)/24), t=depth*depth*(3-2*depth);
      c=[42+(1-t)*26-n*10,104+(1-t)*34-n*14,120+(1-t)*24-n*12];
      const sheen=Math.sin((px*.55-py*1.15)*.07+n*5)*.5+.5; c[0]+=sheen*9;c[1]+=sheen*12;c[2]+=sheen*12;
      if(bank<9.5){c[0]+=12;c[1]+=16;c[2]+=14;}
      if(hash(Math.floor(px),Math.floor(py))>.993){c[0]+=70;c[1]+=70;c[2]+=60;}
      c=S.water(c);
    }
    const p=(j*w+i)*4;
    d[p]=Math.max(0,Math.min(255,c[0]));d[p+1]=Math.max(0,Math.min(255,c[1]));d[p+2]=Math.max(0,Math.min(255,c[2]));d[p+3]=255;
  }
  g.putImageData(img,0,0);
  ctx.drawImage(art,left,top);
}

/* Đá lát quảng trường theo một lưới toàn cục: các sân, lối, nền nhà cạnh nhau khớp mạch với nhau. */
function flags(ctx,x,y,w,h,colors,course) {
  const span=course*2.4;
  pixel(ctx,x,y,w,h,'#516f70');
  for(let row=Math.floor(y/course);row*course<y+h;row++) {
    const top=row*course, off=(row&1)*span*.44+((row%3)-1)*3;
    const seam=col=>col*span+off+(hash(col,row+35)-.5)*6;
    for(let col=Math.floor((x-off-4)/span);seam(col)<x+w;col++) {
      const start=seam(col),end=seam(col+1)-1;
      const l=Math.max(x,start), r=Math.min(x+w,end);
      const t=Math.max(y,top), b=Math.min(y+h,top+course-1);
      const width=r-l, depth=b-t;
      if(width<2 || depth<2) continue;
      const k=hash(col,row);
      pixel(ctx,l,t,width,depth,colors[Math.floor(k*colors.length)]);
      if(t===top) pixel(ctx,l,t,width,1,'#e7ebc674');
      if(r===end) pixel(ctx,r-1,t+1,1,depth-1,'#566a6449');
      if(b===top+course-1) pixel(ctx,l,b-1,width,1,'#59695e4a');
      for(let i=0;i<3;i++){
        const fx=start+4+Math.floor(hash(col+11+i*37,row+3)*(span-10));
        const fy=top+2+Math.floor(hash(col-7,row+i*13)*(course-5));
        const grain=2+Math.floor(hash(col+31,row-i*17)*5);
        if(fx<l || fx>=r || fy<t || fy>=b) continue;
        pixel(ctx,fx,fy,Math.min(grain,r-fx),1,i%2?'#e1e1ca60':'#76807b46');
        if(k<.24 && fy+2<b && fx+2<r) pixel(ctx,fx+1,fy+1,2,1,'#68797430');
      }
      if(course>=12 && hash(col*3,row*7)<.15) {
        const ex=start+8+Math.floor(hash(col,row*3)*(span-17)),ey=top+3;
        if(ex-4>=l && ex+2<r && ey>=t && ey+5<b) {
          detailLine(ctx,ex-4,ey,ex-1,ey+3,'#7c847f65');
          pixel(ctx,ex-1,ey+4,3,1,'#dad9c06b');
        }
      }
    }
  }
}

function frame(ctx,x,y,w,h,color) {
  pixel(ctx,x,y,w,2,color);
  pixel(ctx,x,y+h-2,w,2,color);
  pixel(ctx,x,y,2,h,color);
  pixel(ctx,x+w-2,y,2,h,color);
}

function avenue(ctx,x,y,w,h) {
  const inset=6;
  flags(ctx,x,y,w,h,belt,10);
  flags(ctx,x+inset,y,w-inset*2,h,axialStone,14);
  pixel(ctx,x+inset,y,1,h,'#777d70');
  pixel(ctx,x+w-inset-1,y,1,h,'#777d70');
  pixel(ctx,x+inset+1,y,1,h,'#e7dfbf99');
  pixel(ctx,x+w-inset-2,y,1,h,'#e7dfbf99');
}

function skywalkTerrace(ctx) {
  const {x,y,w,h}=skywalk.west, edge=x+w, foot=y+h;
  const wall=upperCourt.x+upperCourt.w;
  polygon(ctx,'#69777b',[[wall,y],[edge,y],[edge,foot+9],[edge-5,foot+22],[wall,foot+17]]);
  polygon(ctx,'#53656a',[[wall,foot+1],[edge,foot+1],[edge,foot+9],[edge-5,foot+22],[wall,foot+17]]);
  for(let i=8;i<20;i+=5) detailLine(ctx,wall,foot+i,edge-4,foot+i+3,'#76868a');
  flags(ctx,wall,y,edge-wall,h,slate,14);
  pixel(ctx,wall,y,edge-wall,2,'#b7c3ba');
  pixel(ctx,wall,foot-2,edge-wall,2,'#b7c3ba');
}

function base(ctx,{x,y,w,h},palette) {
  const rim=13;
  const random=randomFrom(x*47+y);
  pixel(ctx,x,y,w,h,'#526962');
  ctx.save();
  ctx.beginPath();
  ctx.rect(x+rim,y+rim,w-rim*2,h-rim*2);
  ctx.clip();
  // Offset the joints by half a slab and centre every other course on the hall.
  const course=18,span=44;
  for(let row=0;row*course<h-rim;row++) {
    const top=y+rim+row*course;
    const start=courtAxis-span*Math.ceil(w/(2*span))-(row%2)*span/2;
    for(let left=start;left<x+w-rim;left+=span) {
      flagstone(ctx,left,top,span,course,random,palette);
    }
  }
  // Damp stone at the parapets, with a broad band of light on the open paving.
  const glaze=ctx.createLinearGradient(x,0,x+w,0);
  for(const [t,color] of [[0,'#0b2937bd'],[.07,'#15404440'],[.32,'#f8e4ae13'],
    [.54,'#fff2ce18'],[.85,'#173e4528'],[1,'#112d3dbd']]) glaze.addColorStop(t,color);
  pixel(ctx,x,y,w,h,glaze);
  for(const side of [-1,1]) {
    const a=side<0?x+rim:x+w-rim;
    for(const offset of [2,5,8]) pixel(ctx,a-side*offset,y,1,h,offset===5?'#daba78':'#294a48');
  }
  const shadow=ctx.createLinearGradient(0,y+h,0,y+h-42);
  shadow.addColorStop(0,'#122f3b91');
  shadow.addColorStop(1,'#1a444100');
  pixel(ctx,x,y+h-42,w,42,shadow);
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.rect(x,y,w,h);
  ctx.rect(x+rim,y+rim,w-rim*2,h-rim*2);
  ctx.clip('evenodd');
  flags(ctx,x,y,w,h,belt,12);
  ctx.restore();
  frame(ctx,x,y,w,h,'#788981');
  frame(ctx,x+rim,y+rim,w-rim*2,h-rim*2,'#697a733c');
  pixel(ctx,x+rim+1,y+rim+1,w-rim*2-2,1,'#eee6caa0');
  pixel(ctx,x+rim+1,y+rim+1,1,h-rim*2-2,'#eee6ca72');
}

// Carving, cap and post share a centreline. Joined walls meet under one post.
function wallBays(x,y,w) {
  const joinedLeft=courtWalls.some(r=>r.y===y && r.w>12 && r.x+r.w===x);
  const joinedRight=courtWalls.some(r=>r.y===y && r.w>12 && r.x===x+w);
  const start=x+(joinedLeft?0:8),length=x+w-(joinedRight?0:8)-start;
  const n=Math.max(1,Math.round(length/66));
  return {start,n,span:length/n,joinedLeft,joinedRight};
}

function revetment(ctx,{x,y,w,h}) {
  if(w<h && w<=10) {
    const left=x<courtAxis,face=left?x-wallOverhang:x+w;
    const outline=left?[[x,y],[face,y+11],[face+1,y+h-3],[x,y+h]]:
      [[x+w,y],[face+wallOverhang,y+11],[face+wallOverhang-1,y+h-3],[x+w,y+h]];
    ctx.save();
    ctx.beginPath();
    for(const p of outline) ctx.lineTo(...p);
    ctx.closePath();
    ctx.clip();
    flags(ctx,face,y,wallOverhang,h,['#536771','#627680','#697c85','#586b75','#75848a'],13);
    ctx.restore();
    polygon(ctx,'#526970',[[x,y+h-5],[x+w,y+h-5],[x+w+(left?0:10),y+h-3],
      [x+w,y+h+3],[x,y+h+3],[x-(left?10:0),y+h-3]]);
    const cx=x+w/2;
    pixel(ctx,cx-8,y,16,h,'#112536');
    pixel(ctx,cx-7,y,14,h,'#738e80');
    pixel(ctx,cx-5,y,10,h,'#1b4049');
    for(const side of [-1,1]) {
      pixel(ctx,cx+side*6,y,1,h,side<0?'#e4d4aa':'#354f53');
      pixel(ctx,cx+side*4,y,1,h,'#c9a76b');
    }
    const count=Math.max(1,Math.round(h/50));
    for(let i=0;i<count;i++) {
      const a=y+h*i/count,b=y+h*(i+1)/count;
      pixel(ctx,cx-1,a,2,b-a,'#497569');
      if(b-a>29) jewel(ctx,cx,(a+b)/2,3.6,6,'#79d5b3');
    }
    for(let i=0;i<=count;i++) {
      const v=y+4+(h-8)*i/count;
      ctx.save();
      ctx.translate(cx,v);
      stoneCourse(ctx,0,8,7,3,-3,2,shale);
      stoneCourse(ctx,0,7,6,3,2,6,celadon);
      diamond(ctx,0,-6,3.5,2,'#274746');
      diamond(ctx,0,-6,1.8,1.2,'#efd395');
      ctx.restore();
    }
    return;
  }
  const shadow=ctx.createLinearGradient(0,y+h,0,y+h+18);
  shadow.addColorStop(0,'#0b2232ab');
  shadow.addColorStop(1,'#14314100');
  pixel(ctx,x,y+h,w,18,shadow);
  drawRetainingEdge(ctx,[[x,y],[x+w,y]],h,jadeCourtStone,y+x*2);
  if(h<15) return;
  const {start,n,span}=wallBays(x,y,w);
  pixel(ctx,x,y+2,w,4,'#162d38b3');
  pixel(ctx,x,y+h-5,w,1,'#95ad91');
  for(let i=0;i<=n;i++) {
    const px=start+span*i;
    polygon(ctx,'#152f3b',[[px-5,y],[px+5,y],[px+9,y+h],[px-9,y+h]]);
    polygon(ctx,'#678479',[[px-4,y+2],[px+1,y+2],[px+3,y+h-3],[px-7,y+h-3]]);
    polygon(ctx,'#344f54',[[px+1,y+2],[px+4,y+2],[px+7,y+h-3],[px+3,y+h-3]]);
    pixel(ctx,px-8,y+h-6,16,5,'#2f4b50');
    pixel(ctx,px-8,y+h-6,16,1,'#9eb59c');
    pixel(ctx,px-6,y+2,12,3,'#9da991');
    diamond(ctx,px,y+h*.49,2.5,4,'#284447');
    diamond(ctx,px,y+h*.49,1.3,2.3,'#cfaf73');
  }
  for(let i=0;i<n;i++) {
    const cx=start+span*(i+.5),cy=y+h*.5,a=span/2-8,b=h*.28;
    polygon(ctx,'#192f3a',beveled(cx,cy,a,b,4));
    polygon(ctx,'#2e5357',beveled(cx,cy+1,a-2,b-2,3));
    outline(ctx,beveled(cx,cy,a-1,b-1,3),'#b59864');
    for(const side of [-1,1]) {
      ctx.save();
      ctx.translate(cx,cy);
      ctx.scale(side*(a-3)/24,b/10);
      ctx.beginPath();
      ctx.moveTo(4,0);
      ctx.bezierCurveTo(11,-2,14,7,21,3);
      ctx.bezierCurveTo(27,-2,18,-7,15,-3);
      ctx.bezierCurveTo(13,0,18,2,19,-1);
      ctx.strokeStyle='#d7bc82';
      ctx.lineWidth=1.2;
      ctx.stroke();
      ctx.restore();
    }
    jewel(ctx,cx,cy,4,b-2,'#77dfbc');
  }
}

function stoneRail(ctx,{x,y,w,h}) {
  pixel(ctx,x,y-4,w,h+7,'#172f3f');
  pixel(ctx,x,y-3,w,2,'#cdd3ae');
  pixel(ctx,x,y-1,w,2,'#718f87');
  pixel(ctx,x,y+6,w,1,'#d8b175');
  const {start,n,span}=wallBays(x,y+h,w);
  for(let i=0;i<n;i++) {
    const u=start+span*(i+.5);
    pixel(ctx,u-span/2+3,y+3,span-6,1,'#a18857');
    diamond(ctx,u,y+3,9,4,'#d1b173');
    diamond(ctx,u,y+3,6,3,'#244448');
    diamond(ctx,u,y+3,2.3,2,'#84dbb7');
  }
}

export function plazaPillars() {
  return courtRails.flatMap(({x,y,w,h})=>{
    const {start,n,span,joinedLeft,joinedRight}=wallBays(x,y+h,w);
    return Array.from({length:joinedRight?n:n+1},(_,i)=>({type:'plaza-pillar',
      x:start+i*span,y:y+5,decorated:(!joinedLeft && i===0) || i===n}));
  });
}

// Each pillar is about a hundred still strokes; it is drawn once into a copy.
export const plazaPillarBounds=({x,y})=>({left:x-20,top:y-49,width:40,height:55});
export function drawPlazaPillar(ctx,item) {
  drawStill(ctx,item,()=>plazaPillarBounds(item),g=>paintPlazaPillar(g,item));
}

export function paintPlazaPillar(ctx,{x,y,decorated}) {
  ctx.save();
  ctx.translate(x,y);
  ellipse(ctx,'#13283e91',3,1,11,3);
  stoneCourse(ctx,0,8,7,3,0,5,shale);
  stoneCourse(ctx,0,7,6,2,5,7,celadon);
  stoneCourse(ctx,0,5,5,2,7,19,shale);
  stoneCourse(ctx,0,7,6,3,19,22,celadon);
  jewel(ctx,0,-11,2,3.5,'#d5ad67');
  ctx.restore();
  if(decorated) {
    diamond(ctx,x,y-27,7,10,'#192f40');
    diamond(ctx,x,y-27,5,8,'#c9a464');
    diamond(ctx,x,y-27,4,7,'#195464');
    diamond(ctx,x,y-27,2.7,5,'#66e6c3');
    diamond(ctx,x-1,y-28,1,3,'#eeffdd');
    wash(ctx,x,y-27,17,19,'#60ebc368');
  }
}

function foundation(ctx,{x,y,w,h}) {
  const foot=y+h;
  const shade=ctx.createLinearGradient(0,foot-3,0,foot+11);
  shade.addColorStop(0,'#293c48a0');
  shade.addColorStop(.38,'#384f5a77');
  shade.addColorStop(1,'#43586000');
  polygon(ctx,shade,[[x-2,foot-3],[x+w+3,foot-3],[x+w+10,foot+6],[x+w+4,foot+11],
    [x+3,foot+11],[x-4,foot+6]]);
  flags(ctx,x,y,w,h,pale,12);
  pixel(ctx,x,y,w,2,'#dae0d2');
  pixel(ctx,x,foot-4,w,3,'#85918e');
  pixel(ctx,x+1,foot-1,w-2,1,'#4d6470');
  for(let i=8;i<w-6;i+=15) {
    pixel(ctx,x+i,foot-4,1,3,'#5e7378');
    if(hash(x+i,y)<.46) {
      pixel(ctx,x+i+1,foot-5,3,1,'#b1baab9e');
      pixel(ctx,x+i+4,foot-2,2,2,'#667d703f');
    }
  }
}

export function drawRitualTablet(ctx,{x,y}) {
  wash(ctx,x+3,y+1,23,7,'#172b3bc7');
  polygon(ctx,'#182838',beveled(x,y-19,10,18,5));
  polygon(ctx,'#517573',beveled(x,y-20,9,16,4));
  polygon(ctx,'#153544',beveled(x,y-20,7,14,4));
  outline(ctx,beveled(x,y-20,7,14,4),'#ddbb7b');
  for(const [dy,w,tint] of [[-3,12,'#213444'],[-5,11,'#668480'],[-6,11,'#d5b16e'],[-8,9,'#264750']])
    pixel(ctx,x-w,y+dy,w*2,3,tint);
  for(let i=0;i<3;i++) {
    const v=y-28+i*6;
    outline(ctx,[[x-3,v],[x+2,v-1],[x,v+3],[x+3,v+3]],'#aaffdb',1.1,false);
    pixel(ctx,x-2,v+2,1,2,'#f4dc9a');
  }
  diamond(ctx,x,y-36,4,5,'#b99556');
  diamond(ctx,x,y-36,2,3,'#98fcec');
  wash(ctx,x,y-26,14,19,'#61ffe338');
}

function pavilionMasonry(ctx,pavilion) {
  const {x,y}=pavilion, cap=pavilionPlatform(pavilion);
  polygon(ctx,'#59615a40',cap.map(([px,py])=>[px+3,py+13]));
  polygon(ctx,'#858981',cap.map(([px,py])=>[px,py+9]));
  polygon(ctx,'#acaca0',cap.map(([px,py])=>[px,py+5]));
  polygon(ctx,'#c7c4b4',cap);
  ctx.save();
  ctx.clip();
  flags(ctx,x-58,y-37,116,28,sand,14);
  ctx.restore();
  for(let i=3;i<9;i++){
    detailLine(ctx,x-57,y-21+i,x-46,y-13+i,i%4===0?'#797f75a0':'#a9ab9c');
    detailLine(ctx,x+57,y-21+i,x+46,y-13+i,i%4===0?'#797f75a0':'#a9ab9c');
  }
  for(const side of [-1,1]) {
    const a=x+side*25,b=x+side*43,middle=x+side*34;
    polygon(ctx,'#83857b',[[a,y-6],[b,y-11],[b,y-6],[a,y-1]]);
    detailLine(ctx,a,y-6,b,y-11,'#d1cebc');
    polygon(ctx,'#b9b7a3',[[middle-3,y-6],[middle,y-9],[middle+3,y-7],[middle,y-4]]);
    pixel(ctx,middle,y-7,1,1,'#dad0b2');
  }
  for(let step=0;step<5;step++) {
    const top=y-20+step*4, half=16+step;
    pixel(ctx,x-half-2,top,2*half+4,4,step%2?'#b7b6a7':'#c2bfb0');
    pixel(ctx,x-half-2,top,2*half+4,1,'#d1cdbb');
    pixel(ctx,x-half-2,top+3,2*half+4,1,'#777f75');
  }
  pixel(ctx,x-22,y,44,2,'#777f754d');
}

function terraceFoot(ctx,x,y,w) {
  const shade=ctx.createLinearGradient(0,y+12,0,y+28);
  shade.addColorStop(0,'#0d232cbd');
  shade.addColorStop(1,'#14263400');
  pixel(ctx,x,y+12,w,16,shade);
  drawRetainingEdge(ctx,[[x,y],[x+w,y]],13,jadeCourtStone,x);
  const count=Math.round(w/52);
  for(let i=0;i<count;i++) {
    const cx=x+(i+.5)*w/count;
    for(const s of [-1,1]) {
      outline(ctx,[[cx+s*5,y+6],[cx+s*14,y+6],[cx+s*17,y+4],[cx+s*22,y+4]],'#d5b479',1,false);
    }
    jewel(ctx,cx,y+6,4,3,'#81c7a9');
  }
  for(let i=0;i<=count;i++) {
    ctx.save();
    ctx.translate(x+i*w/count,y+14);
    stoneCourse(ctx,0,7,6,3,0,4,shale);
    stoneCourse(ctx,0,5,5,2,4,12,celadon);
    stoneCourse(ctx,0,7,6,3,12,15,shale);
    ctx.restore();
  }
}

// Sparse growth in the exposed pockets. The hanging tips follow the outside
// of each wall, and the gaps between walls stay clear for bridge landings.
function banks(ctx,land) {
  const random=randomFrom(74123),foot=lowerCourt.y+lowerCourt.h;
  for(const {x,y,w,h} of courtWalls) {
    if(w!==10) continue;
    const s=x<courtAxis?-1:1;
    for(let j=9;j<h-18;j+=20+random()*48) {
      const u=x+w/2+s*(wallOverhang+5),v=y+j;
      if(land.nearBridge(u,v)) continue;
      for(let k=0;k<5;k++) {
        const length=4+random()*19,root=u+s*(random()*6-3);
        const tip=root+s*random()*4;
        detailLine(ctx,root,v,tip,v+length,'#203c3b');
        for(let d=0;d<length;d+=2) {
          const px=root+(tip-root)*d/length;
          pixel(ctx,px-2,v+d,3+random()*3,2,'#305245');
          pixel(ctx,px-2+random()*2,v+d,2,1,random()>.6?'#99ac6d':'#5e8a58');
        }
      }
    }
  }
  for(const [x,y,w,h] of [[1176,1147,lowerCourt.x-1181,92],[1450,foot+13,161,25],[1790,foot+13,156,25]]) {
    for(let i=0;i<36;i++) {
      const u=x+random()*w,v=y+random()*h;
      if(land.marginAt(u,v)<6 || land.nearBridge(u,v)) continue;
      if(i%4===0) sedge(ctx,u,v,random,true);
      else {
        const r=2+random()*6;
        ellipse(ctx,'#19313989',u+1,v+1,r,1.7);
        ellipse(ctx,'#687d71',u,v,r,1.4);
        pixel(ctx,u-r/2,v-1,r*.67,1,'#aeb595');
      }
    }
  }
}

function gateLanding(ctx,foot) {
  const {top,topWidth}=ascentFlights.at(-1);
  const h=top-foot;
  const deck=beveled(courtAxis,foot+h/2,82,h/2,7);
  polygon(ctx,'#244348',deck);
  outline(ctx,deck,'#182f33',2);
  outline(ctx,beveled(courtAxis,foot+h/2,79,h/2-2,6),'#daba7b');
  const random=randomFrom(foot);
  for(let i=0;i<4;i++) flagstone(ctx,courtAxis-60+30*i,foot+2,30,h-4,random);
  for(const side of [-1,1]) {
    jewel(ctx,courtAxis+side*69,foot+h/2,4,6,'#83eace');
    pixel(ctx,courtAxis+side*(topWidth/2+5),foot+3,1,h-5,'#dab670');
  }
}

export function drawPlaza(ctx,land) {
  banks(ctx,land);
  base(ctx,lowerCourt,sand);
  base(ctx,mainCourt,pale);
  base(ctx,upperCourt,slate);
  const foot=lowerCourt.y+lowerCourt.h;
  terraceFoot(ctx,lowerCourt.x,foot,courtAxis-70-lowerCourt.x);
  terraceFoot(ctx,courtAxis+70,foot,lowerCourt.x+lowerCourt.w-courtAxis-70);
  gateLanding(ctx,foot);
  avenue(ctx,courtAxis-88,lowerCourt.y,176,lowerCourt.h);
  avenue(ctx,courtAxis-103,795,206,335);
  const {bottom,width}=citadelFlights.at(-1),approachWidth=width+citadelStairCheek*2;
  avenue(ctx,courtAxis-approachWidth/2,bottom,approachWidth,upperCourt.y+upperCourt.h-bottom);
  drawCitadelGround(ctx);
  foundation(ctx,{x:ritualTablet.x-18,y:ritualTablet.y-9,w:36,h:14});
  for(const footing of bellFootings) foundation(ctx,footing);
  for(const gallery of galleries) foundation(ctx,{x:gallery.x-3,y:gallery.y+19,w:gallery.w+6,h:37});
  for(const pavilion of gatePavilions) pavilionMasonry(ctx,pavilion);
  for(const wall of courtWalls) revetment(ctx,wall);
  for(const rail of courtRails) stoneRail(ctx,rail);
  skywalkTerrace(ctx);
}
export {flags as layPlazaStone};
