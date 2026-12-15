import {detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {swordExitStair,swordPlaza,swordPondAt,swordRunoffX} from './island-layout.js';
import {courtStone,drawMasonryCheeks,drawMasonryFlight,drawRetainingEdge,drawStairFootShadow,jadeCourtStone} from './masonry-art.js';
import {arc,beveled,diamond,outline,wash} from './inlay-art.js';
import {jewel,stoneCourse} from './seal-stone-art.js';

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
  mortar:rgb('#8f8c7f'),
  copeTop:rgb('#f0ecdc'), cope:rgb('#d6d2c1'), copeDark:rgb('#5c605a'),
  deep:rgb('#103852'), shallow:rgb('#459f94'), sheen:rgb('#a3f8df'), moss:rgb('#6f8f5f'),
  ledge:rgb('#233948'), wetStone:rgb('#385d62'), reflection:rgb('#13283c')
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

function waterColor(px,py,bank) {
  // The north wall has a visible face above the waterline. The near rim
  // hides its own face, so the reflected edge is narrower on that side.
  const face=bank<10 && !swordPondAt(px-2,py-7);
  const below=bank-(face?6:1.5);
  if(below<0) {
    if(bank<1.5 || px%23<1) return S.ledge;
    return tint(S.wetStone,-bank*3);
  }
  const ripple=vnoise(px*.06,py*.30);
  const shade=vnoise(px*.017,py*.032);
  const t=Math.min(1,below/(14+shade*23));
  let color=mix(S.shallow,S.deep,t*t*(3-2*t));
  // Broken sunlight on pale stone beneath the surface, with a narrow line
  // of reflected sky at the contact between the mortar and water.
  const wave=Math.sin(px*.087+py*.27+ripple*4+shade*5);
  color=mix(color,S.sheen,shade*.12+Math.max(0,wave-.78)*(1-t)*.69);
  if(below<1.4 && ripple>.36) color=mix(color,S.sheen,ripple*.72);
  const shadow=bank<30 && !swordPondAt(px-5,py-20-ripple*6);
  if(shadow) color=mix(color,S.reflection,Math.max(0,1-below/24)*.58);
  return tint(color,Math.floor(ripple*5)*3-8);
}

/* Mọi bề mặt của quần thể vẽ theo điểm ảnh, cùng hệ đá, nước khoét vào nền. */
function paintComplex(ctx) {
  const left=PL.x-6, top=PN.y-4, right=PR+6, bottom=PB;
  const w=right-left, h=bottom-top;
  const art=typeof document!=='undefined'?document.createElement('canvas'):new OffscreenCanvas(w,h);
  art.width=w; art.height=h;
  const g=art.getContext('2d'), img=g.createImageData(w,h), d=img.data;
  for(let j=0;j<h;j++) for(let i=0;i<w;i++) {
    const px=left+i+.5, py=top+j+.5;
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
      if(radial(px,py,plaza)<=1) {
        // The finished ring is cached with the higher-resolution court inlays.
        c=S.wetStone;
      } else if(edge<PL.inset && !arm) {
        const along=(px-PL.x)+(py-PL.y), seg=Math.floor(along/22);
        c=S.granite[Math.floor(hash(seg,2)*4)].slice();
        if(edge<2) c=S.copeDark.slice(); else if(edge<4) c=S.copeTop.slice(); else if(edge>PL.inset-2) c=S.copeTop.slice();
        else if(along%22<1) c=tint(c,-24);
      } else if(swordPondAt(px,py)) {
        const bank=Math.min(edge-PL.inset,-toEdge(px,py,coping),...arms.map(r=>rectDist(px,py,r)));
        c=waterColor(px,py,bank);
      } else if(radial(px,py,coping)<=1 && !arm) {
        const e=toEdge(px,py,coping);
        const face=py>CY && e<4;
        c=e<1.5?S.ledge:face?S.wetStone:e<(py>CY?5:3)?S.copeTop:S.granite[2];
        const seg=Math.atan2((py-CY)/coping.ry,(px-CX)/coping.rx)*coping.rx/16;
        if(Math.abs(seg-Math.round(seg))<.07) c=tint(c,-20);
      } else if(arm) {
        const vertical=arm.h>arm.w;
        const e=vertical?Math.min(px-arm.x,arm.x+arm.w-px):Math.min(py-arm.y,arm.y+arm.h-py);
        if(e<2) c=S.copeDark.slice(); else if(e<4) c=S.copeTop.slice(); else if(e<6) c=S.cope.slice();
        else c=vertical?brick(py,px,arm.y,arm.x,34,14,S.tiles,5):brick(px,py,arm.x,arm.y,34,14,S.tiles,7);
      } else c=brick(px,py,PL.x,PL.y,34,14,S.tiles,9);
    }
    if(!c) continue;
    const p=(j*w+i)*4;
    d[p]=Math.max(0,Math.min(255,c[0]));d[p+1]=Math.max(0,Math.min(255,c[1]));d[p+2]=Math.max(0,Math.min(255,c[2]));d[p+3]=255;
  }
  g.putImageData(img,0,0);
  const baseShadow=ctx.createLinearGradient(0,PB+17,0,PB+39);
  baseShadow.addColorStop(0,'#0b2332ce');
  baseShadow.addColorStop(1,'#0b233200');
  pixel(ctx,PL.x,PB+17,PL.w,22,baseShadow);
  const sideShadow=ctx.createLinearGradient(PR,0,PR+19,0);
  sideShadow.addColorStop(0,'#0b2332ad');
  sideShadow.addColorStop(1,'#0b233200');
  pixel(ctx,PR,PL.y+9,19,PL.h+13,sideShadow);
  ctx.drawImage(art,left,top);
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

// The stone coping projects towards the viewer. The shadow and the lower
// course meet at ground level, so all four corners can share a single post.
const ink='#142c3a',silver='#d0dfcb',gold='#d2ab69';
const slate=['#3e5962','#708e8b','#21384a','#638181','#b4c9b1'];
const pale=['#65817d','#8da49a','#3b525e','#97aca0',silver];

function railPost(ctx,x,y,end) {
  ctx.save();
  ctx.translate(x,y);
  ellipse(ctx,'#0c243796',2,1,9,3.5);
  stoneCourse(ctx,0,7,6,3,-1,3,slate);
  stoneCourse(ctx,0,4.5,4.5,2,3,15,slate);
  stoneCourse(ctx,0,6.5,5.5,3,15,18,pale);
  stoneCourse(ctx,0,5.5,4.5,2,18,20,slate);
  pixel(ctx,-4,-13,8,1,gold);
  jewel(ctx,0,-7,1.6,2.7,'#7fd4bb');
  if(end) {
    diamond(ctx,0,-20,3.8,2,gold);
    jewel(ctx,0,-23,2.6,4.7,'#69ead7');
    wash(ctx,0,-23,10,13,'#63e9de52');
  } else diamond(ctx,0,-20,2.8,1.5,silver);
  ctx.restore();
}

function frontRail(ctx,x,right,y,count) {
  const w=right-x,span=w/count;
  pixel(ctx,x,y-1,w,5,'#132d4066');
  pixel(ctx,x,y-15,w,16,ink);
  for(const [dy,h,tint] of [[-15,3,'#829e96'],[-15,1,silver],[-12,2,'#344d5c'],[-10,1,gold],
    [-8,5,'#37565e'],[-2,1,'#899e8f'],[-1,1,'#536d73']]) pixel(ctx,x,y+dy,w,h,tint);
  for(let i=0;i<count;i++) {
    const u=x+span*(i+.5),v=y-5.5,half=span/2-6;
    polygon(ctx,'#163943',beveled(u,v,half,2.8,2));
    for(const side of [-1,1]) {
      outline(ctx,[[u+side*3,v+1],[u+side*(half-4),v+1],[u+side*(half-2),v-1]],
        '#a8966b',1,false);
    }
    diamond(ctx,u,v,4.5,2.5,gold);
    diamond(ctx,u,v,2.3,1.5,'#7fe0c7');
    if(i) railPost(ctx,x+i*span,y,false);
  }
}

function sideRail(ctx,x,back,front,side) {
  const h=front-back,y=back-14;
  const count=Math.max(1,Math.round(h/39));
  // A foreshortened cap with the same mitre and width as the front posts.
  pixel(ctx,x-5,y,10,h+14,ink);
  pixel(ctx,x-4,y,8,h,'#607e7e');
  pixel(ctx,x-3,y,1,h,silver);
  pixel(ctx,x+3,y,1,h,'#2c4855');
  pixel(ctx,x-2,y,4,h,'#274b54');
  pixel(ctx,x-side,y,1,h,'#a48b60');
  for(let i=0;i<count;i++) {
    const v=back+h*i/count;
    jewel(ctx,x,v+h/(2*count)-12,1.65,4.25,'#77c7bb');
    if(i) railPost(ctx,x,v,false);
  }
}

function southButtresses(ctx,x,stair,y) {
  for(let i=0;i<=5;i++) {
    const u=x+(stair-x)*i/5;
    if(spouts.some(spout=>Math.abs(spout.x-u)<16)) continue;
    ctx.save();
    ctx.translate(u,y);
    ellipse(ctx,'#0e233583',1,23,10,3.5);
    stoneCourse(ctx,0,7,5,2,-22,-18,slate);
    stoneCourse(ctx,0,5,4,2,-18,-2,slate);
    stoneCourse(ctx,0,7,5,2,-4,0,pale);
    jewel(ctx,0,12,1.5,3,'#78aeab');
    ctx.restore();
  }
}

function rails(ctx) {
  const {east,south}=openings;
  const back=PL.y+2,front=PB-2,a=east.y-3,b=east.y+east.h+3;
  for(const side of [-1,1]) {
    const x=side<0?PL.x+2:PR-2, stair=side<0?south.x-4:south.x+south.w+4;
    const face=(to,y,n)=>frontRail(ctx,Math.min(x,to),Math.max(x,to),y,n);
    face(side<0?PN.x:PN.x+PN.w,back,1);
    sideRail(ctx,x,back,a,side);
    railPost(ctx,x,back,true);
    // Trim the four returns at the actual ellipse, clear of the practice ring.
    for(const y of [a,b]) {
      const far=CX+side*(coping.rx*Math.sqrt(1-((y-CY)/coping.ry)**2)+7);
      face(far,y,2);
      railPost(ctx,far,y,false);
    }
    sideRail(ctx,x,b,front,side);
    southButtresses(ctx,x,stair,front);
    face(stair,front,5);
    for(const y of [a,b,front]) railPost(ctx,x,y,true);
    railPost(ctx,stair,front,true);
  }
}

// The receiver is cut open at the south end. Its lip, moving glints and
// cliff cascade all follow the same centreline as the walkability mask.
function spoutsAndStreams(ctx) {
  const random=randomFrom(7717);
  for(const sp of spouts) {
    const {pool,edge}=sp;
    for(let y=pool.y;y<=edge;y++) {
      const x=swordRunoffX(sp,y),t=(y-pool.y)/(edge-pool.y);
      const spill=t>.88?(t-.88)/.12:0;
      for(const side of [-1,1]) {
        const bank=x+side*(7+random()*2+spill);
        pixel(ctx,bank-3,y,7,1,'#132e3c9f');
        pixel(ctx,bank-2,y,5,1,'#546f6b');
        pixel(ctx,bank-1,y,2,1,'#7a927c');
        if(random()<.15 && t<.93) {
          const px=bank+side*(3+random()*3),r=1.7+random()*3.2;
          ellipse(ctx,'#162c39',px,y+1,r,r*.6);
          polygon(ctx,random()<.5?'#476265':'#6b8173',beveled(px,y,r,r*.6,r*.31));
          pixel(ctx,px-r*.6,y-1,r,1,'#adbfa1');
        }
      }
      pixel(ctx,x-6-spill*2,y,12+spill*4,1,'#163a47');
      pixel(ctx,x-5-spill*2,y,10+spill*4,1,'#38827f');
      pixel(ctx,x-2+Math.sin(y*.19),y,5,1,'#286372');
      if(random()<.3) pixel(ctx,x+(random()<.5?-5:3),y,2,1,'#94ccba');
      if(spill) pixel(ctx,x-6-spill,y,12+2*spill,1,'rgba(150,233,227,'+spill*.7+')');
    }
    const {x,y,rx,ry}=pool;
    const rear=beveled(x,y,rx+5,ry+3,8);
    polygon(ctx,'#223d46',rear);
    outline(ctx,rear,ink,2);
    polygon(ctx,'#204d59',beveled(x,y,rx,ry,7));
    ellipse(ctx,'#307a7b',x,y+1,rx-2,ry-2);
    arc(ctx,x,y+1,rx-4,ry-4,0,Math.PI,'#83c6bf',1);
    const exit=swordRunoffX(sp,y+ry);
    pixel(ctx,exit-5,y+4,10,ry+1,'#368487');
    for(const side of [-1,1]) {
      const section=[[exit+side*6,y+ry+3],[x+side*(rx-3),y+ry+3],
        [x+side*(rx+5),y+ry-5],[x+side*(rx+5),y-3]];
      outline(ctx,section,ink,6,false);
      outline(ctx,section,'#658780',4,false);
      outline(ctx,section.map(([u,v])=>[u,v-1]),'#c1d9b8',1,false);
      diamond(ctx,x+side*16,y+ry+3,2.5,1.5,gold);
    }
  }
}

function dragonHeads(ctx) {
  for(const {x,wall} of spouts) {
    ctx.save();
    ctx.translate(x,wall+8);
    ellipse(ctx,'#142a3a9e',2,2,20,9);
    const stone=beveled(0,-1,14,10,5);
    polygon(ctx,'#2c515b',stone);
    outline(ctx,stone,ink,2);
    for(const side of [-1,1]) {
      ctx.save();
      ctx.scale(side,1);
      const horn=[[6,-4],[13,-6],[15,-12],[21,-15],[18,-10],[17,-5],[10,-1]];
      polygon(ctx,'#966c48',horn);
      outline(ctx,horn,ink,1.8);
      outline(ctx,horn.slice(0,4),'#ffdb87',1.4,false);
      polygon(ctx,'#738e82',[[0,-7],[6,-11],[13,-5],[9,1],[2,3],[0,-1]]);
      polygon(ctx,'#3d6363',[[10,-6],[13,-5],[9,2],[2,3],[0,0]]);
      outline(ctx,[[0,-7],[6,-11],[13,-5]],silver,1.3,false);
      polygon(ctx,ink,[[3,-4],[10,-6],[7,-2],[4,-2]]);
      pixel(ctx,5,-4,3,1,'#95ffe1');
      outline(ctx,[[6,3],[11,3],[14,0],[19,0],[20,3],[17,4]],gold,1.3,false);
      ctx.restore();
    }
    jewel(ctx,0,-7,2,3.5,'#92f6d8');
    polygon(ctx,'#749b92',beveled(0,0,6,4,2));
    polygon(ctx,ink,beveled(0,1,5,3,2));
    pixel(ctx,-3,0,6,2,'#58b3b7');
    pixel(ctx,-2,0,4,1,'#c9f9eb');
    ctx.restore();
  }
}

export function drawVanKiemPlaza(ctx) {
  paintComplex(ctx);
  const {x,width}=swordExitStair, cheek=4,half=width/2+cheek;
  drawRetainingEdge(ctx,[[PL.x,PB],[x-half,PB]],20,jadeCourtStone,313);
  drawRetainingEdge(ctx,[[x+half,PB],[PR,PB]],20,jadeCourtStone,314);
  spoutsAndStreams(ctx);
  drawStairFootShadow(ctx,swordExitStair,cheek,courtStone);
  drawMasonryFlight(ctx,swordExitStair,courtStone);
  drawMasonryCheeks(ctx,swordExitStair,cheek,courtStone);
  pondPlants(ctx);
}

export function drawSwordPondRails(ctx) {
  rails(ctx);
  dragonHeads(ctx);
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

export function drawKoi(ctx,{cx,cy,ax,ay,phase,speed,color},time,reduced) {
  if(reduced) time=0;
  const t=phase+time*speed, x=cx+Math.sin(t)*ax, y=cy+Math.sin(t*2)*ay;
  if(!swordPondAt(x,y,-6)) return;
  const dx=Math.cos(t)*ax, dy=2*Math.cos(t*2)*ay, L=Math.hypot(dx,dy)||1, ux=dx/L*Math.sign(speed), uy=dy/L*Math.sign(speed);
  const wag=Math.sin(time*9+phase)*1.2;
  if(!reduced) {
    const tailX=x-ux*16,tailY=y-uy*16;
    for(const side of [-1,1]) {
      const wx=tailX-uy*side*3,wy=tailY+ux*side*2;
      if(swordPondAt(wx,wy) && swordPondAt(x,y)) detailLine(ctx,x,y,wx,wy,'#d0f7e54e');
    }
  }
  ellipse(ctx,'#12343366',x+1,y+2,5,2);
  for(let k=0;k<6;k++) {
    const px=x-ux*k*1.6+(-uy)*wag*k*.12, py=y-uy*k*1.6+ux*wag*k*.12;
    pixel(ctx,px-1,py-1,k<4?3:2,k<4?2:1,k===1&&color==='kohaku'?'#f4f0e6':color==='gold'?'#f0b54a':'#e86a3a');
  }
  const tx=x-ux*10+(-uy)*wag, ty=y-uy*10+ux*wag;
  pixel(ctx,tx-1,ty-1,3,2,color==='gold'?'#f7d27a':'#f5a07a');
  pixel(ctx,x+ux*2-1,y+uy*2-1,2,1,'#fbe9d6');
}
