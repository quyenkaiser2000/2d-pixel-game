import {detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {swordPlaza,swordPondAt} from './island-layout.js';

/* Vấn Kiếm Phong dựng lại theo ảnh mẫu:
   bệ điện cao phía bắc → nền vuông nâng cao có lan can → sân tròn giữa → bốn hồ sen bốn góc
   → bốn lối chữ thập → tường nam có vòi rồng xả nước → suối nhỏ → thác đổ xuống biển mây. */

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
  tiles:['#d2cebd','#dbd7c6','#c8c4b3','#d6d2c0','#cdc9b7'].map(rgb),
  warm:['#ddd3b8','#e4dabf','#d3c9ae','#dad0b4'].map(rgb),
  granite:['#9da39c','#a8aea6','#939a94','#a2a8a0'].map(rgb),
  wall:['#8c938d','#979e97','#838a85','#909790'].map(rgb),
  mortar:rgb('#8f8c7f'), joint:rgb('#7b7a70'),
  copeTop:rgb('#f0ecdc'), cope:rgb('#d6d2c1'), copeDark:rgb('#5c605a'),
  gold:rgb('#c9a75a'), goldDark:rgb('#8a744a'),
  deep:rgb('#1d585c'), shallow:rgb('#55a093'), sheen:rgb('#a6dccb'), moss:rgb('#6f8f5f')
};

const {x:CX,y:CY,plaza,coping,platform:PL,plinth:PN,arms,openings,spouts}=swordPlaza;
const PR=PL.x+PL.w, PB=PL.y+PL.h;
const inRect=(x,y,r,p=0)=>x>r.x-p&&x<r.x+r.w+p&&y>r.y-p&&y<r.y+r.h+p;
const rectDist=(x,y,r)=>Math.hypot(Math.max(r.x-x,0,x-r.x-r.w),Math.max(r.y-y,0,y-r.y-r.h));
const radial=(x,y,e)=>Math.hypot((x-CX)/e.rx,(y-CY)/e.ry);
const toEdge=(x,y,e)=>{const d=Math.hypot(x-CX,y-CY)||.001,n=radial(x,y,e);return d*(1/n-1);};

function brick(px,py,ox,oy,w,h,palette,seed) {
  const row=Math.floor((py-oy)/h), ly=py-oy-row*h, shift=(row&1)*w/2;
  const col=Math.floor((px-ox+shift)/w), lx=px-ox+shift-col*w;
  if(lx>=w-1||ly>=h-1) return S.mortar.slice();
  let c=palette[Math.floor(hash(col+seed,row)*palette.length)].slice();
  if(ly<1) c=tint(c,15); else if(ly>=h-2) c=tint(c,-15); else if(lx>=w-2) c=tint(c,-8); else if(lx<1) c=tint(c,7);
  if(hash(col*3+seed,row*7)<.07 && Math.abs(lx-8-hash(col,row+3)*(w-18)-ly*.7)<.7) c=tint(c,-24);
  if(hash(col*5,row*11+seed)<.05 && ly>h-5) c=mix(c,S.moss,.5);
  return c;
}

function waterColor(px,py,bank,scale=20) {
  const t=Math.min(1,Math.max(0,bank/scale)), d=t*t*(3-2*t), n=vnoise(px*.05,py*.08);
  let c=mix(S.shallow,S.deep,d);
  c=tint(c,-n*12);
  const sheen=Math.sin((px*.5-py*1.2)*.075+n*5)*.5+.5;
  c=mix(c,S.sheen,sheen*.10);
  if(Math.sin(px*.09+py*.31+vnoise(px*.1,py*.2)*7)>.95) c=tint(c,14);
  if(hash(Math.floor(px),Math.floor(py))>.994) c=tint(c,70);
  return c;
}

/* Mọi bề mặt của quần thể vẽ theo điểm ảnh, cùng hệ đá, nước khoét vào nền. */
function paintComplex(ctx) {
  const left=PL.x-6, top=PN.y-4, right=PR+6, bottom=PB+46;
  const w=right-left, h=bottom-top;
  const art=typeof document!=='undefined'?document.createElement('canvas'):new OffscreenCanvas(w,h);
  art.width=w; art.height=h;
  const g=art.getContext('2d'), img=g.createImageData(w,h), d=img.data;
  for(let j=0;j<h;j++) for(let i=0;i<w;i++) {
    const px=left+i+.5, py=top+j+.5, n=vnoise(px*.06,py*.09);
    let c=null;
    const inPlinth=px>=PN.x && px<=PN.x+PN.w && py>=PN.y && py<PN.bottom;
    const inPlat=px>=PL.x && px<=PR && py>=PL.y && py<PB;
    if(inPlinth) {
      if(py>=PN.face) {
        const ly=py-PN.face, off=ly>9?19:0, bx=Math.floor((px-PN.x+off)/38);
        c=S.wall[Math.floor(hash(bx,ly>9?4:3)*4)].slice();
        if(ly<2) c=S.copeTop.slice(); else if(ly<3) c=S.copeDark.slice();
        else if(Math.abs(ly-9.5)<.6 || ((px-PN.x+off)%38)<1) c=tint(c,-26);
        if(ly>14) c=tint(c,-18);
        if(hash(bx,ly>9?7:8)<.25 && ly>12) c=mix(c,S.moss,.5);
      } else {
        const e=Math.min(px-PN.x,PN.x+PN.w-px,py-PN.y);
        c=e<2?S.copeDark.slice():e<4?S.copeTop.slice():e<7?S.cope.slice():brick(px,py,PN.x,PN.y,48,16,S.warm,11);
      }
    } else if(inPlat) {
      const edge=Math.min(px-PL.x,PR-px,PB-py,py-PL.y);
      const arm=arms.find(r=>inRect(px,py,r));
      const rP=radial(px,py,plaza), rC=radial(px,py,coping);
      if(edge<PL.inset && !arm) {
        const along=(px-PL.x)+(py-PL.y), seg=Math.floor(along/22);
        c=S.granite[Math.floor(hash(seg,2)*4)].slice();
        if(edge<2) c=S.copeDark.slice(); else if(edge<4) c=S.copeTop.slice(); else if(edge>PL.inset-2) c=S.copeTop.slice();
        else if(along%22<1) c=tint(c,-24);
      } else if(swordPondAt(px,py)) {
        const bank=Math.min(edge-PL.inset,-toEdge(px,py,coping),...arms.map(r=>rectDist(px,py,r)));
        if(bank<2) c=rgb('#2a463f');
        else if(bank<3.5) c=mix(S.shallow,S.sheen,.3);
        else c=waterColor(px,py,bank-3.5);
        if(bank<10 && (py-PL.y-PL.inset)<bank+1) c=tint(c,-12);
      } else if(rP<=1) {
        const bands=[.30,.44,.58,.71,.84,1.0];
        const b=bands.findIndex(v=>rP<v);
        const ang=Math.atan2((py-CY)/plaza.ry,(px-CX)/plaza.rx);
        const r0=b?bands[b-1]:0, r1=bands[b], mid=(r0+r1)/2;
        const count=Math.max(8,Math.round(2*Math.PI*mid*plaza.rx/(b===5?24:30)));
        const s=(ang/(2*Math.PI)+1)*count+(b&1)*.5, seg=Math.floor(s), fr=s-seg;
        const pal=b===5?S.granite:S.tiles;
        c=pal[Math.floor(hash(seg,b*13)*pal.length)].slice();
        const tr=(rP-r0)/(r1-r0);
        if(tr<.07) c=S.joint.slice(); else if(fr<.03) c=tint(c,-22); else if(tr<.16) c=tint(c,10);
        if(b===5 && tr>.40 && tr<.52) c=S.gold.slice();
        if(b===5 && tr>.52 && tr<.58) c=S.goldDark.slice();
        if(b===2 && tr>.44 && tr<.56) c=mix(c,S.gold,.55);
        if(b<5 && hash(seg*7,b)<.08 && Math.abs(fr-.5-(tr-.5)*.4)<.03) c=tint(c,-20);
        c=tint(c,(n-.5)*8);
      } else if(rC<=1 && !arm) {
        const e=-toEdge(px,py,coping);
        c=e<2?S.copeDark.slice():e<4?S.copeTop.slice():S.cope.slice();
        const seg=Math.atan2((py-CY)/coping.ry,(px-CX)/coping.rx)*coping.rx/16;
        if(Math.abs(seg-Math.round(seg))<.07) c=tint(c,-20);
      } else if(arm) {
        const vertical=arm.h>arm.w;
        const e=vertical?Math.min(px-arm.x,arm.x+arm.w-px):Math.min(py-arm.y,arm.y+arm.h-py);
        if(e<2) c=S.copeDark.slice(); else if(e<4) c=S.copeTop.slice(); else if(e<6) c=S.cope.slice();
        else c=vertical?brick(py,px,arm.y,arm.x,34,14,S.tiles,5):brick(px,py,arm.x,arm.y,34,14,S.tiles,7);
      } else c=brick(px,py,PL.x,PL.y,34,14,S.tiles,9);
    } else if(py>=PB && py<PB+44 && px>=PL.x && px<=PR) {
      const sx=openings.south;
      if(px>sx.x-4 && px<sx.x+sx.w+4) {
        const step=Math.floor((py-PB)/5), ly=(py-PB)%5;
        c=S.tiles[step%4].slice();
        if(ly<1) c=S.copeTop.slice(); else if(ly>3.5) c=tint(c,-34);
        if(px<sx.x+3 || px>sx.x+sx.w-3) {c=S.wall[Math.floor((py-PB)/9)%4].slice(); if((py-PB)%9<1) c=tint(c,-24); if(px<sx.x-1||px>sx.x+sx.w+1) c=tint(c,-16);}
      } else if(py<PB+20) {
        const ly=py-PB, row=ly<9?0:1, bx=Math.floor((px-PL.x+row*21)/42);
        c=S.wall[Math.floor(hash(bx,row+20)*4)].slice();
        if(Math.abs(ly-9)<.6 || ((px-PL.x+row*21)%42)<1) c=tint(c,-26);
        if(ly<1.5) c=tint(c,-30);
        c=tint(c,-ly*1.1);
        if(hash(bx,row+30)<.3 && ly>13) c=mix(c,S.moss,.55);
        if(spouts.some(sp=>Math.abs(px-sp.x)<4)) c=mix(c,rgb('#3f5a58'),.55);
      }
    }
    if(!c) continue;
    const p=(j*w+i)*4;
    d[p]=Math.max(0,Math.min(255,c[0]));d[p+1]=Math.max(0,Math.min(255,c[1]));d[p+2]=Math.max(0,Math.min(255,c[2]));d[p+3]=255;
  }
  g.putImageData(img,0,0);
  ctx.save();
  ctx.fillStyle='#1d322b40';
  ctx.fillRect(PL.x+6,PB+16,PL.w,14);
  ctx.fillRect(PR,PL.y+10,8,PL.h+20);
  ctx.restore();
  ctx.drawImage(art,left,top);
}

function emblem(ctx) {
  const rx=plaza.rx*.30, ry=plaza.ry*.30;
  ellipse(ctx,'#5d6a6a',CX,CY+1,rx,ry);
  ellipse(ctx,'#3f5355',CX,CY,rx-2,ry-2);
  ellipse(ctx,'#c9a75a',CX,CY,rx-5,ry-4);
  ellipse(ctx,'#2f4648',CX,CY,rx-7,ry-6);
  ellipse(ctx,'#3d5a5a',CX,CY-1,rx-13,ry-11);
  for(let k=0;k<8;k++) {
    const a=k*Math.PI/4, px=CX+Math.cos(a)*(rx-17), py=CY+Math.sin(a)*(ry-14);
    for(let l=0;l<3;l++) {
      const broken=((k>>l)&1)===1, y=py-3+l*3;
      if(broken){pixel(ctx,px-5,y,4,1,'#d9bd72');pixel(ctx,px+1,y,4,1,'#d9bd72');}
      else pixel(ctx,px-5,y,10,1,'#d9bd72');
    }
  }
  polygon(ctx,'#e9d18a',[[CX,CY-ry+12],[CX+3,CY-ry+18],[CX+2,CY+ry-20],[CX,CY+ry-15],[CX-2,CY+ry-20],[CX-3,CY-ry+18]]);
  detailLine(ctx,CX,CY-ry+14,CX,CY+ry-18,'#fff3c8');
  polygon(ctx,'#b88f45',[[CX-12,CY+ry-22],[CX+12,CY+ry-22],[CX+9,CY+ry-19],[CX-9,CY+ry-19]]);
  pixel(ctx,CX-1,CY+ry-19,3,6,'#8a6a3a');
  ellipse(ctx,'#e9d18a',CX,CY+ry-12,3,2);
  for(const s of [-1,1]) for(const [ox,oy,r] of [[15,-4,4],[21,-1,3],[18,3,3]]) {
    ellipse(ctx,'#c9a75a',CX+s*ox,CY+oy,r,r*.7);
    ellipse(ctx,'#2f4648',CX+s*ox,CY+oy,r-1.4,r*.7-1);
  }
  for(const [dx,dy] of [[0,-1],[1,0],[0,1],[-1,0]]) {
    const x=CX+dx*plaza.rx*.92, y=CY+dy*plaza.ry*.92;
    polygon(ctx,'#8a744a',[[x-7,y],[x,y-4],[x+7,y],[x,y+4]]);
    polygon(ctx,'#e3c77c',[[x-4,y],[x,y-2],[x+4,y],[x,y+2]]);
  }
}

export function drawPondLily(ctx,x,y,r,flower,random) {
  ellipse(ctx,'#173c3a',x+1,y+1.6,r,r*.55);
  ellipse(ctx,'#2f7a57',x,y,r,r*.55);
  ellipse(ctx,'#4ea06b',x-r*.18,y-r*.12,r*.66,r*.34);
  polygon(ctx,'#2a6a6a',[[x,y],[x+r*1.05,y-r*.22],[x+r*1.05,y+r*.12]]);
  detailLine(ctx,x-r*.6,y,x-r*.1,y-r*.2,'#76c08a');
  if(flower) {
    const pink=random()<.65;
    const [a,b,core]=pink?['#f1aac4','#fde4ee','#f4d27a']:['#f4f1ea','#ffffff','#f2d57a'];
    polygon(ctx,a,[[x-4,y-1],[x-2,y-6],[x,y-3],[x+2,y-6],[x+4,y-1],[x,y+1]]);
    polygon(ctx,b,[[x-2,y-2],[x,y-7],[x+2,y-2],[x,y]]);
    pixel(ctx,x-1,y-3,2,1,core);
  }
}

function pondPlants(ctx) {
  const random=randomFrom(26101);
  let placed=0;
  for(let k=0;k<1500 && placed<60;k++) {
    const x=PL.x+random()*PL.w, y=PL.y+random()*PL.h;
    if(!swordPondAt(x,y,-9)) continue;
    placed++;
    const cluster=1+Math.floor(random()*3);
    for(let c=0;c<cluster;c++) {
      const lx=x+(random()-.5)*16, ly=y+(random()-.5)*6;
      if(swordPondAt(lx,ly,-6)) drawPondLily(ctx,lx,ly,4+random()*3.4,c===0&&random()<.5,random);
    }
  }
  for(const [x,y,s] of [[PL.x+18,PL.y+20,1],[PR-18,PL.y+20,-1],[PL.x+18,PB-20,1],[PR-18,PB-20,-1]]) {
    for(let k=0;k<8;k++) {
      const bx=x+s*k*2.6, by=y+(k%3)*2;
      if(!swordPondAt(bx,by,-3)) continue;
      for(let b=0;b<3;b++) detailLine(ctx,bx+b,by+4,bx+b+s*(b-1),by-7-b*2,b%2?'#5f8f5c':'#86b474');
      if(k%4===0) pixel(ctx,bx,by-11,2,4,'#8a6b4a');
    }
  }
}

function balustrade(ctx,points,{gapAt=()=>false,posts=24,height=10}={}) {
  let run=posts;
  for(let i=0;i<points.length-1;i++) {
    const [ax,ay]=points[i],[bx,by]=points[i+1];
    if(gapAt((ax+bx)/2,(ay+by)/2)) {run=posts;continue;}
    const len=Math.hypot(bx-ax,by-ay);
    detailLine(ctx,ax+1,ay+2,bx+1,by+2,'#33403a60');
    detailLine(ctx,ax,ay,bx,by,'#9c998b');
    for(let t=0;t<len;t+=4) {
      const px=ax+(bx-ax)*t/len,py=ay+(by-ay)*t/len;
      pixel(ctx,px,py-height+2,1,height-3,'#ccc8b8');
      pixel(ctx,px+1,py-height+2,1,height-3,'#8f8c80');
    }
    detailLine(ctx,ax,ay-height+1,bx,by-height+1,'#8f8c7f');
    detailLine(ctx,ax,ay-height,bx,by-height,'#f3efe2');
    if(run>=posts) {
      run=0;
      pixel(ctx,ax-2,ay-height-3,5,height+4,'#a29f91');
      pixel(ctx,ax-2,ay-height-3,3,height+3,'#e6e2d2');
      pixel(ctx,ax-3,ay-height-5,7,3,'#f5f1e4');
      pixel(ctx,ax-3,ay-height-3,7,1,'#8c897c');
      pixel(ctx,ax-1,ay-height-7,3,2,'#d9bd72');
    }
    run+=len;
  }
}
const line=(ax,ay,bx,by,step=6)=>{
  const len=Math.hypot(bx-ax,by-ay), n=Math.max(1,Math.round(len/step)), pts=[];
  for(let k=0;k<=n;k++) pts.push([ax+(bx-ax)*k/n,ay+(by-ay)*k/n]);
  return pts;
};

function rails(ctx) {
  const e=openings.east, s=openings.south, inset=4;
  const sideGap=(x,y)=>y>e.y-2 && y<e.y+e.h+2;
  balustrade(ctx,line(PL.x+inset,PL.y+inset,PN.x,PL.y+inset));
  balustrade(ctx,line(PN.x+PN.w,PL.y+inset,PR-inset,PL.y+inset));
  balustrade(ctx,line(PN.x+4,PN.face,PN.x+PN.w-4,PN.face,8),{gapAt:x=>Math.abs(x-CX)<62,posts:32,height:11});
  const [north,south,west,east]=arms;
  for(const x of [north.x+2,north.x+north.w-2])
    balustrade(ctx,line(x,PL.y+PL.inset,x,north.y+north.h+20,6).filter(([px,py])=>radial(px,py,coping)>1.02),{posts:20,height:8});
  for(const r of [west,east]) {
    const from=r===west?r.x+PL.inset:r.x, to=r===west?r.x+r.w:r.x+r.w-PL.inset;
    for(const y of [r.y+3,r.y+r.h-2]) balustrade(ctx,line(from,y,to,y,6).filter(([x])=>radial(x,y,coping)>1.02),{posts:20,height:8});
  }
  for(const x of [south.x+2,south.x+south.w-2])
    balustrade(ctx,line(x,south.y-20,x,PB-PL.inset,6).filter(([px,py])=>radial(px,py,coping)>1.02),{posts:20,height:8});
  balustrade(ctx,line(PL.x+inset,PL.y+inset,PL.x+inset,PB-inset,6),{gapAt:sideGap});
  balustrade(ctx,line(PR-inset,PL.y+inset,PR-inset,PB-inset,6),{gapAt:sideGap});
  balustrade(ctx,line(PL.x+inset,PB-inset,PR-inset,PB-inset,6),{gapAt:x=>x>s.x-2&&x<s.x+s.w+2,posts:26});
}

/* Vòi đầu rồng trên tường nam, hồ hứng bờ đá, suối lượn ra mép vách. */
function spoutsAndStreams(ctx) {
  const random=randomFrom(7717);
  for(const sp of spouts) {
    const {pool}=sp;
    for(let y=pool.y;y<sp.edge;y+=1) {
      const x=sp.x+Math.sin((y-pool.y)*.07)*4, t=(y-pool.y)/(sp.edge-pool.y);
      pixel(ctx,x-8,y,16,1,'#4d6a58');
      pixel(ctx,x-6,y,12,1,'#3f7f78');
      pixel(ctx,x-4,y,8,1,'#5aa39a');
      if((y*7+Math.floor(x))%11<2) pixel(ctx,x-3+((y*3)%6),y,3,1,'#cdeee4');
      if(random()<.14) {const side=random()<.5?-1:1;ellipse(ctx,'#7f8a84',x+side*8,y,2.4,1.4);pixel(ctx,x+side*8-1,y-1,2,1,'#c2c9c1');}
      if(t>.9) pixel(ctx,x-6,y,12,1,'#e8f6f2aa');
    }
    for(let k=0;k<14;k++) {
      const a=k/14*Math.PI*2, bx=pool.x+Math.cos(a)*(pool.rx+3), by=pool.y+Math.sin(a)*(pool.ry+3);
      ellipse(ctx,'#4f5a54',bx+1,by+1.5,4.4,2.6);
      ellipse(ctx,['#8f9891','#a3aaa2','#858e88'][k%3],bx,by,4,2.4);
      pixel(ctx,bx-2,by-1.5,3,1,'#d1d6cd');
    }
    ellipse(ctx,'#2e5d5a',pool.x,pool.y,pool.rx,pool.ry);
    ellipse(ctx,'#4b958c',pool.x,pool.y-1,pool.rx-3,pool.ry-2.5);
    ellipse(ctx,'#e6f5f1aa',sp.x,pool.y-3,6,2.4);
  }
}

function dragonHeads(ctx) {
  for(const sp of spouts) {
    const y=sp.wall+4;
    polygon(ctx,'#5f665f',[[sp.x-7,y-2],[sp.x+7,y-2],[sp.x+5,y+7],[sp.x-5,y+7]]);
    polygon(ctx,'#b8b6a6',[[sp.x-6,y-3],[sp.x+6,y-3],[sp.x+4,y+4],[sp.x-4,y+4]]);
    pixel(ctx,sp.x-4,y-1,2,1,'#3a3e3a');pixel(ctx,sp.x+2,y-1,2,1,'#3a3e3a');
    pixel(ctx,sp.x-2,y+3,4,2,'#2b3532');
    pixel(ctx,sp.x-6,y-5,3,2,'#d9bd72');pixel(ctx,sp.x+3,y-5,3,2,'#d9bd72');
  }
}

function shrubs(ctx) {
  const random=randomFrom(99101);
  const spots=[];
  for(let x=PL.x-14;x<=PR+14;x+=19) spots.push([x,PB+32+random()*6]);
  for(let y=PL.y+20;y<=PB+10;y+=19) {spots.push([PL.x-16-random()*5,y]);spots.push([PR+16+random()*5,y]);}
  for(const [x,y] of spots) {
    if((y>openings.east.y-16 && y<openings.east.y+openings.east.h+16 && (x<PL.x||x>PR)) ||
       (Math.abs(x-CX)<70 && y>PB) || spouts.some(sp=>Math.abs(x-sp.x)<30 && y>PB)) continue;
    const r=6+random()*4, pink=random()<.28;
    const leaf=pink?['#2a4a3c','#3d6b52','#5a8c66','#8cbc86']:random()<.5?['#24493a','#356b4c','#4f8a5f','#79b07a']:['#2a4a3c','#3d6b52','#5a8c66','#8cbc86'];
    ellipse(ctx,'#1c33295a',x+2,y+r*.5,r+2,r*.5);
    ellipse(ctx,leaf[0],x,y,r,r*.78);
    ellipse(ctx,leaf[1],x-1,y-1.5,r*.86,r*.64);
    ellipse(ctx,leaf[2],x-r*.25,y-r*.35,r*.52,r*.38);
    pixel(ctx,x-r*.45,y-r*.5,2,1,leaf[3]);
    if(pink || random()<.4) for(let f=0;f<(pink?9:4);f++) {
      const fx=x+(random()-.5)*r*1.3, fy=y-r*.3+(random()-.5)*r*.7, p=pink?(random()<.5?'#f2a9c2':'#f8d3e0'):random()<.5?'#f2b8c8':'#f6eed2';
      pixel(ctx,fx-1,fy,3,1,p); pixel(ctx,fx,fy-1,1,3,p); pixel(ctx,fx,fy,1,1,'#f2d06a');
    }
  }
}

function plinthDetails(ctx) {
  for(const sx of [CX-110,CX+110]) {
    const y=PN.face-8;
    ellipse(ctx,'#2f3f3866',sx+2,y+5,12,4);
    polygon(ctx,'#5d4a32',[[sx-9,y-2],[sx+9,y-2],[sx+7,y+4],[sx-7,y+4]]);
    polygon(ctx,'#b08a4a',[[sx-10,y-6],[sx+10,y-6],[sx+9,y-2],[sx-9,y-2]]);
    ellipse(ctx,'#3c3324',sx,y-6,8,2);
    for(let k=0;k<3;k++) pixel(ctx,sx-3+k*3,y-14-k,1,7,'#e6dfcf55');
  }
}

export function drawVanKiemPlaza(ctx) {
  shrubs(ctx);
  spoutsAndStreams(ctx);
  paintComplex(ctx);
  pondPlants(ctx);
  emblem(ctx);
  plinthDetails(ctx);
  rails(ctx);
  dragonHeads(ctx);
}

export function drawVanKiemCliffLip(ctx,land) {
  const random=randomFrom(31337);
  for(let x=300;x<1140;x+=2) {
    let y=900; while(land.marginAt(x,y)>0 && y<1300) y++;
    if(y>=1300 || land.marginAt(x,y-30)<=0) continue;
    if(random()<.7) pixel(ctx,x,y-1,2,2+random()*3,random()<.5?'#4f7a56':'#3d6448');
    if(random()<.08) {
      const len=10+random()*26;
      for(let k=0;k<len;k+=2) pixel(ctx,x+Math.sin(k*.4+x)*1.5,y+k,1,2,k%4?'#3f6a4a':'#5f8f5c');
      pixel(ctx,x-1+Math.sin(len*.4+x)*1.5,y+len,3,2,'#7fae6e');
    }
  }
  for(const sp of spouts) {
    const x=sp.x+Math.sin((sp.edge-sp.pool.y)*.07)*4;
    for(let k=0;k<150;k+=2) {
      const wdt=22+k*.1;
      pixel(ctx,x-wdt/2,sp.edge+k,wdt,2,`rgba(24,40,44,${.5-k/320})`);
    }
  }
}

export function drawWaterfall(ctx,{x,y,w,length},time) {
  const top=y-2;
  for(let k=0;k<length;k+=2) {
    const spread=w+6+k*.16, a=Math.max(0,.5-k/length*.5);
    pixel(ctx,x-spread/2,top+k,spread,2,`rgba(120,176,186,${a})`);
  }
  for(let k=0;k<length;k++) {
    const spread=w+k*.12, fade=Math.max(0,1-k/length);
    const py=top+k, wl=Math.sin(k*.21+time*5)*1.4, wr=Math.sin(k*.17-time*4.3+1)*1.4;
    const a=.85*fade+.05;
    pixel(ctx,x-spread/2+wl,py,spread-wl+wr,1,`rgba(170,214,220,${a*.85})`);
    pixel(ctx,x-spread/2+wl,py,2,1,`rgba(84,134,142,${a})`);
    pixel(ctx,x+spread/2+wr-2,py,2,1,`rgba(84,134,142,${a})`);
    if((k+Math.floor(time*40))%9===0) pixel(ctx,x-spread/2+wl+3,py,spread-6,1,`rgba(255,255,255,${a*.35})`);
  }
  for(let s=0;s<Math.max(3,w/2);s++) {
    const off=((time*90+s*37)%length);
    const sx=x-w/2+2+((s*7)%Math.max(1,w-4));
    pixel(ctx,sx,top+off,1,Math.min(length*.4,8+(s%3)*7),`rgba(255,255,255,${.55*(1-off/length)})`);
  }
  for(let k=0;k<Math.max(2,w/4);k++) {
    const fx=x-w/2+k*(w/Math.max(1,w/4-1))+Math.sin(time*6+k)*1.2;
    ellipse(ctx,'#f2fbfaee',fx,top+1,Math.min(3.2,w/3),1.6);
  }
  if(length>60) for(let k=0;k<7;k++) {
    const t=(time*.35+k/7)%1;
    const r=8+t*22, mx=x+Math.sin(k*2.1+time*.6)*10*t, my=top+length-6-t*14;
    ctx.fillStyle=`rgba(236,244,244,${.32*(1-t)})`;
    ctx.beginPath();ctx.ellipse(mx,my,r,r*.55,0,0,Math.PI*2);ctx.fill();
  } else {
    ctx.fillStyle='rgba(236,248,246,.45)';
    ctx.beginPath();ctx.ellipse(x,top+length,w+3,3,0,0,Math.PI*2);ctx.fill();
  }
}

export function drawKoi(ctx,{cx,cy,ax,ay,phase,speed,color},time) {
  const t=phase+time*speed, x=cx+Math.sin(t)*ax, y=cy+Math.sin(t*2)*ay;
  if(!swordPondAt(x,y,-6)) return;
  const dx=Math.cos(t)*ax, dy=2*Math.cos(t*2)*ay, L=Math.hypot(dx,dy)||1, ux=dx/L*Math.sign(speed), uy=dy/L*Math.sign(speed);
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
