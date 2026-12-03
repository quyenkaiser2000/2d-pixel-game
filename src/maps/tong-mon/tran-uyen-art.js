import {detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {sealPlaza,sealPlazaEdge} from './island-layout.js';
import {runeLocations} from './layout.js';

/* Trấn Uyên dựng lại theo ảnh mẫu: thềm cổng đá cổ phía bắc, sân bát giác đổ nát nâng cao,
   chỉ vàng bát giác + sao tám cánh, bệ lửa linh ở tâm, cột gãy và đá vụn quanh mép, cây khô lá đỏ. */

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
  flags:['#8e8898','#9993a3','#857f90','#948ea0','#8a8496'].map(rgb),
  pale:['#a8a2b2','#b2acbb','#9f99aa'].map(rgb),
  wall:['#6d6878','#78738a','#66617a','#726d82'].map(rgb),
  mortar:rgb('#5c5768'), dark:rgb('#3e3a4a'), top:rgb('#c9c2d0'),
  moss:rgb('#6d7a5e'), dirt:rgb('#5a4e52'),
  gold:'#d2ad5c', goldLight:'#f2d488', goldDark:'#7d6234'
};
const {x:CX,y:CY,rx,ry,chamfer,terrace:T,north:N,south:SO,pedestal:P}=sealPlaza;

/* đá lát lớn, kích thước lệch nhau theo hàng, nứt, mất viên lộ đất rêu */
function flagstone(px,py,seed=0) {
  const h=17, row=Math.floor(py/h), ly=py-row*h;
  const w=34+Math.floor(hash(row,seed+3)*14), shift=hash(row,seed+9)*w;
  const col=Math.floor((px+shift)/w), lx=px+shift-col*w;
  if(lx>=w-1.2||ly>=h-1.2) return S.mortar.slice();
  if(hash(col,row+seed*7)<.035) {                       // viên đá mất
    let c=mix(S.dirt,S.moss,vnoise(px*.3,py*.3));
    if(hash(Math.floor(px),Math.floor(py))<.2) c=tint(c,22);
    return c;
  }
  let c=S.flags[Math.floor(hash(col+seed,row)*S.flags.length)].slice();
  if(ly<1.2) c=tint(c,16); else if(ly>=h-2.2) c=tint(c,-16); else if(lx>=w-2.2) c=tint(c,-10);
  if(hash(col*3,row*5+seed)<.22 && Math.abs(lx-6-hash(col,row)*(w-14)-ly*.9)<.8) c=tint(c,-28);
  if(hash(col*7+seed,row*3)<.18 && (lx<3||ly>h-4)) c=mix(c,S.moss,.55);
  return c;
}

function paintGround(ctx) {
  const left=CX-rx-8, top=T.y-4, right=CX+rx+8, bottom=CY+ry+SO.depth+16;
  const w=right-left, h=bottom-top;
  const art=typeof document!=='undefined'?document.createElement('canvas'):new OffscreenCanvas(w,h);
  art.width=w; art.height=h;
  const g=art.getContext('2d'), img=g.createImageData(w,h), d=img.data;
  for(let j=0;j<h;j++) for(let i=0;i<w;i++) {
    const px=left+i+.5, py=top+j+.5, n=vnoise(px*.07,py*.1);
    const e=sealPlazaEdge(px,py);
    let c=null;
    const inTerrace=px>=T.x && px<=T.x+T.w && py>=T.y && py<T.bottom;
    const northStair=Math.abs(px-CX)<N.w/2 && py>=T.face && py<CY-ry+6;
    if(northStair) {
      const step=Math.floor((py-T.face)/5), ly=(py-T.face)%5;
      c=S.pale[step%3].slice();
      if(ly<1) c=S.top.slice(); else if(ly>3.6) c=tint(c,-34);
      if(Math.abs(px-CX)>N.w/2-4) c=S.wall[1].slice();
      if(hash(step,Math.floor(px/9))<.12) c=tint(c,-20);
    } else if(inTerrace) {
      if(py>=T.face) {
        const ly=py-T.face, off=ly>7?17:0, bx=Math.floor((px-T.x+off)/34);
        c=S.wall[Math.floor(hash(bx,ly>7?2:1)*4)].slice();
        if(ly<1.5) c=S.top.slice(); else if(Math.abs(ly-7)<.6||((px-T.x+off)%34)<1) c=tint(c,-24);
        if(ly>10) c=tint(c,-14);
        if(hash(bx,5)<.3 && ly>8) c=mix(c,S.moss,.5);
      } else {
        const edge=Math.min(px-T.x,T.x+T.w-px,py-T.y);
        c=edge<2?S.dark.slice():edge<4?S.top.slice():flagstone(px,py,5);
      }
    } else if(e>=0) {
      if(e<10) {
        // vành đá mép sân, mạch theo khối, vài chỗ sứt
        const seg=Math.floor((Math.atan2(py-CY,px-CX)+Math.PI)*rx/18);
        c=S.pale[Math.floor(hash(seg,4)*3)].slice();
        if(e<2) c=S.dark.slice(); else if(e<4) c=S.top.slice(); else if(e>8.5) c=S.mortar.slice();
        if(Math.abs((Math.atan2(py-CY,px-CX)+Math.PI)*rx/18-seg-.5)>.47) c=tint(c,-22);
        if(hash(seg,9)<.18 && e>3 && e<7) c=mix(c,S.dirt,.6);
      } else c=flagstone(px,py,0);
      c=tint(c,(n-.5)*10);
      // quầng ấm quanh bệ lửa
      const glow=Math.max(0,1-Math.hypot((px-CX)/120,(py-CY)/75));
      c=mix(c,rgb('#b6a8c8'),glow*.25);
    } else if(e>-16 && py>CY-ry*.3) {
      // tường chắn nhìn thấy ở phía nam và hai bên, bậc nam xuyên tường
      const out=-e;
      if(Math.abs(px-CX)<SO.w/2 && py>CY) {
        const yy=py-(CY+ry), step=Math.floor(yy/5), ly=yy%5;
        if(yy>=0 && yy<SO.depth) {
          c=S.pale[step%3].slice();
          if(ly<1) c=S.top.slice(); else if(ly>3.6) c=tint(c,-32);
          if(Math.abs(px-CX)>SO.w/2-4) c=S.wall[0].slice();
        }
      } else if(py>CY) {
        const k=Math.floor((px-left+(out>8?15:0))/30);
        c=S.wall[Math.floor(hash(k,out>8?7:6)*4)].slice();
        if(Math.abs(out-8)<.6 || ((px-left+(out>8?15:0))%30)<1) c=tint(c,-26);
        c=tint(c,-out*1.4);
        if(hash(k,8)<.35 && out>9) c=mix(c,S.moss,.55);
      }
    }
    if(!c) continue;
    const p=(j*w+i)*4;
    d[p]=Math.max(0,Math.min(255,c[0]));d[p+1]=Math.max(0,Math.min(255,c[1]));d[p+2]=Math.max(0,Math.min(255,c[2]));d[p+3]=255;
  }
  g.putImageData(img,0,0);
  ctx.save();
  ctx.fillStyle='#1e18283c';
  ctx.beginPath();
  octagon(CX+4,CY+18,rx+6,ry+6).forEach(([a,b],k)=>k?ctx.lineTo(a,b):ctx.moveTo(a,b));
  ctx.fill();
  ctx.restore();
  ctx.drawImage(art,left,top);
}

function octagon(x,y,a,b,c=chamfer*(a/rx)) {
  return [[x-a+c,y-b],[x+a-c,y-b],[x+a,y-b+c*b/a*1.0],[x+a,y+b-c*b/a],[x+a-c,y+b],[x-a+c,y+b],[x-a,y+b-c*b/a],[x-a,y-b+c*b/a]];
}

/* Chỉ vàng khảm: hai vòng bát giác, sao tám cánh, vài đoạn đứt vì đổ nát. */
function goldInlay(ctx) {
  const seg=(ax,ay,bx,by,broken=0)=>{
    const len=Math.hypot(bx-ax,by-ay), n=Math.max(1,Math.round(len/12));
    for(let k=0;k<n;k++) {
      if(broken && hash(Math.round(ax+k),Math.round(ay))<broken) continue;
      const x0=ax+(bx-ax)*k/n, y0=ay+(by-ay)*k/n, x1=ax+(bx-ax)*(k+1)/n, y1=ay+(by-ay)*(k+1)/n;
      detailLine(ctx,x0,y0+1,x1,y1+1,S.goldDark);
      detailLine(ctx,x0,y0,x1,y1,S.gold);
    }
  };
  const poly=(pts,broken)=>pts.forEach((p,i)=>{const q=pts[(i+1)%pts.length];seg(p[0],p[1],q[0],q[1],broken);});
  const outer=octagon(CX,CY,rx*.84,ry*.84);
  poly(outer,.06);
  // sao tám cánh từ hai hình vuông lồng nhau
  const R=[rx*.62,ry*.62];
  const sq=off=>Array.from({length:4},(_,k)=>{const a=off+k*Math.PI/2;return [CX+Math.cos(a)*R[0],CY+Math.sin(a)*R[1]];});
  poly(sq(0),0); poly(sq(Math.PI/4),0);
  // vòng tròn trong quanh bệ
  const ring=Array.from({length:24},(_,k)=>{const a=k/24*Math.PI*2;return [CX+Math.cos(a)*rx*.30,CY+Math.sin(a)*ry*.30];});
  poly(ring,0);
  // tám tia nối vòng trong ra đỉnh sao
  for(let k=0;k<8;k++){const a=k*Math.PI/4;seg(CX+Math.cos(a)*rx*.30,CY+Math.sin(a)*ry*.30,CX+Math.cos(a)*R[0],CY+Math.sin(a)*R[1]);}
  for(const [x,y] of outer) {
    polygon(ctx,S.goldDark,[[x-6,y],[x,y-4],[x+6,y],[x,y+4]]);
    polygon(ctx,S.goldLight,[[x-3,y],[x,y-2],[x+3,y],[x,y+2]]);
  }
}

/* Bệ lửa linh ở tâm: bệ bát giác hai bậc, chậu đá, nước linh phát sáng. Ngọn lửa động vẽ riêng. */
function pedestal(ctx) {
  for(const [a,b,top,face] of [[P.rx+18,P.ry+10,'#9e98aa','#5e586c'],[P.rx+6,P.ry+4,'#b3adbe','#6a647a']]) {
    polygon(ctx,'#2a24366a',octagon(CX+3,CY+8,a,b,a*.38));
    polygon(ctx,face,octagon(CX,CY+5,a,b,a*.38));
    polygon(ctx,top,octagon(CX,CY,a,b,a*.38));
    polygon(ctx,'#d6d0dc',octagon(CX,CY-1,a-3,b-2,(a-3)*.38).slice(0,3));
  }
  ellipse(ctx,'#4b4558',CX,CY-6,P.rx-8,P.ry-7);
  ellipse(ctx,'#6f6a7c',CX,CY-8,P.rx-10,P.ry-9);
  ellipse(ctx,'#2c6f7a',CX,CY-8,P.rx-14,P.ry-11);
  ellipse(ctx,'#5ec2c4',CX,CY-9,P.rx-18,P.ry-13);
  for(const s of [-1,1]) {                                   // đầu thú chạm hai bên chậu
    pixel(ctx,CX+s*(P.rx-9)-2,CY-10,5,5,'#8a8498');
    pixel(ctx,CX+s*(P.rx-9)-1,CY-9,2,1,'#2e2a38');
  }
}

/* Cột gãy ở các đỉnh, đá vụn, tảng tường sập quanh mép sân. */
function ruins(ctx) {
  const random=randomFrom(8123);
  const verts=octagon(CX,CY,rx-6,ry-4);
  verts.forEach(([x,y],k)=>{
    if(Math.abs(x-CX)<70) return;
    const tall=8+Math.floor(random()*10);
    ellipse(ctx,'#2a243660',x+3,y+4,11,4);
    polygon(ctx,'#5e586c',[[x-9,y+2],[x+9,y+2],[x+8,y-3],[x-8,y-3]]);
    polygon(ctx,'#a9a3b3',[[x-9,y-3],[x+9,y-3],[x+7,y-6],[x-7,y-6]]);
    pixel(ctx,x-5,y-6-tall,10,tall,'#8c8698');
    pixel(ctx,x-5,y-6-tall,3,tall,'#b9b3c3');
    pixel(ctx,x+3,y-6-tall,2,tall,'#615b70');
    polygon(ctx,'#cfc8d6',[[x-5,y-6-tall],[x-1,y-9-tall],[x+2,y-5-tall],[x+5,y-8-tall],[x+5,y-6-tall]]);
    if(random()<.6) pixel(ctx,x-5,y-10,4,3,'#6d7a5e');
  });
  // tảng đá rơi, đá vụn
  for(let k=0;k<70;k++) {
    const a=random()*Math.PI*2, r=1.02+random()*.16;
    const x=CX+Math.cos(a)*rx*r, y=CY+Math.sin(a)*ry*r;
    if((Math.abs(x-CX)<70) || sealPlazaEdge(x,y)>-6) continue;
    const s=2+random()*(k%6===0?6:3);
    ellipse(ctx,'#2a243650',x+1,y+s*.5,s+1,s*.45);
    polygon(ctx,'#6d6878',[[x-s,y],[x-s*.6,y-s*.8],[x+s*.7,y-s*.7],[x+s,y],[x+s*.4,y+s*.4]]);
    polygon(ctx,'#a49eae',[[x-s*.6,y-s*.8],[x+s*.7,y-s*.7],[x+s*.3,y-s*.3],[x-s*.4,y-s*.35]]);
  }
}

function runePads(ctx) {
  for(const [x,y] of runeLocations) {
    ellipse(ctx,'#3c3648',x+1,y+3,23,9);
    ellipse(ctx,'#a39aa8',x,y,21,7);
    ellipse(ctx,'#7c748a',x,y,16,5);
    for(let k=0;k<6;k++){const a=k/6*Math.PI*2;pixel(ctx,x+Math.cos(a)*18-1,y+Math.sin(a)*6,2,1,S.gold);}
  }
}

/* Bụi lá đỏ, cam, tím quanh sân và thềm. */
function autumnShrubs(ctx,land) {
  const random=randomFrom(66221);
  const palettes=[['#4a2430','#7a3438','#b8524a','#e88a6a'],['#4a2a24','#86452c','#c2703a','#f0a860'],['#3a2a40','#5e3e66','#8a5c8c','#c08ac0']];
  for(let k=0;k<40;k++) {
    const a=random()*Math.PI*2, r=1.14+random()*.5;
    const x=CX+Math.cos(a)*rx*r, y=CY+Math.sin(a)*ry*r;
    if(land.marginAt(x,y)<14 || Math.abs(x-CX)<60 || (y<T.bottom+10 && Math.abs(x-CX)<T.w/2+12)) continue;
    const p=palettes[k%3], s=7+random()*4;
    ellipse(ctx,'#1c182650',x+2,y+s*.45,s+3,s*.45);
    for(let l=0;l<14;l++) {                                  // chùm lá nhỏ chồng lớp, sáng dần lên trên
      const la=random()*Math.PI*2, lr=Math.sqrt(random())*s, lx=x+Math.cos(la)*lr, ly=y-s*.25+Math.sin(la)*lr*.6;
      const tone=p[Math.min(3,Math.floor((1-(ly-y+s)/(s*1.6))*3)+ (l%2))];
      pixel(ctx,lx-1,ly-1,3,2,tone);
    }
    detailLine(ctx,x-1,y+1,x-2,y-3,'#3a2a2a');
  }
  // lá rụng rải trên nền
  for(let k=0;k<260;k++) {
    const x=CX+(random()-.5)*rx*2.6, y=CY+(random()-.5)*ry*2.6;
    if(land.marginAt(x,y)<4) continue;
    pixel(ctx,x,y,2,1,['#c2583e','#e08a4a','#a8486a','#d8b05a'][k%4]);
  }
}

function cliffLip(ctx,land) {
  const random=randomFrom(5521);
  for(let x=2420;x<3360;x+=2) {
    let y=1300; while(land.marginAt(x,y)>0 && y<1800) y++;
    if(y>=1800 || land.marginAt(x,y-30)<=0) continue;
    if(random()<.7) pixel(ctx,x,y-1,2,2+random()*3,random()<.5?'#5a5266':'#4a4458');
    if(random()<.07) {
      const len=10+random()*24, leaf=random()<.5?'#a8486a':'#6d7a5e';
      for(let k=0;k<len;k+=2) pixel(ctx,x+Math.sin(k*.4+x)*1.5,y+k,1,2,k%4?'#4e4a5c':leaf);
    }
  }
}

export function drawTranUyen(ctx,land) {
  cliffLip(ctx,land);
  autumnShrubs(ctx,land);
  paintGround(ctx);
  goldInlay(ctx);
  runePads(ctx);
  ruins(ctx);
  pedestal(ctx);
}

/* Ngọn lửa linh trên bệ, lửa xanh lam lay động. */
export function drawSpiritFlame(ctx,{x,y},time) {
  const fy=y-9;
  ctx.save();
  ctx.globalCompositeOperation='lighter';
  const g=ctx.createRadialGradient(x,fy-10,2,x,fy-10,46);
  g.addColorStop(0,'rgba(120,230,240,.42)');g.addColorStop(1,'rgba(120,230,240,0)');
  ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(x,fy-10,46,30,0,0,Math.PI*2);ctx.fill();
  ctx.restore();
  for(let k=0;k<5;k++) {
    const t=(time*1.6+k/5)%1, sway=Math.sin(time*5+k*1.7)*3*(1-t);
    const h=26*(1-t*.3), w=7*(1-t);
    polygon(ctx,k%2?'#8ff0f0cc':'#d8ffffdd',[[x-w+sway*.4,fy],[x+sway,fy-h*(.6+t*.4)],[x+w+sway*.4,fy]]);
  }
  for(let k=0;k<4;k++) {
    const t=(time*.9+k/4)%1;
    pixel(ctx,x+Math.sin(time*3+k*2)*8,fy-12-t*34,2,2,`rgba(190,250,255,${1-t})`);
  }
}

/* Lư lửa đá tím: chân bát giác, bát đồng, lửa lay động. */
export function drawSealBrazier(ctx,{x,y},time) {
  ellipse(ctx,'#1e182a66',x+3,y+3,16,6);
  polygon(ctx,'#4e485e',[[x-13,y+2],[x+13,y+2],[x+11,y-4],[x-11,y-4]]);
  polygon(ctx,'#8c8698',[[x-12,y-4],[x+12,y-4],[x+9,y-7],[x-9,y-7]]);
  pixel(ctx,x-5,y-22,10,15,'#6d6880');
  pixel(ctx,x-5,y-22,3,15,'#a29cb2');
  pixel(ctx,x-9,y-25,18,4,'#7d6234');
  pixel(ctx,x-10,y-28,20,4,'#c9a75a');
  ellipse(ctx,'#3a2418',x,y-28,9,2.6);
  const fy=y-29;
  ctx.save();ctx.globalCompositeOperation='lighter';
  const g=ctx.createRadialGradient(x,fy-8,1,x,fy-8,34);
  g.addColorStop(0,'rgba(255,170,80,.45)');g.addColorStop(1,'rgba(255,170,80,0)');
  ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(x,fy-8,34,22,0,0,Math.PI*2);ctx.fill();ctx.restore();
  for(let k=0;k<4;k++) {
    const t=(time*2.2+k/4)%1, sway=Math.sin(time*7+k*2+x)*2.5*(1-t), h=18*(1-t*.3), w=6*(1-t*.8);
    polygon(ctx,['#ff8a3a','#ffb84a','#ffe08a','#ff6a2a'][k],[[x-w+sway*.3,fy],[x+sway,fy-h*(.55+t*.45)],[x+w+sway*.3,fy]]);
  }
  for(let k=0;k<3;k++){const t=(time*1.3+k/3)%1;pixel(ctx,x+Math.sin(time*4+k*3)*5,fy-10-t*24,1,1,`rgba(255,220,140,${1-t})`);}
}
