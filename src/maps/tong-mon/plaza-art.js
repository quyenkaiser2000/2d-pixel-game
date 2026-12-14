import {detailLine, ellipse, pixel, polygon, randomFrom} from '../../engine/pixels.js';
import {drawCitadelGround} from './citadel-ground.js';
import {courtStone,drawMasonryCheeks,drawMasonryFlight,drawRetainingEdge,drawStairFootShadow} from './masonry-art.js';
import {arenaPlatformDepth,arenaStairs,bellFootings, citadelFlights, citadelStairCheek, courtAxis, courtRails, courtWalls, galleries,
  gardens, gatePavilions, lowerCourt, mainCourt, pavilionPlatform,
  ring, ritualPondEdge, ritualPondOutline, ritualPonds, ritualTablet, skywalk, upperCourt} from './plaza-layout.js';

const pale=['#b5b9ad','#c6c8b8','#c1c5b9','#b9beb3','#cbd0bf'];
const slate=['#a2aea7','#b2bcb2','#b9c0b3','#adb8ad','#bec6b8'];
const sand=['#b6b5a2','#c5c0aa','#c9c5ae','#bdbba7','#d0cab2'];
const belt=['#909e96','#a0ada0','#a8b0a2','#95a298','#9fac9e'];
const axialStone=['#bbb8a3','#c5c4ae','#d2ccb3','#c5c2aa','#d0ccb4'];
const brass='#bc935a';
const courtCourse=19;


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
function flags(ctx,x,y,w,h,colors,seed,course=courtCourse) {
  const span=course*(course===courtCourse?2.1:2.4);
  pixel(ctx,x,y,w,h,'#7e8a81');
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
      if(t===top) pixel(ctx,l,t,width,1,'#eeebcf86');
      if(r===end) pixel(ctx,r-1,t+1,1,depth-1,'#566a6449');
      if(b===top+course-1) pixel(ctx,l,b-1,width,1,'#59695e4a');
      if(course===courtCourse && depth>7 && width>14){
        const mineral=vnoise(start*.019,top*.022);
        const u=l+Math.max(2,width*(.21+mineral*.19)),v=Math.min(b-2,t+5+k*6);
        polygon(ctx,mineral>.42?'#fff1c528':'#6290801e',[[l+2,t+2],[l+width*.7,t+2],
          [r-2,t+4],[u,v],[l+2,v+1]]);
        pixel(ctx,u+1,Math.min(b-2,v+2),Math.max(2,width*.22),1,'#cfcdb365');
        if(k<.40){
          pixel(ctx,l+4,b-3,Math.min(width-6,11+k*24),1,'#adb4a667');
          pixel(ctx,l+7,b-4,Math.min(width-8,6+k*15),1,'#72837c50');
        }
      }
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
  flags(ctx,x,y,w,h,belt,0,10);
  flags(ctx,x+inset,y,w-inset*2,h,axialStone,0,14);
  pixel(ctx,x+inset,y,1,h,'#777d70');
  pixel(ctx,x+w-inset-1,y,1,h,'#777d70');
  pixel(ctx,x+inset+1,y,1,h,'#e7dfbf99');
  pixel(ctx,x+w-inset-2,y,1,h,'#e7dfbf99');
}

function inlaidPath(ctx,top,bottom,width,markY=Math.round((top+bottom)*.5)) {
  const side=width/2,x=courtAxis;
  for(const dx of [-side,side]){
    pixel(ctx,x+dx,top,2,bottom-top,'#7f73577f');
    pixel(ctx,x+dx+1,top,1,bottom-top,'#e7d8acb2');
  }
  const y=markY;
  polygon(ctx,'#8c836a70',[[x-14,y],[x,y-11],[x+14,y],[x,y+11]]);
  polygon(ctx,'#e2d9adc7',[[x-12,y],[x,y-9],[x+12,y],[x,y+9]]);
  polygon(ctx,'#afb09a',[[x-8,y],[x,y-6],[x+8,y],[x,y+6]]);
  polygon(ctx,'#958767b2',[[x-3,y],[x,y-2],[x+3,y],[x,y+3]]);
}

function skywalkTerrace(ctx) {
  const {x,y,w,h}=skywalk.west, edge=x+w, foot=y+h;
  const wall=upperCourt.x+upperCourt.w;
  polygon(ctx,'#69777b',[[wall,y],[edge,y],[edge,foot+9],[edge-5,foot+22],[wall,foot+17]]);
  polygon(ctx,'#53656a',[[wall,foot+1],[edge,foot+1],[edge,foot+9],[edge-5,foot+22],[wall,foot+17]]);
  for(let i=8;i<20;i+=5) detailLine(ctx,wall,foot+i,edge-4,foot+i+3,'#76868a');
  flags(ctx,wall,y,edge-wall,h,slate,y*19,14);
  pixel(ctx,wall,y,edge-wall,2,'#b7c3ba');
  pixel(ctx,wall,foot-2,edge-wall,2,'#b7c3ba');
}

function base(ctx,{x,y,w,h},palette) {
  flags(ctx,x,y,w,h,palette,0);
  const rim=13;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x,y,w,h);
  ctx.rect(x+rim,y+rim,w-rim*2,h-rim*2);
  ctx.clip('evenodd');
  flags(ctx,x,y,w,h,belt,0,12);
  ctx.restore();
  frame(ctx,x,y,w,h,'#788981');
  frame(ctx,x+rim,y+rim,w-rim*2,h-rim*2,'#697a733c');
  pixel(ctx,x+rim+1,y+rim+1,w-rim*2-2,1,'#eee6caa0');
  pixel(ctx,x+rim+1,y+rim+1,1,h-rim*2-2,'#eee6ca72');
}

function revetment(ctx,{x,y,w,h}) {
  if(w<h && w<=10) {
    const left=x<courtAxis,face=left?x-11:x+w;
    const outline=left?[[x,y],[x-11,y+11],[x-10,y+h-3],[x,y+h]]:
      [[x+w,y],[x+w+11,y+11],[x+w+10,y+h-3],[x+w,y+h]];
    ctx.save();
    ctx.beginPath();
    for(const p of outline) ctx.lineTo(...p);
    ctx.closePath();
    ctx.clip();
    flags(ctx,face,y,11,h,['#536771','#627680','#697c85','#586b75','#75848a'],0,13);
    ctx.restore();
    polygon(ctx,'#526970',[[x,y+h-5],[x+w,y+h-5],[x+w+(left?0:10),y+h-3],
      [x+w,y+h+3],[x,y+h+3],[x-(left?10:0),y+h-3]]);
    pixel(ctx,x-2,y,w+4,h,'#5b747a75');
    pixel(ctx,x,y,w,h,'#8a999b');
    pixel(ctx,x+(left?0:w-3),y,3,h,'#cbd0c5');
    pixel(ctx,x+(left?w-1:0),y,1,h,'#667b81');
    for(let i=9;i<h;i+=15){
      pixel(ctx,x+1,y+i,w-2,1,'#596f76');
      pixel(ctx,x+1,y+i+1,w-2,1,'#d2d6c73a');
    }
    return;
  }
  drawRetainingEdge(ctx,[[x,y],[x+w,y]],h,courtStone,y+x*2);
  for(let offset=24;offset<w-23;offset+=66) {
    const t=y+10,panelH=h-15,left=x+offset;
    polygon(ctx,'#546871',[[left,t+3],[left+4,t],[left+17,t],[left+21,t+3],
      [left+21,t+panelH-2],[left+17,t+panelH],[left+4,t+panelH],[left,t+panelH-2]]);
    pixel(ctx,left+3,t+3,15,panelH-5,'#98a6a3');
    pixel(ctx,left+5,t+5,11,panelH-9,'#74898c');
    pixel(ctx,left+7,t+Math.floor(panelH/2),7,2,'#b5bfb4');
  }
}

function stoneRail(ctx,{x,y,w,h}) {
  pixel(ctx,x+1,y+2,w,h,'#505d65');
  pixel(ctx,x,y-2,w,3,'#c3cac0');
  pixel(ctx,x,y+1,w,3,'#a1adad');
  for(let i=5;i<w;i+=14) {
    pixel(ctx,x+i,y+3,3,4,'#cad0c3');
    pixel(ctx,x+i+3,y+3,1,4,'#667379');
  }
}

export function plazaPillars() {
  return courtRails.flatMap(({x,y,w})=>{
    const span=w-16;
    if(span<0) return [];
    if(span<22) return [{type:'plaza-pillar',x:x+w/2,y:y+5,decorated:true}];
    const count=Math.ceil(span/62);
    return Array.from({length:count+1},(_,i)=>({type:'plaza-pillar',
      x:x+8+i*span/count,y:y+5,decorated:i===0 || i===count}));
  });
}

export function drawPlazaPillar(ctx,{x,y,decorated}) {
  ellipse(ctx,'#33455068',x+4,y+2,9,3);
  pixel(ctx,x-6,y-4,12,6,'#809099');
  pixel(ctx,x-6,y-5,12,2,'#ced2c2');
  pixel(ctx,x-4,y-17,8,12,'#a7b2ac');
  pixel(ctx,x-4,y-17,2,11,'#d4d8c6');
  pixel(ctx,x+2,y-16,2,11,'#62727b');
  pixel(ctx,x-5,y-20,10,4,'#879799');
  pixel(ctx,x-5,y-21,10,2,'#d5d7c6');
  if(decorated) {
    polygon(ctx,'#d3d4c0',[[x-4,y-21],[x-3,y-25],[x,y-28],[x+3,y-25],[x+4,y-21]]);
  }
}

function octagon(x,y,rx,ry) {
  return [[x-rx*.63,y-ry],[x+rx*.63,y-ry],[x+rx,y-ry*.46],[x+rx,y+ry*.46],
    [x+rx*.63,y+ry],[x-rx*.63,y+ry],[x-rx,y+ry*.46],[x-rx,y-ry*.46]];
}

function lotus(ctx,x,y,r,bloom) {
  ellipse(ctx,'#173f41',x+1,y+2,r+1,r*.53);
  ellipse(ctx,'#437451',x,y,r,r*.58);
  ellipse(ctx,'#84aa71',x-r*.24,y-r*.14,r*.64,r*.30);
  polygon(ctx,'#387780',[[x,y],[x+r,y-r*.20],[x+r,y+r*.14]]);
  if(bloom){
    pixel(ctx,x-3,y-3,7,3,bloom===2?'#c895ac':'#e5c8b7');
    pixel(ctx,x-1,y-5,3,4,bloom===2?'#f0ceda':'#faeed8');
    pixel(ctx,x-3,y-3,7,1,'#fff0dd');
    pixel(ctx,x,y-3,1,1,'#cf9f65');
  }
}

function carvedBasin(ctx,pond,index) {
  const {x,y,rx,ry}=pond;
  const w=rx*2,h=ry*2,left=x-rx,top=y-ry;
  const art=typeof document!=='undefined'?document.createElement('canvas'):new OffscreenCanvas(w,h);
  art.width=w;
  art.height=h;
  const g=art.getContext('2d'), image=g.createImageData(w,h);
  for(let row=0;row<h;row++) for(let col=0;col<w;col++) {
    const px=left+col+.5,py=top+row+.5,edge=ritualPondEdge(px,py,pond);
    if(edge<0) continue;
    const n=vnoise(px*.044,py*.052);
    const light=Math.max(0,1-(col/w*.63+row/h*.49));
    let rgb;
    if(edge<1) rgb=[77,85,76];
    else if(edge<4) rgb=[182+20*light,184+19*light,167+17*light];
    else if(edge<6) rgb=[122+27*light,139+24*light,133+26*light];
    else if(edge<8) rgb=[49,74,76];
    else{
      const bank=Math.max(0,1-(edge-8)/29);
      const caustic=Math.sin(px*.24+py*.15+n*7)+.45*Math.sin(px*.064-py*.46+n*8);
      const gleam=caustic>1.0?9*caustic:0;
      rgb=[34+20*bank+gleam-n*8,90+31*bank+gleam-n*12,98+24*bank+gleam-n*9];
    }
    const offset=(row*w+col)*4;
    image.data[offset]=rgb[0];
    image.data[offset+1]=rgb[1];
    image.data[offset+2]=rgb[2];
    image.data[offset+3]=255;
  }
  g.putImageData(image,0,0);
  const {outline}=pond;
  polygon(ctx,'#435e5c36',outline.map(([a,b])=>[a+3,b+4]));
  ctx.drawImage(art,left,top);
  for(const [inset,color] of [[2,'#ede1b5'],[6,'#9b9873']]){
    const rim=ritualPondOutline(pond,inset);
    for(let i=0;i<rim.length;i++){
      const [a,b]=rim[i],[c,d]=rim[(i+1)%rim.length];
      detailLine(ctx,a,b,c,d,color);
    }
  }
  const inside=ritualPondOutline(pond,5);
  for(let i=0;i<outline.length;i++){
    const [a,b]=outline[i],[c,d]=outline[(i+1)%outline.length];
    const count=Math.max(1,Math.round(Math.hypot(c-a,d-b)/18));
    for(let j=1;j<count;j++){
      const t=j/count,[ax,ay]=inside[i],[bx,by]=inside[(i+1)%inside.length];
      detailLine(ctx,a+(c-a)*t,b+(d-b)*t,ax+(bx-ax)*t,ay+(by-ay)*t,'#6e7a6c');
    }
  }
  const random=randomFrom(54931+index*691),side=index===0?1:-1;
  for(const [u,v] of [[-27,-55],[26,-15],[-22,49],[23,67]]){
    for(let i=0;i<7;i++){
      const px=x+u*side+(random()-.5)*25,py=y+v+(random()-.5)*18;
      if(ritualPondEdge(px,py,pond)>14) lotus(ctx,px,py,3.3+random()*2.8,i%3===0?1+i%2:0);
    }
  }
  for(let i=0;i<47;i++){
    const px=x+(random()-.5)*107,py=y+(random()-.5)*163;
    if(ritualPondEdge(px,py,pond)>9) pixel(ctx,px,py,1+i%3,1,i%5?'#b3c9b33e':'#d5e9cc72');
  }
}

function arena(ctx) {
  const {x,y,rx,ry}=ring;
  const platform=octagon(x,y,rx,ry),south=y+ry,cheek=6;
  const opening=arenaStairs.width/2+cheek;
  const [a,b,c,d]=platform.slice(3,7);
  const walls=[[a,b,[x+opening,south]],[[x-opening,south],c,d]];
  polygon(ctx,'#3a454f59',octagon(x+3,y+10,rx+5,ry+10));
  for(const [i,edge] of walls.entries()) drawRetainingEdge(ctx,edge,arenaPlatformDepth,courtStone,6264+i);
  polygon(ctx,'#a7ab9d',platform);
  polygon(ctx,'#d2c7ad',octagon(x,y,rx-2,ry-2));
  polygon(ctx,'#65766b',octagon(x,y,rx-6,ry-5));
  polygon(ctx,'#594337',octagon(x,y,rx-9,ry-7));
  for(const [left,right] of [[a,b],[c,d]]) {
    polygon(ctx,'#513d34',[left,right,[right[0],right[1]+5],[left[0],left[1]+5]]);
    detailLine(ctx,...left,...right,'#d1be93');
  }
  for(const side of [-1,1]) {
    const start=x+side*opening,end=x+side*rx*.63;
    pixel(ctx,Math.min(start,end),south+1,Math.abs(end-start),5,'#5f4635');
    pixel(ctx,Math.min(start,end),south+1,Math.abs(end-start),1,'#ac8257');
    for(let px=start+side*8;(end-px)*side>2;px+=side*17) {
      pixel(ctx,px-2,south+2,4,3,'#443b34');
      pixel(ctx,px-1,south+2,2,1,'#c3a075');
    }
  }
  const points=octagon(x,y,rx-11,ry-9);
  polygon(ctx,'#9e7d5c',points);
  ctx.save();
  ctx.beginPath();
  for(const p of points) ctx.lineTo(...p);
  ctx.closePath();
  ctx.clip();
  const plank=['#9f805f','#a68460','#987955','#a48a66'],random=randomFrom(84191);
  for(let row=0,py=y-ry;py<y+ry;py+=9,row++) {
    for(let col=0,px=x-rx-(row%2)*27;px<x+rx;px+=54,col++) {
      pixel(ctx,px,py,53,8,plank[(row+col*3)%plank.length]);
      pixel(ctx,px,py,53,1,'#d1ae7d60');
      pixel(ctx,px,py+8,54,1,'#594338');
      pixel(ctx,px+2,py+2,1,5,'#775a46');
      for(let j=0;j<3;j++) pixel(ctx,px+8+random()*23,py+2+random()*5,5+random()*16,1,'#5e473437');
    }
  }
  ctx.restore();
  polygon(ctx,'#745748',octagon(x,y,37,21));
  polygon(ctx,'#b5a083',octagon(x,y,31,17));
  polygon(ctx,'#986755',[[x-22,y],[x,y-12],[x+22,y],[x,y+12]]);
  drawStairFootShadow(ctx,arenaStairs,cheek,courtStone);
  drawMasonryFlight(ctx,arenaStairs,courtStone);
  drawMasonryCheeks(ctx,arenaStairs,cheek,courtStone);
}

function plantingBed(ctx,{x,y,w,h},index) {
  const cx=x+w/2,cy=y+h/2,rx=w/2,ry=h/2,random=randomFrom(18317+index*463);
  ellipse(ctx,'#394f4f5e',cx+4,cy+5,rx+1,ry+1);
  ellipse(ctx,'#647d71',cx,cy+3,rx,ry);
  ellipse(ctx,'#c9c8ad',cx,cy,rx,ry);
  ellipse(ctx,'#748781',cx,cy,rx-4,ry-4);
  ellipse(ctx,'#596548',cx,cy,rx-7,ry-7);
  for(let i=0;i<29;i++){
    const a=(i*2.399+index),r=Math.sqrt(random());
    const px=cx+Math.cos(a)*r*(rx-15),py=cy+Math.sin(a)*r*(ry-11);
    ellipse(ctx,'#344f3e92',px+2,py+2,5+i%4,3);
    for(let k=0;k<6;k++){
      const u=px+(random()-.5)*10,v=py+(random()-.5)*4;
      pixel(ctx,u,v,2+random()*3,1+random()*2,['#4b6b4f','#687e57','#8a9c6e','#9daa7c'][(i+k)%4]);
    }
    if(i%5===0) pixel(ctx,px,py-3,2,2,index===1?'#ddc7ac':'#d0d6b5');
  }
  for(let i=0;i<20;i++){
    const a=i*Math.PI/10,px=cx+Math.cos(a)*(rx-2),py=cy+Math.sin(a)*(ry-2);
    detailLine(ctx,px,py,cx+Math.cos(a)*(rx-5),cy+Math.sin(a)*(ry-5),'#79887b');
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
  flags(ctx,x,y,w,h,pale,x*7+y*31,12);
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
  ellipse(ctx,'#394f5863',x+4,y+2,14,4);
  pixel(ctx,x-9,y-3,18,5,'#829498');
  polygon(ctx,'#5e747b',[[x-7,y-2],[x-7,y-21],[x-3,y-27],[x+5,y-28],[x+8,y-22],[x+8,y-2]]);
  polygon(ctx,'#b3c3bc',[[x-7,y-21],[x-3,y-27],[x+4,y-27],[x+6,y-21],[x-5,y-20],[x-5,y-3],[x-7,y-3]]);
  for(let row=0;row<4;row++) pixel(ctx,x-2,y-19+row*3,5-row%2,1,'#d6c9a4');
  pixel(ctx,x+6,y-22,2,20,'#405862');
}

function pavilionMasonry(ctx,pavilion) {
  const {x,y}=pavilion, cap=pavilionPlatform(pavilion);
  polygon(ctx,'#59615a40',cap.map(([px,py])=>[px+3,py+13]));
  polygon(ctx,'#858981',cap.map(([px,py])=>[px,py+9]));
  polygon(ctx,'#acaca0',cap.map(([px,py])=>[px,py+5]));
  polygon(ctx,'#c7c4b4',cap);
  ctx.save();
  ctx.clip();
  flags(ctx,x-58,y-37,116,28,sand,0);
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

export function drawPlaza(ctx) {
  base(ctx,lowerCourt,sand);
  base(ctx,mainCourt,pale);
  base(ctx,upperCourt,slate);
  avenue(ctx,courtAxis-88,1130,176,205);
  avenue(ctx,courtAxis-103,795,206,335);
  const {bottom,width}=citadelFlights.at(-1),approachWidth=width+citadelStairCheek*2;
  avenue(ctx,courtAxis-approachWidth/2,bottom,approachWidth,upperCourt.y+upperCourt.h-bottom);
  inlaidPath(ctx,873,1108,144,1063);
  inlaidPath(ctx,1185,1296,119);
  drawCitadelGround(ctx);
  gardens.forEach((bed,i)=>plantingBed(ctx,bed,i));
  ritualPonds.forEach((pond,i)=>carvedBasin(ctx,pond,i));
  foundation(ctx,{x:ritualTablet.x-18,y:ritualTablet.y-9,w:36,h:14});
  for(const footing of bellFootings) foundation(ctx,footing);
  for(const gallery of galleries) foundation(ctx,{x:gallery.x-3,y:gallery.y+19,w:gallery.w+6,h:37});
  for(const pavilion of gatePavilions) pavilionMasonry(ctx,pavilion);
  for(const wall of courtWalls) revetment(ctx,wall);
  for(const rail of courtRails) stoneRail(ctx,rail);
  skywalkTerrace(ctx);
  arena(ctx);
}
