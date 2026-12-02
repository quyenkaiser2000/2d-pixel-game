import {detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {paveRegion,rgb} from './island-art.js';

// Sân chân núi trước Sơn Môn, lối đất dẫn vào, chiếu nghỉ trên bậc đá lên núi.
export const footCourt={x:1592,y:1922,w:216,h:80};
export const stairLandings=[1514,1670,1826];
const stone=rgb(['#aaa497','#b4ae9f','#a29c8f','#ada799']);
const axis=1700;

export function drawFootCourt(ctx) {
  const {x,y,w,h}=footCourt, ch=10;
  // lối đất mòn rộng dần về phía bãi đáp
  const top=y+h-4, bottom=2100;
  polygon(ctx,'#5f7a4a55',[[axis-40,top],[axis+40,top],[axis+64,bottom],[axis-64,bottom]]);
  polygon(ctx,'#8c8a6c',[[axis-36,top],[axis+36,top],[axis+58,bottom],[axis-58,bottom]]);
  polygon(ctx,'#a19d7d',[[axis-28,top],[axis+28,top],[axis+46,bottom],[axis-46,bottom]]);
  const random=randomFrom(19717);
  for(let py=top+6;py<bottom;py+=3) {
    const half=36+(py-top)/(bottom-top)*22;
    for(const side of [-1,1]) if(random()<.55) {
      const px=axis+side*(half-1+(random()-.5)*4), r=1.3+random()*1.6;
      ellipse(ctx,'#4b5a3d70',px+1,py+1.2,r+.6,r*.6);
      ellipse(ctx,['#9a9482','#b1ab95','#8b8878'][Math.floor(random()*3)],px,py,r,r*.7);
    }
    if(random()<.25) pixel(ctx,axis+(random()-.5)*half*1.4,py,2+random()*3,1,random()<.5?'#bdb894':'#7d7a5e');
  }
  // phiến đá lớn lún vào lối, xếp so le hai hàng
  for(let py=top+12,row=0;py<bottom-6;py+=17,row++) {
    for(const off of row%2?[-15]:[-24,8]) {
      const fx=axis+off+(random()-.5)*5, fw=24+random()*8, fh=10+random()*3;
      ellipse(ctx,'#4c553f80',fx+fw/2+1,py+fh/2+2,fw/2+1,fh/2);
      polygon(ctx,'#8e8a7b',[[fx,py+3],[fx+4,py],[fx+fw-3,py],[fx+fw,py+4],[fx+fw-2,py+fh],[fx+2,py+fh]]);
      polygon(ctx,['#b9b4a2','#c3bead','#aea996'][Math.floor(random()*3)],[[fx+1,py+3],[fx+4,py+1],[fx+fw-3,py+1],[fx+fw-1,py+4],[fx+fw-3,py+fh-2],[fx+3,py+fh-2]]);
      detailLine(ctx,fx+4,py+1,fx+fw-4,py+1,'#e2dcc4');
    }
  }
  // sân chân núi: bát giác vát góc, một lưới gạch, bó vỉa, bóng đổ xuống cỏ
  pixel(ctx,x+3,y+6,w,h,'#2e40284d');
  const edgeAt=(px,py)=>{
    if(px<x||px>x+w||py<y||py>y+h) return -1;
    const a=Math.min(px-x,x+w-px), b=Math.min(py-y,y+h-py), c=(a+b-ch)/Math.SQRT2;
    return c<0?-1:Math.min(a,b,c);
  };
  paveRegion(ctx,x-1,y-1,w+3,h+3,edgeAt,()=>stone,c=>c,false);
  // bậc thềm thấp ở mép trước sân
  for(let i=0;i<2;i++) {
    const sw=96+i*16, sy=y+h-2+i*6, sx=axis-sw/2;
    pixel(ctx,sx-1,sy+5,sw+2,2,'#3d4a3366');
    pixel(ctx,sx,sy,sw,6,'#9f998b');
    pixel(ctx,sx,sy,sw,1,'#e0dac6');
    pixel(ctx,sx,sy+5,sw,1,'#6a6a5c');
    for(let jx=sx+(i?10:22);jx<sx+sw-4;jx+=24) pixel(ctx,jx,sy+1,1,4,'#7a7668');
  }
}

/* Chiếu nghỉ: thay vài bậc bằng mặt đá phẳng, hai bên có bệ cho cột đèn; trụ đá + rêu trên thành thang. */
export function drawMountainLandings(ctx,stair) {
  const {x,top,bottom,width}=stair, left=x-width/2, right=x+width/2;
  const random=randomFrom(5501);
  // trụ đá theo nhịp trên thành thang
  for(let py=top+40;py<bottom-20;py+=52) {
    if(stairLandings.some(ly=>Math.abs(py-ly)<34)) continue;
    for(const wall of [left-10,right]) {
      pixel(ctx,wall-1,py-2,12,14,'#5d5a52');
      pixel(ctx,wall,py-3,10,12,'#b4ad9c');
      pixel(ctx,wall,py-3,10,2,'#e0d8c2');
      pixel(ctx,wall+8,py-1,2,10,'#8a8475');
      if(random()<.6) {pixel(ctx,wall+1,py+7,4,2,'#5e7c48');pixel(ctx,wall+2,py+6,2,1,'#86a462');}
    }
  }
  // rêu rải trên mép thành
  for(let py=top+6;py<bottom-6;py+=7) for(const wall of [left-10,right]) {
    if(random()<.18) pixel(ctx,wall+1+random()*6,py,2+random()*3,1,random()<.5?'#5e7c48':'#7f9e5a');
  }
  for(const ly of stairLandings) {
    const lw=width+20, lx=x-lw/2, h=22, y=ly-h/2;
    // bệ đèn hai bên
    for(const side of [-1,1]) {
      const px=x+side*63;
      ellipse(ctx,'#33402d66',px+2,y+h/2+4,17,8);
      polygon(ctx,'#6f6a5f',[[px-15,y+h/2-4],[px+15,y+h/2-4],[px+17,y+h/2+5],[px-17,y+h/2+5]]);
      polygon(ctx,'#b8b19f',[[px-14,y+h/2-7],[px+14,y+h/2-7],[px+15,y+h/2+2],[px-15,y+h/2+2]]);
      detailLine(ctx,px-13,y+h/2-7,px+13,y+h/2-7,'#e4dcc5');
    }
    pixel(ctx,lx,y+h,lw,3,'#4a473f');
    pixel(ctx,lx,y,lw,h,'#8f8a7d');
    for(let row=0;row<2;row++) for(let cx=lx+(row?-12:0);cx<lx+lw;cx+=24) {
      const a=Math.max(lx+1,cx+1), b=Math.min(lx+lw-1,cx+23);
      if(b<=a) continue;
      pixel(ctx,a,y+1+row*11,b-a,10,['#b4ae9f','#aaa497','#bab4a5','#a6a093'][(Math.floor(cx/24)+row)&3]);
      pixel(ctx,a,y+1+row*11,b-a,1,'#e2dcc8');
      pixel(ctx,a,y+10+row*11,b-a,1,'#77726640');
    }
    pixel(ctx,lx,y,lw,2,'#ece5cf');
    pixel(ctx,lx,y+h-2,lw,2,'#6c675b');
    for(const wall of [lx,lx+lw-4]) {pixel(ctx,wall,y-2,4,h+4,'#9a9483');pixel(ctx,wall,y-2,4,1,'#e6dfc9');}
  }
}
