import {detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {swordPlaza} from './island-layout.js';

/* Vấn Kiếm Phong: bệ điện, tiền sân, sân tròn khảm huy hiệu kiếm, hào sen có lan can, kênh tràn ra vách. */

const hash=(x,y)=>{let h=(x*374761393+y*668265263)|0;h=(h^(h>>>13))*1274126177|0;return((h^(h>>>16))>>>0)/4294967296;};
const vnoise=(x,y)=>{
  const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
  const a=hash(xi,yi),b=hash(xi+1,yi),c=hash(xi,yi+1),d=hash(xi+1,yi+1);
  return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;
};
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const tint=(c,k)=>c.map(v=>v+k);

const S={
  tiles:['#cbc7b6','#d4d0bf','#c1bdac','#cfcbb9','#c6c2b0'].map(rgb),
  warm:['#d8cfb6','#dfd6bd','#cfc6ad','#d6ccb2'].map(rgb),
  ring:['#b9b6a7','#c4c1b1','#adab9d'].map(rgb),
  mortar:rgb('#8f8c7f'), joint:rgb('#77766c'),
  copeTop:rgb('#ece8d8'), cope:rgb('#d1cdbc'), copeFace:rgb('#a29f90'), copeDark:rgb('#5f625b'),
  granite:['#8e958f','#9aa09a','#858c87'].map(rgb),
  gold:rgb('#c9a75a'), goldLight:rgb('#ead08a'),
  deep:rgb('#1f5a5e'), shallow:rgb('#4f978d'), sheen:rgb('#9fd3c4')
};

const {x:CX,y:CY,disk,coping,water,rim,terrace,stair,walkways,channels,moatTop}=swordPlaza;
const inWalk=(x,y,p=0)=>walkways.some(w=>x>w.x-p&&x<w.x+w.w+p&&y>w.y-p&&y<w.y+w.h+p);
const walkDist=(x,y)=>Math.min(...walkways.map(w=>Math.hypot(Math.max(w.x-x,0,x-w.x-w.w),Math.max(w.y-y,0,y-w.y-w.h))));
const radial=(x,y,e)=>Math.hypot((x-CX)/e.rx,(y-CY)/e.ry);
// khoảng cách (px) gần đúng tới mép một ellipse
const toEdge=(x,y,e)=>{const d=Math.hypot(x-CX,y-CY)||.001,n=radial(x,y,e);return d*(1/n-1);};

function brick(px,py,ox,oy,w,h,palette,seed) {
  const row=Math.floor((py-oy)/h), ly=py-oy-row*h, shift=(row&1)*w/2;
  const col=Math.floor((px-ox+shift)/w), lx=px-ox+shift-col*w;
  if(lx>=w-1||ly>=h-1) return S.mortar.slice();
  let c=palette[Math.floor(hash(col+seed,row)*palette.length)].slice();
  if(ly<1) c=tint(c,16); else if(ly>=h-2) c=tint(c,-16); else if(lx>=w-2) c=tint(c,-9); else if(lx<1) c=tint(c,8);
  if(hash(col*3+seed,row*7)<.07 && Math.abs(lx-8-hash(col,row+3)*(w-18)-ly*.7)<.7) c=tint(c,-26);   // vết nứt
  if(hash(col*5,row*11+seed)<.06 && ly>h-6) c=mix(c,rgb('#7d9468'),.55);                              // rêu chân gạch
  return c;
}

function waterColor(px,py,bank,depthScale=22) {
  const t=Math.min(1,Math.max(0,bank/depthScale)), d=t*t*(3-2*t), n=vnoise(px*.05,py*.08);
  let c=mix(S.shallow,S.deep,d);
  c=tint(c,-n*12);
  const sheen=Math.sin((px*.5-py*1.2)*.075+n*5)*.5+.5;
  c=mix(c,S.sheen,sheen*.10);
  if(Math.sin(Math.hypot((px-CX)/water.rx,(py-CY)*1.7/water.ry)*70+vnoise(px*.12,py*.2)*6)>.94) c=tint(c,16);
  if(hash(Math.floor(px),Math.floor(py))>.994) c=tint(c,70);
  return c;
}

/* Toàn bộ mặt bằng vẽ theo từng điểm ảnh: một hệ đá, một lưới mạch, nước khoét vào nền. */
function paintComplex(ctx) {
  const left=terrace.x-30, top=terrace.y-4, right=CX+rim.rx+14, bottom=Math.max(CY+rim.ry+22,...channels.map(ch=>ch.bottom+2));
  const w=Math.ceil(right-left), h=Math.ceil(bottom-top);
  const art=typeof document!=='undefined'?document.createElement('canvas'):new OffscreenCanvas(w,h);
  art.width=w; art.height=h;
  const g=art.getContext('2d'), img=g.createImageData(w,h), d=img.data;
  for(let j=0;j<h;j++) for(let i=0;i<w;i++) {
    const px=left+i+.5, py=top+j+.5, n=vnoise(px*.06,py*.09);
    const rRim=radial(px,py,rim), rWater=radial(px,py,water), rCope=radial(px,py,coping), rDisk=radial(px,py,disk);
    const inTerrace=px>=terrace.x && px<=terrace.x+terrace.w && py>=terrace.y && py<moatTop;
    const walk=inWalk(px,py);
    let c=null;
    let channel=channels.find(ch=>Math.abs(px-ch.x-Math.sin((py-ch.top)*.06)*3)<ch.w/2+4 && py>ch.top-4 && py<ch.bottom);
    if(inTerrace && py<terrace.bottom) {
      // bệ điện: mặt trên + mặt đứng
      if(py>=terrace.face) {
        const ly=py-terrace.face, bx=Math.floor((px-terrace.x)/38);
        c=S.granite[Math.floor(hash(bx,3)*3)].slice();
        if(ly<2) c=S.copeTop.slice(); else if(ly<3) c=S.copeDark.slice(); else if(ly>11) c=tint(c,-30);
        if(((px-terrace.x)%38)<1) c=tint(c,-24);
        if(hash(bx,9)<.3 && ly>8) c=mix(c,rgb('#6f8a62'),.45);
      } else {
        const e=Math.min(px-terrace.x,terrace.x+terrace.w-px,py-terrace.y);
        c=e<3?S.copeTop.slice():e<6?S.cope.slice():brick(px,py,terrace.x,terrace.y,48,16,S.warm,11);
      }
    } else if(channel && rRim>.97 && py>channel.top) {
      // kênh dẫn nước lát đá phẳng mặt cỏ, rêu hai bên, nước chảy về phía vách
      const bend=Math.sin((py-channel.top)*.06)*3, off=Math.abs(px-channel.x-bend), half=channel.w/2;
      if(off<half-3) {
        c=mix(waterColor(px,py,2+(half-3-off)*1.2,10),S.sheen,.18);
        if(Math.sin(py*.5-px*.25+off*.8)>.78) c=mix(c,rgb('#e6f6f2'),.55);
        if(hash(Math.floor(px/3),Math.floor(py/4))<.05) c=rgb('#8e9a90');
      } else if(off<half-1.5) c=rgb('#4d6a60');
      else if(off<half+1) c=S.copeTop.slice();
      else { c=S.cope.slice(); if(Math.floor(py/9)%2) c=tint(c,-8); if(hash(Math.floor(py/9),Math.floor(px))<.25) c=mix(c,rgb('#6f8f5f'),.6); }
      if(rRim>=.985 && rRim<1.06) c=off<half-3?tint(c,-38):tint(S.copeFace,-10);            // cống chui dưới vành
    } else if(rRim<=1 || inTerrace || walk) {
      if(walk && rCope>1) {
        // lối qua hào: gạch xếp theo hướng lối, mép đá hai bên
        const wk=walkways.find(wv=>px>wv.x&&px<wv.x+wv.w&&py>wv.y&&py<wv.y+wv.h);
        const vertical=wk.h>wk.w;
        const e=vertical?Math.min(px-wk.x,wk.x+wk.w-px):Math.min(py-wk.y,wk.y+wk.h-py);
        if(e<2) c=S.copeDark.slice(); else if(e<5) c=S.copeTop.slice(); else if(e<7) c=S.cope.slice();
        else c=vertical?brick(py,px,wk.y,wk.x,34,14,S.tiles,5):brick(px,py,wk.x,wk.y,34,14,S.tiles,7);
      } else if(rCope>1 && rWater<1 && py>=moatTop) {
        // nước hào
        const bank=Math.min(toEdge(px,py,water),-toEdge(px,py,coping),walkDist(px,py),py-moatTop);
        if(bank<2.5) c=rgb('#24443f');
        else if(bank<4) c=mix(S.shallow,S.sheen,.35);
        else c=waterColor(px,py,bank-4);
        if(bank<9 && py>CY && toEdge(px,py,water)>bank-1) c=tint(c,-10);                    // bóng thành phía nam
      } else if(rWater>=1 && py>=moatTop-1) {
        // vành ngoài: mặt đá rộng, mạch tỏa tròn
        const e=toEdge(px,py,rim), inner=-toEdge(px,py,water);
        const ang=Math.atan2((py-CY)/rim.ry,(px-CX)/rim.rx), seg=ang*rim.rx/20;
        c=S.ring[Math.floor(hash(Math.floor(seg),2)*3)].slice();
        if(inner<2) c=S.copeTop.slice(); else if(e<2) c=S.copeDark.slice(); else if(e<4) c=S.copeTop.slice();
        if(Math.abs(seg-Math.round(seg))<.06) c=tint(c,-26);
      } else if(rDisk>1 && rCope<=1) {
        // gờ trong sát nước
        const e=-toEdge(px,py,coping);
        c=e<2?S.copeDark.slice():e<4.5?S.copeTop.slice():S.cope.slice();
        const seg=Math.atan2((py-CY)/coping.ry,(px-CX)/coping.rx)*coping.rx/16;
        if(Math.abs(seg-Math.round(seg))<.07) c=tint(c,-22);
      } else if(rDisk<=1) {
        // sân tròn: các vòng đá đồng tâm, mạch tỏa tia; vành ngoài đá xám có chỉ đồng
        const bands=[.30,.45,.60,.74,.88,1.0];
        const b=bands.findIndex(v=>rDisk<v);
        const ang=Math.atan2((py-CY)/disk.ry,(px-CX)/disk.rx);
        const r0=b?bands[b-1]:0, r1=bands[b], mid=(r0+r1)/2;
        const count=Math.max(8,Math.round(2*Math.PI*mid*disk.rx/(b===5?24:30)));
        const s=(ang/(2*Math.PI)+1)*count+(b&1)*.5, seg=Math.floor(s), fr=s-seg;
        const pal=b===5?S.granite:S.tiles;
        c=pal[Math.floor(hash(seg,b*13)*pal.length)].slice();
        const tr=(rDisk-r0)/(r1-r0);
        if(tr<.07) c=tint(S.joint,0); else if(fr<.03) c=tint(c,-24); else if(tr<.16) c=tint(c,12);
        if(b===5 && tr>.46 && tr<.56) c=S.gold.slice();
        if(b===5 && tr>.56 && tr<.62) c=rgb('#8a744a');
        if(b<5 && hash(seg*7,b)<.08 && Math.abs(fr-.5-(tr-.5)*.4)<.03) c=tint(c,-22);
        c=tint(c,(n-.5)*8);
      } else {
        // tiền sân giữa bệ điện và hào
        c=brick(px,py,terrace.x,terrace.y,48,16,S.tiles,3);
        const e=Math.min(px-terrace.x,terrace.x+terrace.w-px);
        if(e<3) c=S.copeTop.slice(); else if(e<6) c=S.cope.slice();
      }
    } else if(rRim<1.075 && py>CY-rim.ry*.2) {
      // mặt đứng tường vành (nhìn thấy phía nam), rồi bóng đổ xuống cỏ
      const e=toEdge(px,py,{rx:rim.rx*1.075,ry:rim.ry*1.075});
      if(py>CY) {
        const k=Math.floor(Math.atan2(py-CY,px-CX)*rim.rx/22);
        c=S.granite[Math.floor(hash(k,5)*3)].slice();
        c=tint(c,-(1-Math.min(1,e/10))*0-((py-CY)/rim.ry)*6);
        if(Math.abs(Math.atan2(py-CY,px-CX)*rim.rx/22-k)<.07) c=tint(c,-28);
        if(e<2) c=tint(c,-34);
        if(hash(k,1)<.35 && e<5) c=mix(c,rgb('#6c8a5c'),.5);
      }
    }
    if(!c) continue;
    const p=(j*w+i)*4;
    d[p]=Math.max(0,Math.min(255,c[0]));d[p+1]=Math.max(0,Math.min(255,c[1]));d[p+2]=Math.max(0,Math.min(255,c[2]));d[p+3]=255;
  }
  g.putImageData(img,0,0);
  ctx.save();
  ctx.fillStyle='#22383038';
  ctx.beginPath();ctx.ellipse(CX+4,CY+14,rim.rx*1.08,rim.ry*1.08,0,0,Math.PI*2);ctx.fill();
  ctx.restore();
  ctx.drawImage(art,left,top);
}

/* Huy hiệu kiếm khảm giữa sân. */
function emblem(ctx) {
  const rx=disk.rx*.30, ry=disk.ry*.30;
  ellipse(ctx,'#5d6a6a',CX,CY+1,rx,ry);
  ellipse(ctx,'#3f5355',CX,CY,rx-2,ry-2);
  ellipse(ctx,'#c9a75a',CX,CY,rx-5,ry-4);
  ellipse(ctx,'#2f4648',CX,CY,rx-7,ry-6);
  ellipse(ctx,'#3d5a5a',CX,CY-1,rx-12,ry-10);
  // tám quẻ
  for(let k=0;k<8;k++) {
    const a=k*Math.PI/4, px=CX+Math.cos(a)*(rx-16), py=CY+Math.sin(a)*(ry-13);
    for(let l=0;l<3;l++) {
      const broken=((k>>l)&1)===1, y=py-3+l*3;
      if(broken){pixel(ctx,px-5,y,4,1,'#d9bd72');pixel(ctx,px+1,y,4,1,'#d9bd72');}
      else pixel(ctx,px-5,y,10,1,'#d9bd72');
    }
  }
  // thanh kiếm
  polygon(ctx,'#e9d18a',[[CX,CY-ry+12],[CX+3,CY-ry+18],[CX+2,CY+ry-20],[CX,CY+ry-15],[CX-2,CY+ry-20],[CX-3,CY-ry+18]]);
  detailLine(ctx,CX,CY-ry+14,CX,CY+ry-18,'#fff3c8');
  polygon(ctx,'#b88f45',[[CX-12,CY+ry-22],[CX+12,CY+ry-22],[CX+9,CY+ry-19],[CX-9,CY+ry-19]]);
  pixel(ctx,CX-1,CY+ry-19,3,6,'#8a6a3a');
  ellipse(ctx,'#e9d18a',CX,CY+ry-12,3,2);
  // mây cuộn hai bên
  for(const s of [-1,1]) {
    for(const [ox,oy,r] of [[14,-4,4],[20,-1,3],[17,3,3]]) {
      ellipse(ctx,'#c9a75a',CX+s*ox,CY+oy,r,r*.7);
      ellipse(ctx,'#2f4648',CX+s*ox,CY+oy,r-1.4,r*.7-1);
    }
  }
}

function lily(ctx,x,y,r,flower,random) {
  ellipse(ctx,'#173c3a',x+1,y+1.6,r,r*.55);
  ellipse(ctx,'#2f7a57',x,y,r,r*.55);
  ellipse(ctx,'#4ea06b',x-r*.18,y-r*.12,r*.66,r*.34);
  polygon(ctx,'#2a6a6a',[[x,y],[x+r*1.05,y-r*.22],[x+r*1.05,y+r*.12]]);
  detailLine(ctx,x-r*.6,y,x-r*.1,y-r*.2,'#76c08a');
  if(flower) {
    const pink=random()<.6;
    const [a,b,core]=pink?['#f3b8cf','#fde4ee','#f4d27a']:['#f4f1ea','#ffffff','#f2d57a'];
    polygon(ctx,a,[[x-4,y-1],[x-2,y-6],[x,y-3],[x+2,y-6],[x+4,y-1],[x,y+1]]);
    polygon(ctx,b,[[x-2,y-2],[x,y-7],[x+2,y-2],[x,y]]);
    pixel(ctx,x-1,y-3,2,1,core);
  }
}

function moatPlants(ctx) {
  const random=randomFrom(26101);
  for(let k=0;k<46;k++) {
    const a=random()*Math.PI*2, r=.6+random()*.32;
    const ex=CX+Math.cos(a)*(coping.rx+(water.rx-coping.rx)*r), ey=CY+Math.sin(a)*(coping.ry+(water.ry-coping.ry)*r);
    if(ey<moatTop+8 || walkDist(ex,ey)<12) continue;
    const cluster=1+Math.floor(random()*3);
    for(let c=0;c<cluster;c++) lily(ctx,ex+(random()-.5)*14,ey+(random()-.5)*5,4+random()*3,c===0&&random()<.45,random);
  }
  // cỏ nước, lau sậy ở góc hào sát bệ
  for(const sx of [-1,1]) for(let k=0;k<9;k++) {
    const x=CX+sx*(118+k*4.2), y=moatTop+6+(k%3)*3;
    for(let b=0;b<3;b++) detailLine(ctx,x+b,y+4,x+b+sx*(b-1),y-6-b*2,b%2?'#5f8f5c':'#7fae6e');
  }
}

/* Lan can đá: trụ có mũ, tay vịn trên, chấn song nhỏ; có chiều cao để nổi khối. */
function balustrade(ctx,points,{gapAt=()=>false,posts=22,height=9}={}) {
  const seg=[];
  for(let i=0;i<points.length-1;i++) seg.push([points[i],points[i+1]]);
  let run=0;
  for(const [[ax,ay],[bx,by]] of seg) {
    const mx=(ax+bx)/2,my=(ay+by)/2;
    if(gapAt(mx,my)) continue;
    // bóng + chân + tay vịn
    detailLine(ctx,ax+1,ay+2,bx+1,by+2,'#3a463f70');
    detailLine(ctx,ax,ay,bx,by,'#9c998b');
    detailLine(ctx,ax,ay-height+1,bx,by-height+1,'#8f8c7f');
    detailLine(ctx,ax,ay-height,bx,by-height,'#f1ede0');
    const len=Math.hypot(bx-ax,by-ay);
    for(let t=0;t<len;t+=4) {
      const px=ax+(bx-ax)*t/len,py=ay+(by-ay)*t/len;
      pixel(ctx,px,py-height+2,1,height-3,'#c8c4b4');
      pixel(ctx,px+1,py-height+2,1,height-3,'#8f8c80');
    }
    run+=len;
    if(run>=posts) {
      run=0;
      pixel(ctx,bx-2,by-height-3,5,height+4,'#a29f91');
      pixel(ctx,bx-2,by-height-3,3,height+3,'#e4e0d0');
      pixel(ctx,bx-3,by-height-5,7,3,'#f3efe2');
      pixel(ctx,bx-3,by-height-3,7,1,'#8c897c');
      pixel(ctx,bx-1,by-height-7,3,2,'#d9bd72');
    }
  }
}

function ellipsePoints(e,from,to,step=.05) {
  const pts=[];
  for(let a=from;a<=to+1e-6;a+=step) pts.push([CX+Math.cos(a)*e.rx,CY+Math.sin(a)*e.ry]);
  return pts;
}

function rails(ctx) {
  const outer={rx:rim.rx-5,ry:rim.ry-4};
  const lift=Math.abs(Math.asin(Math.max(-1,(moatTop-CY)/outer.ry)));
  const gap=(x,y)=>inWalk(x,y,4);
  // hai cung phía bắc (từ mép bệ xuống ngang tâm) trước, rồi nửa nam
  balustrade(ctx,ellipsePoints(outer,Math.PI,Math.PI+lift,.02).reverse(),{gapAt:gap});
  balustrade(ctx,ellipsePoints(outer,Math.PI*2-lift,Math.PI*2,.02),{gapAt:gap});
  balustrade(ctx,ellipsePoints(outer,0,Math.PI,.02),{gapAt:gap});
  // lan can mép trong, chỉ nửa nam để sân vẫn thoáng
  const inner={rx:coping.rx-3,ry:coping.ry-2};
  balustrade(ctx,ellipsePoints(inner,.18,Math.PI-.18,.025),{gapAt:(x,y)=>inWalk(x,y,6),height:7,posts:26});
  // hai bên các lối qua hào
  for(const wk of walkways) {
    const vertical=wk.h>wk.w;
    const span=vertical?[[wk.x+2,wk.y],[wk.x+2,wk.y+wk.h]]:[[wk.x,wk.y+3],[wk.x+wk.w,wk.y+3]];
    const span2=vertical?[[wk.x+wk.w-2,wk.y],[wk.x+wk.w-2,wk.y+wk.h]]:[[wk.x,wk.y+wk.h-2],[wk.x+wk.w,wk.y+wk.h-2]];
    for(const [a,b] of [span,span2]) {
      const pts=[];
      for(let t=0;t<=1.0001;t+=1/8) pts.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);
      balustrade(ctx,pts.filter(([x,y])=>{const r1=radial(x,y,coping),r2=radial(x,y,{rx:rim.rx-6,ry:rim.ry-5});return r1>1.02&&r2<.99;}),{posts:20,height:8});
    }
  }
  // lan can mép bệ điện, chừa bậc thang
  const ty=terrace.face;
  const front=[];
  for(let x=terrace.x+4;x<=terrace.x+terrace.w-4;x+=8) front.push([x,ty]);
  balustrade(ctx,front,{gapAt:x=>Math.abs(x-stair.x)<stair.w/2+6,posts:30,height:10});
}

function terraceDetails(ctx) {
  // bậc đá nối bệ điện với tiền sân hai bên mép bệ
  const random=randomFrom(8817);
  for(const sx of [terrace.x+20,terrace.x+terrace.w-20]) {
    ellipse(ctx,'#2f3f3866',sx+2,terrace.bottom+4,14,4);
    // lư hương đá
    polygon(ctx,'#6d6a5f',[[sx-9,terrace.bottom-4],[sx+9,terrace.bottom-4],[sx+7,terrace.bottom+2],[sx-7,terrace.bottom+2]]);
    polygon(ctx,'#b9b5a4',[[sx-10,terrace.bottom-8],[sx+10,terrace.bottom-8],[sx+9,terrace.bottom-4],[sx-9,terrace.bottom-4]]);
    ellipse(ctx,'#3c3a34',sx,terrace.bottom-8,8,2);
    for(let k=0;k<3;k++) pixel(ctx,sx-3+k*3,terrace.bottom-16-random()*4,1,6,'#e6dfcf55');
  }
}

/* Bụi cây tròn và hoa quanh chân vành sân, chừa các lối và kênh. */
function shrubs(ctx) {
  const random=randomFrom(99101), out={rx:rim.rx+20,ry:rim.ry+15};
  for(let a=-.55;a<Math.PI+.55;a+=.17) {
    const x=CX+Math.cos(a)*out.rx+(random()-.5)*6, y=CY+Math.sin(a)*out.ry+(random()-.5)*4;
    if(y<moatTop+16 || inWalk(x,y,22) || channels.some(ch=>Math.abs(x-ch.x)<24)) continue;
    const r=6+random()*4, leaf=random()<.5?['#24493a','#356b4c','#4f8a5f','#79b07a']:['#2a4a3c','#3d6b52','#5a8c66','#8cbc86'];
    ellipse(ctx,'#1c33295a',x+2,y+r*.5,r+2,r*.5);
    ellipse(ctx,leaf[0],x,y,r,r*.78);
    ellipse(ctx,leaf[1],x-1,y-1.5,r*.86,r*.64);
    ellipse(ctx,leaf[2],x-r*.25,y-r*.35,r*.52,r*.38);
    pixel(ctx,x-r*.45,y-r*.5,2,1,leaf[3]);
    if(random()<.55) for(let f=0;f<4;f++) {
      const fx=x+(random()-.5)*r*1.3, fy=y-r*.3+(random()-.5)*r*.7, p=random()<.5?'#f2b8c8':'#f6eed2';
      pixel(ctx,fx-1,fy,3,1,p); pixel(ctx,fx,fy-1,1,3,p); pixel(ctx,fx,fy,1,1,'#f2d06a');
    }
  }
}

export function drawVanKiemPlaza(ctx) {
  shrubs(ctx);
  paintComplex(ctx);
  moatPlants(ctx);
  emblem(ctx);
  terraceDetails(ctx);
  rails(ctx);
}

/* Mép vách phía nam: cỏ rủ, dây leo, vệt đá ướt sau thác. */
export function drawVanKiemCliffLip(ctx,land) {
  const random=randomFrom(31337);
  for(let x=330;x<1130;x+=2) {
    let y=900; while(land.marginAt(x,y)>0 && y<1300) y++;
    if(y>=1300 || land.marginAt(x,y-30)<=0) continue;
    // mép cỏ rủ
    if(random()<.7) pixel(ctx,x,y-1,2,2+random()*3,random()<.5?'#4f7a56':'#3d6448');
    if(random()<.08) {
      const len=10+random()*26;
      for(let k=0;k<len;k+=2) pixel(ctx,x+Math.sin(k*.4+x)*1.5,y+k,1,2,k%4?'#3f6a4a':'#5f8f5c');
      pixel(ctx,x-1+Math.sin(len*.4+x)*1.5,y+len,3,2,'#7fae6e');
    }
  }
  for(const ch of channels) {
    // đá ướt sẫm màu phía sau dòng thác
    for(let k=0;k<140;k+=2) {
      const wdt=ch.w+8+k*.08;
      pixel(ctx,ch.x-wdt/2,ch.bottom+k,wdt,2,`rgba(24,40,44,${.55-k/320})`);
    }
  }
}

/* Thác nước động: vẽ mỗi khung hình. */
export function drawWaterfall(ctx,{x,y,w,length},time) {
  const top=y-2;
  // lớp nước dày phía sau
  for(let k=0;k<length;k+=2) {
    const spread=w+6+k*.16, a=Math.max(0,.5-k/length*.5);
    pixel(ctx,x-spread/2,top+k,spread,2,`rgba(120,176,186,${a})`);
  }
  // dòng nước
  for(let k=0;k<length;k++) {
    const spread=w+k*.12, fade=Math.max(0,1-k/length);
    const py=top+k, wl=Math.sin(k*.21+time*5)*1.4, wr=Math.sin(k*.17-time*4.3+1)*1.4;
    const a=.85*fade+.05;
    pixel(ctx,x-spread/2+wl,py,spread-wl+wr,1,`rgba(170,214,220,${a*.85})`);
    pixel(ctx,x-spread/2+wl,py,2,1,`rgba(84,134,142,${a})`);
    pixel(ctx,x+spread/2+wr-2,py,2,1,`rgba(84,134,142,${a})`);
    if((k+Math.floor(time*40))%9===0) pixel(ctx,x-spread/2+wl+3,py,spread-6,1,`rgba(255,255,255,${a*.35})`);
  }
  // vệt chảy xuống theo thời gian
  for(let s=0;s<9;s++) {
    const off=((time*90+s*37)%length);
    const sx=x-w/2+3+((s*7)%(w-6))+off*.02*(s%2?1:-1);
    const len=10+(s%3)*7;
    pixel(ctx,sx,top+off,1,len,`rgba(255,255,255,${.55*(1-off/length)})`);
  }
  // bọt ở mép đổ
  for(let k=0;k<6;k++) {
    const fx=x-w/2+k*(w/5)+Math.sin(time*6+k)*1.5;
    ellipse(ctx,'#f2fbfaee',fx,top+1,3.2,1.6);
  }
  // sương ở chân thác hòa vào biển mây
  for(let k=0;k<7;k++) {
    const t=(time*.35+k/7)%1;
    const r=8+t*22, mx=x+Math.sin(k*2.1+time*.6)*10*t, my=top+length-6-t*14;
    ctx.fillStyle=`rgba(236,244,244,${.32*(1-t)})`;
    ctx.beginPath();ctx.ellipse(mx,my,r,r*.55,0,0,Math.PI*2);ctx.fill();
  }
}

/* Cá chép bơi vòng trong hào. */
export function drawKoi(ctx,{phase,speed,orbit,color},time) {
  const a=phase+time*speed;
  const rx=coping.rx+(water.rx-coping.rx)*orbit, ry=coping.ry+(water.ry-coping.ry)*orbit;
  const x=CX+Math.cos(a)*rx, y=CY+Math.sin(a)*ry;
  if(y<moatTop+6 || inWalk(x,y,6)) return;
  const dx=-Math.sin(a)*rx*Math.sign(speed), dy=Math.cos(a)*ry*Math.sign(speed), L=Math.hypot(dx,dy), ux=dx/L, uy=dy/L;
  const wag=Math.sin(time*9+phase)*1.2;
  ellipse(ctx,'#12343366',x+1,y+2,5,2);
  for(let k=0;k<6;k++) {
    const px=x-ux*k*1.6+(-uy)*wag*k*.12, py=y-uy*k*1.6+ux*wag*k*.12;
    pixel(ctx,px-1,py-1,k<4?3:2,k<4?2:1,k===1&&color==='kohaku'?'#f4f0e6':color==='gold'?'#f0b54a':'#e86a3a');
  }
  const tx=x-ux*10+(-uy)*wag, ty=y-uy*10+ux*wag;
  pixel(ctx,tx-1,ty-1,3,2,color==='gold'?'#f7d27a':'#f5a07a');
  pixel(ctx,x+ux*2-1,y+uy*2-1,2,1,'#fbe9d6');
}
