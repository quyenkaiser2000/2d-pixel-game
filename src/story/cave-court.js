import {canvas,clamp,pixel,polygon,randomFrom} from '../engine/pixels.js';
import {field} from '../maps/tong-mon/terrain-field.js';
import {beveled,wash} from '../maps/tong-mon/inlay-art.js';
import {terrainNoise} from '../maps/sa-mac/terrain.js';
import {drawBasalt} from '../maps/xich-diem/basalt.js';
import {drawBrazier} from '../maps/xich-diem/fire-art.js';
import {line,tint} from '../maps/dong-bang-mach/halls-stone.js';
import {at} from './craft.js';
import {swordHall} from './fortifications.js';
import {caveHall} from './cave-stage.js';

export const area={left:-260,top:-190,width:1480,height:920};
const {left,right,top,bottom}=caveHall;
const fires=[371,589];
const beams=[[258,346,49],[650,440,67],[167,519,25]];

// Các mạch đá 72 × 68 trùng đường phân luồng của kiếm trận.
function floor(g,rng){
  pixel(g,55,top,850,510,'#251d20');
  for(let row=0;row<6;row++)for(let col=0;col<10;col++){
    const x=120+col*72,y=top+row*68;
    const face=beveled(x+36,y+34,35.4,33.4,1+rng()*5);
    const v=95+Math.floor(rng()*15);
    polygon(g,'rgb('+v+','+(v-10)+','+(v-15)+')',face);
    line(g,[face[6],face[7],face[0],face[1]],'#e4d2ad85',1.2);
    line(g,face.slice(2,6),'#3b3030',2);
    for(let j=0;j<91;j++){
      pixel(g,x+4+rng()*60,y+4+rng()*59,1+rng()**4*6,1,j%3?'#2c1d202e':'#ecd19744');
    }
    if(rng()<.56){
      const points=[[x+9+rng()*48,y+1]];
      for(let k=1;k<5;k++)points.push([clamp(points.at(-1)[0]+rng()*24-12,x+3,x+69),y+k*8+rng()*6]);
      line(g,points.map(([u,v])=>[u+1,v]),'#f6dbae68',1);
      line(g,points,'#2b2226bf',1.2);
    }
  }
  for(const x of [78,840]){
    for(let y=top;y<bottom;y+=34){
      const p=beveled(x+21,y+17,20,16,3);
      polygon(g,'#6d594a',p);line(g,p.slice(0,3),'#b69363',1);
    }
  }
  stairs(g);
}

// Bậc gần máy cao và rộng hơn. Tách mặt đặt chân, gờ đá và cổ bậc khuất sáng.
function stairs(g){
  const rng=randomFrom(421),start=bottom+12;
  g.save();
  g.translate(480,start);
  polygon(g,'#20151a',[[-109,0],[109,0],[186,164],[-186,164]]);
  for(let j=0,y=0;j<8;j++){
    const w=89+j*6+j*j*.36,h=16+j*1.6,d=Math.round(h*.45),lip=w+4;
    const count=j%2?5:4;
    let a=-1;
    for(let i=1;i<=count;i++){
      const b=i===count?1:2*i/count-1+(rng()-.5)*.14;
      const x=a*lip,r=b*lip;
      polygon(g,tint(g,0,y,0,y+d,'#483329','#88705a','#987c5e'),
        [[a*w,y],[b*w,y],[r,y+d],[x,y+d]]);
      pixel(g,x,y+d,r-x,h-d,tint(g,0,y+d,0,y+h,'#24171a','#574034','#392727'));
      line(g,[[a*w,y],[x,y+d],[x,y+h]],'#211519',1);
      line(g,[[x+1,y+d],[r-2,y+d]],'#e2b277',1.3);
      for(let n=0;n<46;n++){
        const u=x+3+rng()*(r-x-6),v=y+rng()*h;
        pixel(g,u,v,1+rng()**3*4,1,n%3?'#24162039':'#ffcd8d29');
      }
      if(rng()<.35){
        const u=x+(r-x)*rng();
        polygon(g,'#382522',[[u-3,y+d],[u,y+d-2],[u+4,y+d],[u+1,y+d+3]]);
      }
      a=b;
    }
    for(const side of [-1,1]){
      g.save();g.scale(side,1);
      const next=89+(j+1)*6+(j+1)**2*.36;
      polygon(g,'#20141ab0',[[w-14,y],[w,y],[next,y+h],[next-10,y+h]]);
      polygon(g,side===1?'#654637':'#312025',[[w,y-9],[next,y+h-10],[next,y+h],[w,y]]);
      polygon(g,side===1?'#886344':'#a07a53',[[w,y-9],[w+17,y-9],[next+18,y+h-10],[next,y+h-10]]);
      line(g,[[w,y-9],[next,y+h-10]],'#ddb275',1);
      line(g,[[w,y-9],[w+17,y-9]],'#28191b',2);
      g.restore();
    }
    y+=h;
  }
  pixel(g,-188,0,376,163,tint(g,0,0,0,163,'#130c1100','#130c1122','#100913ae'));
  g.restore();
}

// Ngọn gió kéo cát vào từ cầu thang, cát đọng dày hơn sát vách và trong kẽ đá.
function drifts(g,rng){
  const w=972,h=584,img=canvas(w,h),ctx=img.getContext('2d'),p=ctx.createImageData(w,h);
  for(let j=0,k=0;j<h;j++)for(let x=0;x<w;x++,k+=4){
    const y=j+132,a=field(x/98,y/62,58),b=field(x/31,y/21,41),c=field(x/8,y/6,4);
    const edge=Math.min(x-left,right-x,(bottom-y)*1.4,(y-top)*2);
    const sweep=1-Math.abs(x-505+Math.sin(y/55)*61)/157-(bottom-y)/208;
    const fill=clamp(.88-edge/132,0,1)+Math.max(0,sweep)*.65;
    const cover=clamp((fill+.86*a+.47*b+.22*c-1.32)*3.8,0,1);
    const ripple=Math.sin(y*.34+x*.09+Math.sin(x*.034)*3+a*13);
    const tone=33*a+13*b+terrainNoise(x,y)*5+rng()*19+Math.max(0,ripple)**5*16;
    p.data[k]=cover?132+tone:28;p.data[k+1]=cover?84+tone*.93:22;p.data[k+2]=cover?40+tone*.8:31;
    const stairs=clamp((y-bottom-5)/29+a*.75-.3,0,1)*clamp((118+(y-bottom)*.41-Math.abs(x-480))/27,0,1);
    p.data[k+3]=(cover?cover*240:25+b*56+rng()*24)*clamp(j/26,0,1)*(1-stairs);
  }
  ctx.putImageData(p,0,0);
  g.drawImage(img,0,132);
}

// Đổi sắc đá Xích Diệm sang sa thạch trên bản vẽ riêng của động phủ.
function rockStamps(){
  return Array.from({length:8},(_,variant)=>{
    const stamp=canvas(476,504),g=stamp.getContext('2d');
    g.setTransform(2,0,0,2,238,440);
    drawBasalt(g,{width:220,size:158,variant},0);
    const p=g.getImageData(0,0,476,504),d=p.data;
    for(let i=0;i<d.length;i+=4){
      if(!d[i+3])continue;
      const v=Math.min(152,.28*d[i]+.56*d[i+1]+.16*d[i+2]);
      d[i]=v*1.08+5;d[i+1]=v*.75+3;d[i+2]=v*.51+12;
    }
    g.putImageData(p,0,0);return stamp;
  });
}

function rocks(g,rng){
  const stamps=rockStamps(),piles=[];
  for(const side of [-1,1]){
    for(let y=-60;y<810;y+=77){
      for(let j=0;j<4;j++){
        const s=.52+rng()*.76;
        piles.push([480+side*(402+s*86+j*98+rng()*28),y+rng()*76,s]);
      }
    }
    for(let i=0;i<32;i++){
      const s=.13+rng()*.48;
      piles.push([480+side*(387+s*92+rng()*28),125+rng()*457,s]);
    }
    for(let j=0;j<17;j++){
      const s=.35+rng()*.69;
      piles.push([480+side*(138+99*s+rng()*322),606+s*144+rng()*59,s]);
    }
  }
  for(let x=-95;x<1150;x+=63){
    piles.push([x,-62+rng()*68,1+rng()*.5]);
    if(Math.abs(x-480)>166)piles.push([x,4+rng()*43,.46+rng()*.5]);
  }
  piles.sort((a,b)=>a[1]-b[1]);
  for(const [x,y,s] of piles){
    wash(g,x,y,141*s,42*s,'#120d13dd');
    g.drawImage(stamps[Math.floor(rng()*8)],x-119*s,y-220*s,238*s,252*s);
  }
}

function bake(art){
  const rng=randomFrom(2903),sheet=canvas(area.width*2,area.height*2),g=sheet.getContext('2d');
  g.setTransform(2,0,0,2,-2*area.left,-2*area.top);
  pixel(g,area.left,area.top,area.width,area.height,'#1e151b');
  swordHall(g,art.reliefs,rng);
  floor(g,rng);
  drifts(g,rng);
  rocks(g,rng);
  for(const x of fires)wash(g,x,124,108,115,'#fb813578');
  wash(g,480,650,175,112,'#ffb95132');
  for(const [x,y,r] of beams){
    g.save();g.translate(x,y);g.transform(1,0,-.39,1,0,0);
    for(let j=0;j<9;j++)wash(g,(rng()-.5)*r*1.7,-144,r*(.09+rng()*.66),417,'#ffdd9025');
    g.restore();wash(g,x,y,r*2.6,r*1.25,'#ffdc8747');
  }
  const shade=g.createRadialGradient(480,318,234,480,318,633);
  shade.addColorStop(0,'#0f0b1700');shade.addColorStop(1,'#080611da');
  pixel(g,area.left,area.top,area.width,area.height,shade);
  return sheet;
}

let court;
export function drawCaveCourt(g,art){
  court??=bake(art);
  g.imageSmoothingEnabled=true;
  g.drawImage(court,area.left,area.top,area.width,area.height);
}

export function drawCaveLight(g,time,still){
  const clock=still?0:time;
  for(const x of fires)at(g,x,147,.64,()=>drawBrazier(g,clock+x,still,0));
  if(still)return;
  g.save();
  for(const [x,y,r] of beams)for(let i=0;i<48;i++){
    const t=(time*(.09+i%5*.017)+i*.137)%1;
    const u=x+(1-t)*157+Math.sin(i*3.7)*r+Math.sin(5*t+i)*9;
    g.globalAlpha=.63*Math.sin(t*Math.PI);
    pixel(g,u,y-405*(1-t),1+i%2,1+i%3,'#ffe190');
  }
  g.restore();
}
