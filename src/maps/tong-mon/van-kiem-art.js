import {detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {swordExitStair,swordPlaza,swordPondAt,swordRunoffX} from './island-layout.js';
import {drawRetainingEdge} from './masonry-art.js';
import {arc,beveled,diamond,outline,wash} from './inlay-art.js';
import {jewel,stoneCourse} from './seal-stone-art.js';
import {swordStairStone} from './van-kiem-architecture.js';
import {swordPalette} from './van-kiem-palette.js';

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

const {ink,lapis,ice,silver,gold,ivory}=swordPalette;
const S={
  tiles:['#aec0d5','#bdcde1','#a7bad3','#b8cadd',silver].map(rgb),
  terrace:['#b0bfd8','#bbcae1','#a1b5cd','#b0c2da'].map(rgb),
  granite:['#8498b9','#8ca5c8','#7e92b3','#8ba2bf'].map(rgb),
  wall:['#627699','#6e82a1','#506789','#697f9f'].map(rgb),
  mortar:rgb('#647893'),
  copeTop:rgb('#e3edfa'), cope:rgb('#c7d3e3'), copeDark:rgb('#374e6b'),
  deep:rgb('#102950'), shallow:rgb('#407fb0'), sheen:rgb('#a1e6ff'), moss:rgb('#6f8f5f'),
  ledge:rgb('#192c4b'), wetStone:rgb('#355579'), reflection:rgb(ink)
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
        c=e<2?S.copeDark.slice():e<4?S.copeTop.slice():e<7?S.cope.slice():brick(px,py,PN.x,PN.y,48,16,S.terrace,11);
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
  baseShadow.addColorStop(0,ink+'ce');
  baseShadow.addColorStop(1,ink+'00');
  pixel(ctx,PL.x,PB+17,PL.w,22,baseShadow);
  const sideShadow=ctx.createLinearGradient(PR,0,PR+19,0);
  sideShadow.addColorStop(0,ink+'ad');
  sideShadow.addColorStop(1,ink+'00');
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
const slate=['#32476d','#7388a9','#1e304d','#576e95',silver];
const pale=['#5a7394','#90a2bd','#324562','#94aec8','#e0ebf9'];

function railPost(ctx,x,y,end) {
  ctx.save();
  ctx.translate(x,y);
  ellipse(ctx,'#0c243796',2,1,9,3.5);
  stoneCourse(ctx,0,7,6,3,-1,3,slate);
  stoneCourse(ctx,0,4.5,4.5,2,3,15,slate);
  stoneCourse(ctx,0,6.5,5.5,3,15,18,pale);
  stoneCourse(ctx,0,5.5,4.5,2,18,20,slate);
  pixel(ctx,-4,-13,8,1,gold);
  jewel(ctx,0,-7,1.6,2.7,ice);
  if(end) {
    diamond(ctx,0,-20,3.8,2,gold);
    jewel(ctx,0,-23,2.6,4.7,ice);
    wash(ctx,0,-23,10,13,ice+'52');
  } else diamond(ctx,0,-20,2.8,1.5,silver);
  ctx.restore();
}

function frontRail(ctx,x,right,y,count) {
  const w=right-x,span=w/count;
  pixel(ctx,x,y-1,w,5,'#132d4066');
  pixel(ctx,x,y-15,w,16,ink);
  for(const [dy,h,tint] of [[-15,3,'#8097bd'],[-15,1,silver],[-12,2,'#314866'],[-10,1,gold],
    [-8,5,'#3d5685'],[-2,1,'#8599b9'],[-1,1,'#4d6488']]) pixel(ctx,x,y+dy,w,h,tint);
  for(let i=0;i<count;i++) {
    const u=x+span*(i+.5),v=y-5.5,half=span/2-6;
    polygon(ctx,lapis,beveled(u,v,half,2.8,2));
    for(const side of [-1,1]) {
      outline(ctx,[[u+side*3,v+1],[u+side*(half-4),v+1],[u+side*(half-2),v-1]],
        '#c79863',1,false);
    }
    diamond(ctx,u,v,4.5,2.5,gold);
    diamond(ctx,u,v,2.3,1.5,ice);
    if(i) railPost(ctx,x+i*span,y,false);
  }
}

function sideRail(ctx,x,back,front,side) {
  const h=front-back,y=back-14;
  const count=Math.max(1,Math.round(h/39));
  // A foreshortened cap with the same mitre and width as the front posts.
  pixel(ctx,x-5,y,10,h+14,ink);
  pixel(ctx,x-4,y,8,h,'#617aa1');
  pixel(ctx,x-3,y,1,h,silver);
  pixel(ctx,x+3,y,1,h,'#273759');
  pixel(ctx,x-2,y,4,h,lapis);
  pixel(ctx,x-side,y,1,h,'#c79863');
  for(let i=0;i<count;i++) {
    const v=back+h*i/count;
    jewel(ctx,x,v+h/(2*count)-12,1.65,4.25,ice);
    if(i) railPost(ctx,x,v,false);
  }
}

function southButtresses(ctx,x,stair,y) {
  // The last bay ends at the sloping stair cheek.
  for(let i=0;i<5;i++) {
    const u=x+(stair-x)*i/5;
    if(spouts.some(spout=>Math.abs(spout.x-u)<16)) continue;
    ctx.save();
    ctx.translate(u,y);
    ellipse(ctx,'#0e233583',1,23,10,3.5);
    stoneCourse(ctx,0,7,5,2,-22,-18,slate);
    stoneCourse(ctx,0,5,4,2,-18,-2,slate);
    stoneCourse(ctx,0,7,5,2,-4,0,pale);
    jewel(ctx,0,12,1.5,3,ice);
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

// The wet rock and the water share the same curved channel. Broaden the
// channel only at the precipice, where its sides meet the falling sheet.
function runoffBeds(ctx) {
  const random=randomFrom(7717);
  for(const sp of spouts) {
    const {pool,edge}=sp;
    for(let y=pool.y+4;y<=edge;y++) {
      const x=swordRunoffX(sp,y),t=(y-pool.y)/(edge-pool.y);
      const spill=Math.max(0,(t-.82)/.18);
      for(const side of [-1,1]) {
        const rock=vnoise(sp.x+side,y*.16);
        const bank=x+side*(7+rock*1.8+spill*2);
        pixel(ctx,bank-4,y+1,9,1,'#0a213b7e');
        pixel(ctx,bank-3,y,7,1,'#293e5d');
        pixel(ctx,bank-2,y,5,1,rock>.55?'#536680':'#476081');
        pixel(ctx,bank-1+side,y,2,1,rock>.65?'#9fb9d1':'#6d88a7');
        if(random()<.17 && t<.93) {
          const px=bank+side*(3+random()*3),r=1.7+random()*3.2;
          ellipse(ctx,'#162c39',px,y+1,r,r*.6);
          polygon(ctx,random()<.5?'#435975':'#697f99',beveled(px,y,r,r*.6,r*.31));
          pixel(ctx,px-r*.6,y-1,r,1,silver);
        }
      }
      const r=6+spill*2,light=vnoise(sp.x,y*.12);
      pixel(ctx,x-r,y,r*2,1,'#112845');
      pixel(ctx,x-r+1,y,r*2-2,1,light>.5?'#3788b4':'#3374a4');
      pixel(ctx,x-3+Math.sin(y*.19),y,5,1,light>.51?'#246598':'#214d83');
      if(random()<.3) pixel(ctx,x+(random()<.5?-5:3),y,2,1,'#89ceef');
      if(spill) pixel(ctx,x-r,y,r*2,1,'rgba(146,218,255,'+spill*.76+')');
    }
  }
}

// Cached with the high-resolution rails. Leave the south sill open all
// the way through the stone face so the stream can run out of the bowl.
function receivers(ctx) {
  for(const sp of spouts) {
    const {x,y,rx,ry}=sp.pool;
    const rim=beveled(x,y,rx+5,ry+3,8);
    polygon(ctx,'#526b97',rim);
    outline(ctx,rim,ink,2);
    const well=beveled(x,y,rx+1,ry+1,7);
    polygon(ctx,'#122952',well);
    outline(ctx,well,'#93abc5',1);
    const water=ctx.createLinearGradient(x,y-ry,x,y+ry);
    water.addColorStop(0,'#0e2145');
    water.addColorStop(.48,'#205381');
    water.addColorStop(.8,'#367fae');
    water.addColorStop(1,'#214c85');
    polygon(ctx,water,beveled(x,y+1.5,rx,ry-1,6));
    arc(ctx,x,y+1,rx-2,ry-3,.2,2.92,'#86cef1',.88);
    const exit=swordRunoffX(sp,y+ry+4);
    polygon(ctx,'#4087b8',[[x-5,y+4],[x+7,y+4],[exit+5,y+ry+4],[exit-5,y+ry+4]]);
    polygon(ctx,'#226197',[[x-2,y+4],[x+4,y+4],[exit+2,y+ry+4],[exit-3,y+ry+4]]);
    for(const side of [-1,1]) {
      const section=[[exit+side*7,y+ry+3],[x+side*(rx-3),y+ry+3],
        [x+side*(rx+5),y+ry-5],[x+side*(rx+5),y-3]];
      for(const [dy,w,tone] of [[3,6,ink],[3,4,'#2c4371'],[0,6,ink],[0,4,'#6c89ac'],[-1.4,1,silver]])
        outline(ctx,section.map(([u,v])=>[u,v+dy]),tone,w,false);
      outline(ctx,section.slice(0,3),gold,.83,false);
      jewel(ctx,x+side*15,y+ry+3,1.9,1.27,ice);
      const gate=exit+side*6;
      outline(ctx,[[gate,y+ry+4],[gate-side*1.8,y+ry]],ink,1.6,false);
      pixel(ctx,gate-side*2,y+ry+1,1,3,'#aadfff');
    }
  }
}

function dragonHeads(ctx) {
  for(const {x,wall} of spouts) {
    ctx.save();
    ctx.translate(x,wall+8);
    ellipse(ctx,'#142a3a9e',2,2,20,9);
    const stone=beveled(0,-1,14,10,5);
    polygon(ctx,lapis,stone);
    outline(ctx,stone,ink,2);
    for(const side of [-1,1]) {
      ctx.save();
      ctx.scale(side,1);
      const horn=[[6,-4],[13,-6],[15,-12],[21,-15],[18,-10],[17,-5],[10,-1]];
      polygon(ctx,'#966c48',horn);
      outline(ctx,horn,ink,1.8);
      outline(ctx,horn.slice(0,4),ivory,1.4,false);
      polygon(ctx,'#738db9',[[0,-7],[6,-11],[13,-5],[9,1],[2,3],[0,-1]]);
      polygon(ctx,'#3d5886',[[10,-6],[13,-5],[9,2],[2,3],[0,0]]);
      outline(ctx,[[0,-7],[6,-11],[13,-5]],silver,1.3,false);
      polygon(ctx,ink,[[3,-4],[10,-6],[7,-2],[4,-2]]);
      pixel(ctx,5,-4,3,1,ice);
      outline(ctx,[[6,3],[11,3],[14,0],[19,0],[20,3],[17,4]],gold,1.3,false);
      ctx.restore();
    }
    jewel(ctx,0,-7,2,3.5,ice);
    polygon(ctx,'#829fc7',beveled(0,0,6,4,2));
    polygon(ctx,ink,beveled(0,1,5,3,2));
    pixel(ctx,-3,0,6,2,'#58b3d7');
    pixel(ctx,-2,0,4,1,'#cef5ff');
    ctx.restore();
  }
}

export function drawVanKiemPlaza(ctx) {
  paintComplex(ctx);
  const {x,topWidth}=swordExitStair,half=topWidth/2+4;
  drawRetainingEdge(ctx,[[PL.x,PB],[x-half,PB]],20,swordStairStone,313);
  drawRetainingEdge(ctx,[[x+half,PB],[PR,PB]],20,swordStairStone,314);
  runoffBeds(ctx);
  pondPlants(ctx);
}

export function drawSwordPondRails(ctx) {
  rails(ctx);
  receivers(ctx);
  dragonHeads(ctx);
}

export function drawWaterfall(ctx,{x,y,w,length},time) {
  const top=y-2;
  for(let k=0;k<length;k+=2) {
    const spread=w+6+k*.16, a=Math.max(0,.5-k/length*.5);
    pixel(ctx,x-spread/2,top+k,spread,2,`rgba(112,165,225,${a})`);
  }
  for(let k=0;k<length;k++) {
    const spread=w+k*.12, fade=Math.max(0,1-k/length);
    const py=top+k, wl=Math.sin(k*.21+time*5)*1.4, wr=Math.sin(k*.17-time*4.3+1)*1.4;
    const a=.85*fade+.05;
    pixel(ctx,x-spread/2+wl,py,spread-wl+wr,1,`rgba(170,214,255,${a*.85})`);
    pixel(ctx,x-spread/2+wl,py,2,1,`rgba(73,123,177,${a})`);
    pixel(ctx,x+spread/2+wr-2,py,2,1,`rgba(73,123,177,${a})`);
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
      if(swordPondAt(wx,wy) && swordPondAt(x,y)) detailLine(ctx,x,y,wx,wy,'#cbeaff4e');
    }
  }
  ellipse(ctx,'#102b5166',x+1,y+2,5,2);
  for(let k=0;k<6;k++) {
    const px=x-ux*k*1.6+(-uy)*wag*k*.12, py=y-uy*k*1.6+ux*wag*k*.12;
    pixel(ctx,px-1,py-1,k<4?3:2,k<4?2:1,k===1&&color==='kohaku'?'#f4f0e6':color==='gold'?'#f0b54a':'#e86a3a');
  }
  const tx=x-ux*10+(-uy)*wag, ty=y-uy*10+ux*wag;
  pixel(ctx,tx-1,ty-1,3,2,color==='gold'?'#f7d27a':'#f5a07a');
  pixel(ctx,x+ux*2-1,y+uy*2-1,2,1,'#fbe9d6');
}
