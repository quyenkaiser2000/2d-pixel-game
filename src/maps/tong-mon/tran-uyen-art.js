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
function flagstone(px,py,seed=0,clean=false) {
  const h=17, row=Math.floor(py/h), ly=py-row*h;
  const w=34+Math.floor(hash(row,seed+3)*14), shift=hash(row,seed+9)*w;
  const col=Math.floor((px+shift)/w), lx=px+shift-col*w;
  if(lx>=w-1.2||ly>=h-1.2) return S.mortar.slice();
  if(!clean && hash(col,row+seed*7)<.035) {                       // viên đá mất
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

/* lát theo vòng bát giác: viền đá sẫm, các vòng đá xếp theo chu vi, ô giữa lát chéo */
function octStone(px,py,e) {
  const ringW=15, k=Math.floor(e/ringW), t=e-k*ringW;
  const ang=Math.atan2((py-CY)/ry,(px-CX)/rx)+Math.PI;
  const field=e>78;
  if(field) {
    // ô giữa: đá vuông xoay 45°, như sàn điện cổ
    const u=(px-CX)*.707+(py-CY)*1.12*.707, v=-(px-CX)*.707+(py-CY)*1.12*.707;
    const a=Math.floor(u/22), b=Math.floor(v/22), lu=u-a*22, lv=v-b*22;
    if(lu<1.2||lv<1.2) return S.mortar.slice();
    let c=((a+b)&1?S.flags:S.pale)[Math.floor(hash(a,b)*3)].slice();
    if(lu<2.5||lv<2.5) c=tint(c,14); else if(lu>20||lv>20) c=tint(c,-12);
    if(hash(a*3,b*5)<.14 && Math.abs(lu-lv*.8-4)<.8) c=tint(c,-26);
    if(hash(a*7,b)<.05) c=mix(c,S.moss,.5);
    return c;
  }
  const perim=2*Math.PI*(rx-e)*.92, count=Math.max(12,Math.round(perim/(k===0?20:30)));
  const sv=ang/(2*Math.PI)*count+(k&1)*.5, seg=Math.floor(sv), fr=sv-seg;
  const dark=k===0||k===3;
  let c=(dark?S.wall:S.flags)[Math.floor(hash(seg,k*11)*4)%(dark?4:5)].slice();
  if(t<1.2) c=S.mortar.slice(); else if(fr<.035) c=tint(c,-26); else if(t<2.6) c=tint(c,15); else if(t>ringW-2) c=tint(c,-14);
  if(hash(seg*5,k)<.10 && Math.abs(fr-.5-(t/ringW-.5)*.5)<.03) c=tint(c,-24);
  if(hash(seg*3,k*7)<.05) c=mix(S.dirt,S.moss,.5);
  return c;
}

/* Đường lát đá từ đầu cầu thẳng tới thềm cổng, bậc lên thềm từ phía bắc: người đến gặp cổng trước, rồi mới vào sân. */
function approach(ctx) {
  const stairTop=CY-ry-26;
  const segs=[{x:2690,y:1078,w:170,h:32},{x:2822,y:1094,w:46,h:stairTop-1094}];
  const left=2686, top=1074, w=186, h=stairTop-1074+2;
  const art=typeof document!=='undefined'?document.createElement('canvas'):new OffscreenCanvas(w,h);
  art.width=w; art.height=h;
  const g=art.getContext('2d'), img=g.createImageData(w,h), d=img.data;
  for(let j=0;j<h;j++) for(let i=0;i<w;i++) {
    const px=left+i+.5, py=top+j+.5;
    const r=segs.find(q=>px>q.x&&px<q.x+q.w&&py>q.y&&py<q.y+q.h);
    if(!r) continue;
    const inX=Math.min(px-r.x,r.x+r.w-px), inY=Math.min(py-r.y,r.y+r.h-py);
    const vertical=r.h>r.w, e=vertical?inX:inY;
    let c;
    if(e<2 && !(segs[0]===r && px>2822 && py>1100) && !(segs[1]===r && py<1110)) c=S.dark.slice();
    else if(e<4 && !(segs[0]===r && px>2822 && py>1100) && !(segs[1]===r && py<1110)) c=S.top.slice();
    else c=flagstone(px,py,3,true);
    const p=(j*w+i)*4; d[p]=c[0];d[p+1]=c[1];d[p+2]=c[2];d[p+3]=255;
  }
  g.putImageData(img,0,0);
  ctx.fillStyle='#1e18283a'; ctx.fillRect(2692,1110,130,4);
  ctx.drawImage(art,left,top);
  // trụ đèn đá hai bên đầu đường
  for(const [x,y] of [[2808,stairTop-4],[2882,stairTop-4]]) {
    ellipse(ctx,'#1e18284a',x+2,y+3,7,3);
    pixel(ctx,x-4,y-18,8,18,'#6c6680'); pixel(ctx,x-4,y-18,3,18,'#9a94ae');
    pixel(ctx,x-6,y-22,12,4,'#b4aec6'); pixel(ctx,x-2,y-16,4,4,'#ffb06a');
  }
}

function paintGround(ctx) {
  const left=CX-rx-8, top=CY-ry-30, right=CX+rx+8, bottom=Math.max(CY+ry+20,T.bottom+4);
  const w=right-left, h=bottom-top;
  const art=typeof document!=='undefined'?document.createElement('canvas'):new OffscreenCanvas(w,h);
  art.width=w; art.height=h;
  const g=art.getContext('2d'), img=g.createImageData(w,h), d=img.data;
  for(let j=0;j<h;j++) for(let i=0;i<w;i++) {
    const px=left+i+.5, py=top+j+.5, n=vnoise(px*.07,py*.1);
    const e=sealPlazaEdge(px,py);
    let c=null;
    const inTerrace=px>=T.x && px<=T.x+T.w && py>=T.y && py<T.bottom;
    const northStair=Math.abs(px-CX)<N.w/2 && py>=CY-ry-26 && py<CY-ry+4;
    if(northStair) {
      const step=Math.floor((py-(CY-ry-26))/5), ly=(py-(CY-ry-26))%5;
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
        c=edge<2?S.dark.slice():edge<4?S.top.slice():edge<12?octStone(px,py,1):octStone(px,py,90);
        c=tint(mix(c,S.flags[1],.45),-14-Math.max(0,14-edge)*.8);
      }
    } else if(e>=0) {
      if(e<2) c=S.dark.slice(); else if(e<4) c=S.top.slice(); else c=octStone(px,py,e-4);
      c=tint(c,(n-.5)*10);
      // ánh lửa ấm quanh lư, ánh xanh quanh bệ, tối dần về mép
      let warm=0;
      for(const [bx,by] of sealPlaza.braziers) warm=Math.max(warm,1-Math.hypot((px-bx)/90,(py-by)/56));
      c=mix(c,rgb('#e0a070'),Math.max(0,warm)*.30);
      const blue=Math.max(0,1-Math.hypot((px-CX)/110,(py-CY)/70));
      c=mix(c,rgb('#9fd0dc'),blue*.22);
      c=tint(c,-Math.max(0,(24-e))*.9);
    } else if(e>-16 && py>CY-ry*.3) {
      // tường chắn nhìn thấy ở phía nam và hai bên, bậc nam xuyên tường
      const out=-e;
      if(py>CY) {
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
  for(const [a,b,top,face] of [[P.rx+10,P.ry+6,'#6f6982','#3e384c'],[P.rx-2,P.ry,'#8a849c','#4a4458']]) {
    polygon(ctx,'#2a24366a',octagon(CX+3,CY+8,a,b,a*.38));
    polygon(ctx,face,octagon(CX,CY+5,a,b,a*.38));
    polygon(ctx,top,octagon(CX,CY,a,b,a*.38));
    detailLine(ctx,CX-a*.6,CY-b,CX+a*.6,CY-b,'#c9c2d4');
    for(let q=-2;q<=2;q++) pixel(ctx,CX+q*a*.36-1,CY+b-1,2,4,'#2e2a3a');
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
    if((Math.abs(x-CX)<70) || sealPlazaEdge(x,y)>-6 || (y>T.y-6 && Math.abs(x-CX)<T.w/2+6)) continue;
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
    if(land.marginAt(x,y)<14 || Math.abs(x-CX)<60 || (y>T.y-14 && y<T.bottom+14 && Math.abs(x-CX)<T.w/2+14) || (y<CY-ry && Math.abs(x-CX)<50)) continue;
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

/* Nền đá quanh sân: phiến đá lộ, gờ đá xếp lớp như núi đá trong ảnh mẫu. */
function rockyGround(ctx,land) {
  const random=randomFrom(90901);
  for(let k=0;k<26;k++) {
    const a=random()*Math.PI*2, r=1.15+random()*.7;
    const x=CX+Math.cos(a)*rx*r, y=CY+Math.sin(a)*ry*r;
    if(land.marginAt(x,y)<16 || (Math.abs(x-CX)<60 && (y>CY+ry || y<T.y+20)) || sealPlazaEdge(x,y)>-20) continue;
    if((y<T.bottom+20 && y>T.y-24 && Math.abs(x-CX)<T.w/2+20) || (y<CY-ry && Math.abs(x-CX)<60)) continue;
    // cụm đá: một tảng lớn và hai ba tảng nhỏ, mặt trên sáng, mặt bên tối, vết nứt và rêu
    const n=2+Math.floor(random()*3);
    for(let q=0;q<n;q++) {
      const w=(q?10:22)+random()*(q?10:16), h=w*.55, ox=x+(q?(random()-.5)*w*2.2:0), oy=y+(q?random()*8-2:0);
      ellipse(ctx,'#1c162650',ox+3,oy+h*.35,w*.62,h*.32);
      polygon(ctx,'#3e384c',[[ox-w/2,oy],[ox-w*.46,oy-h*.7],[ox-w*.1,oy-h],[ox+w*.38,oy-h*.85],[ox+w/2,oy-h*.2],[ox+w*.3,oy+h*.25],[ox-w*.32,oy+h*.22]]);
      polygon(ctx,'#6a6478',[[ox-w*.46,oy-h*.7],[ox-w*.1,oy-h],[ox+w*.38,oy-h*.85],[ox+w*.2,oy-h*.45],[ox-w*.3,oy-h*.4]]);
      polygon(ctx,'#8e88a0',[[ox-w*.3,oy-h*.8],[ox-w*.1,oy-h*.96],[ox+w*.12,oy-h*.88],[ox-w*.08,oy-h*.62]]);
      detailLine(ctx,ox+w*.05,oy-h*.6,ox+w*.12,oy-h*.05,'#2c2638');
      if(random()<.5) pixel(ctx,ox-w*.36,oy-h*.72,w*.32,2,'#6d7a5e');
    }
  }
}

/* Mặt núi đá: phiến đá lớn lộ ra xen cỏ khô, khe nứt, rêu; đường mòn giữ nguyên. */
function rockMesa(ctx,land) {
  const left=2400, top=980, w=960, h=800;
  const art=typeof document!=='undefined'?document.createElement('canvas'):new OffscreenCanvas(w,h);
  art.width=w; art.height=h;
  const g=art.getContext('2d'), img=g.createImageData(w,h), d=img.data;
  for(let j=0;j<h;j+=1) for(let i=0;i<w;i+=1) {
    const x=left+i, y=top+j, m=land.marginAt(x,y);
    if(m<=1 || land.onRoad(x,y) || sealPlazaEdge(x,y)>-2) continue;
    if(x>=T.x-2 && x<=T.x+T.w+2 && y>=T.y-2 && y<T.bottom+2) continue;
    const n=vnoise(x*.012,y*.018)*.75+vnoise(x*.04,y*.055)*.25;
    if(n<.52) continue;                                    // chỗ thấp: để cỏ
    const plate=vnoise(x*.035+7,y*.05+3), crack=Math.abs(vnoise(x*.09,y*.12)-.5);
    let c=mix(rgb('#57516a'),rgb('#7c7690'),plate);
    c=tint(c,(hash(x>>1,y>>1)-.5)*8);
    if(crack<.006 && plate>.5) c=rgb('#3a3448');
    if(n<.555) c=mix(c,rgb('#4a4a50'),.55);                  // mép phiến hòa vào cỏ
    if(vnoise(x*.11+20,y*.11)>.78) c=mix(c,S.moss,.45);
    const lift=vnoise(x*.012,(y-2)*.018)*.75+vnoise(x*.04,(y-2)*.055)*.25;
    if(lift<.52) c=tint(c,20);                             // gờ sáng ở mép trên phiến
    const drop=vnoise(x*.012,(y+3)*.018)*.75+vnoise(x*.04,(y+3)*.055)*.25;
    if(drop<.52) c=tint(c,-24);                            // mặt cắt tối ở mép dưới
    const p=(j*w+i)*4; d[p]=c[0];d[p+1]=c[1];d[p+2]=c[2];d[p+3]=255;
  }
  g.putImageData(img,0,0);
  ctx.drawImage(art,left,top);
}

export function drawTranUyen(ctx,land) {
  rockMesa(ctx,land);
  cliffLip(ctx,land);
  rockyGround(ctx,land);
  autumnShrubs(ctx,land);
  approach(ctx);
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
  // ngọn lửa nhiều lớp hình giọt, lay động
  const f=Math.sin(time*9+x)*1.2, f2=Math.sin(time*13+x*.7)*1;
  const flame=(w,h,col,dx)=>polygon(ctx,col,[[x-w+dx*.3,fy],[x-w*.8+dx*.5,fy-h*.4],[x+dx,fy-h],[x+w*.8+dx*.5,fy-h*.45],[x+w+dx*.3,fy],[x,fy+2]]);
  flame(8,24+f2*2,'#c8401ccc',f);
  flame(6.4,20+f*2,'#ff7a2a',f*.8);
  flame(4.6,15+f2,'#ffb44a',f*.6);
  flame(2.6,9,'#fff0b0',f*.3);
  for(let k=0;k<3;k++){const t=(time*1.3+k/3)%1;pixel(ctx,x+Math.sin(time*4+k*3)*5,fy-10-t*24,1,1,`rgba(255,220,140,${1-t})`);}
}

/* Cổng đá cổ Trấn Uyên vẽ lại: hai trụ vuông chạm phù văn phát sáng, hai xà, mái ngói cong vỡ một đầu,
   dây leo lá đỏ, đá vụn dưới chân. Vẽ ở độ phân giải gấp đôi cho nét mảnh. */
export function sealGateSprite(item) {
  const W=230,H=200,K=2,Z=.76;
  const image=typeof document!=='undefined'?document.createElement('canvas'):new OffscreenCanvas(W*K,H*K);
  image.width=W*K; image.height=H*K;
  const ctx=image.getContext('2d');
  ctx.imageSmoothingEnabled=false;
  ctx.scale(K,K);
  ctx.translate(W/2,H-8);
  const random=randomFrom(5150);
  const stone=['#5d5870','#6c6680','#7b7590','#948eaa','#b4aec6'];
  // nền bậc
  ellipse(ctx,'#1c16284a',4,4,108,12);
  for(const [w,y,c] of [[200,0,'#4c4660'],[184,-5,'#625c76'],[168,-10,'#7a748e']]) {
    polygon(ctx,c,[[-w/2,y],[w/2,y],[w/2-4,y-6],[-w/2+4,y-6]]);
    detailLine(ctx,-w/2+4,y-6,w/2-4,y-6,'#aaa4bc');
    for(let x=-w/2+12;x<w/2-6;x+=22) detailLine(ctx,x,y-5,x,y-1,'#3e384e');
  }
  const pillar=(px)=>{
    const top=-140, bot=-16, fw=30, side=7;
    // chân và đầu trụ
    polygon(ctx,'#3e384e',[[px-fw/2-5,bot+4],[px+fw/2+5+side,bot+4],[px+fw/2+5+side,bot-6],[px-fw/2-5,bot-6]]);
    polygon(ctx,stone[3],[[px-fw/2-5,bot-6],[px+fw/2+5,bot-6],[px+fw/2+2,bot-10],[px-fw/2-2,bot-10]]);
    // mặt bên tối
    polygon(ctx,stone[0],[[px+fw/2,top],[px+fw/2+side,top+3],[px+fw/2+side,bot-6],[px+fw/2,bot-10]]);
    // mặt trước
    pixel(ctx,px-fw/2,top,fw,bot-10-top,stone[2]);
    pixel(ctx,px-fw/2,top,3,bot-10-top,stone[3]);
    pixel(ctx,px+fw/2-2,top,2,bot-10-top,stone[1]);
    for(let y=top+18;y<bot-12;y+=22) detailLine(ctx,px-fw/2,y,px+fw/2,y,'#4e4862');
    // khung chạm và phù văn phát sáng
    pixel(ctx,px-10,top+24,20,74,'#4a445c');
    pixel(ctx,px-9,top+25,18,72,'#58526c');
    ctx.save();ctx.globalCompositeOperation='lighter';
    const glow=ctx.createRadialGradient(px,top+60,1,px,top+60,26);
    glow.addColorStop(0,'rgba(255,120,70,.35)');glow.addColorStop(1,'rgba(255,120,70,0)');
    ctx.fillStyle=glow;ctx.fillRect(px-26,top+30,52,62);ctx.restore();
    const rune=[[0,-28],[-5,-22],[5,-18],[-5,-12],[0,-6],[0,4],[-6,10],[6,14],[0,20],[0,28]];
    for(let k=0;k<rune.length-1;k++) detailLine(ctx,px+rune[k][0],top+61+rune[k][1],px+rune[k+1][0],top+61+rune[k+1][1],'#ff8a4a');
    for(const dy of [-20,0,20]) {pixel(ctx,px-7,top+61+dy,3,1,'#ffb06a');pixel(ctx,px+4,top+61+dy,3,1,'#ffb06a');}
    ellipse(ctx,'#ffcf8a',px,top+61,2,2);
    // nứt, rêu
    detailLine(ctx,px-fw/2+4,top+100,px-fw/2+9,top+114,'#3a3448');
    detailLine(ctx,px+fw/2-6,top+8,px+fw/2-10,top+20,'#3a3448');
    pixel(ctx,px-fw/2,bot-24,10,4,'#66785a');pixel(ctx,px-fw/2+2,bot-28,6,3,'#7f9466');
    // đầu trụ
    polygon(ctx,'#3e384e',[[px-fw/2-4,top+4],[px+fw/2+4+side,top+4],[px+fw/2+4+side,top-4],[px-fw/2-4,top-4]]);
    polygon(ctx,stone[3],[[px-fw/2-4,top-4],[px+fw/2+4,top-4],[px+fw/2+1,top-8],[px-fw/2-1,top-8]]);
  };
  pillar(-55); pillar(55);
  // xà dưới + biển tên
  polygon(ctx,'#3e384e',[[-76,-114],[82,-114],[82,-124],[-76,-124]]);
  pixel(ctx,-76,-124,158,8,stone[2]); pixel(ctx,-76,-124,158,2,stone[4]);
  pixel(ctx,-28,-122,56,16,'#2e283c'); pixel(ctx,-26,-120,52,12,'#4a3a3e');
  pixel(ctx,-26,-120,52,1,'#c9a75a'); pixel(ctx,-26,-109,52,1,'#7d6234');
  ctx.fillStyle='#e9cf8a'; ctx.font='bold 8px serif'; ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillText(item.name??'Trấn Uyên',0,-114);
  // xà trên, đầu xà chạm cuộn
  polygon(ctx,'#3a3448',[[-92,-140],[96,-140],[96,-150],[-92,-150]]);
  pixel(ctx,-92,-150,188,8,stone[1]); pixel(ctx,-92,-150,188,2,stone[3]);
  for(const s of [-1,1]) {ellipse(ctx,stone[3],s*93,-146,5,5);ellipse(ctx,stone[0],s*93,-146,2.5,2.5);}
  // mái ngói cong, đầu phải vỡ
  const roof=[[-106,-150],[-96,-156],[-60,-164],[0,-168],[60,-164],[86,-157],[100,-152],[110,-158],[104,-148]];
  polygon(ctx,'#2c2638',[[-112,-158],[-104,-148],[104,-148],[112,-160],[96,-158],[60,-170],[0,-176],[-60,-170],[-96,-158]]);
  polygon(ctx,'#4a4460',[[-104,-152],[-60,-164],[0,-168],[60,-164],[100,-153],[96,-149],[-100,-149]]);
  for(let x=-96;x<96;x+=6) {
    const yTop=-166+Math.abs(x)*.11;
    if(x>58 && x<80) continue;                               // mảng ngói rơi
    detailLine(ctx,x,yTop,x+1,-150,'#2a2436');
    detailLine(ctx,x+2,yTop+1,x+3,-151,'#6a6482');
  }
  pixel(ctx,60,-162,20,10,'#3a3040'); detailLine(ctx,58,-160,82,-150,'#5a4a3c'); detailLine(ctx,62,-152,78,-163,'#5a4a3c');
  detailLine(ctx,-100,-166,100,-166,'#2a2436');
  polygon(ctx,'#6a6482',[[-60,-171],[0,-176],[60,-171],[60,-169],[0,-174],[-60,-169]]);
  // đầu đao cong lên
  polygon(ctx,'#2c2638',[[-112,-158],[-122,-170],[-114,-168],[-104,-156]]);
  polygon(ctx,'#2c2638',[[112,-160],[120,-171],[124,-168],[108,-156]]);
  // vật trang trí nóc
  polygon(ctx,'#c9a75a',[[-5,-176],[0,-188],[5,-176]]); ellipse(ctx,'#e9cf8a',0,-189,2.5,2.5);
  // dây leo lá đỏ rủ từ mái xuống trụ trái
  for(let k=0;k<3;k++) {
    let x=-80+k*16, y=-148;
    for(let s=0;s<34+k*10;s++) {
      x+=Math.sin(s*.45+k)*1.1; y+=1.6;
      pixel(ctx,x,y,1,2,'#4a3a3a');
      if(s%3===0) pixel(ctx,x-1,y,3,2,['#b8484e','#d6655e','#8a2e3a'][s%3]);
    }
  }
  // đá vụn, ngói rơi dưới chân
  for(let k=0;k<14;k++) {
    const x=-90+random()*180, y=-2-random()*6, s=1.5+random()*3;
    if(Math.abs(x)<30) continue;
    polygon(ctx,k%3?'#6c6680':'#3e384e',[[x-s,y],[x,y-s],[x+s,y],[x,y+s*.5]]);
  }
  return {image,w:W*Z,h:H*Z,anchor:8*Z};
}
