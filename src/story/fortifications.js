import {canvas,ellipse,pixel,polygon} from '../engine/pixels.js';
import {arc,beveled,outline,wash,TAU} from '../maps/tong-mon/inlay-art.js';
import {tint,line} from '../maps/dong-bang-mach/halls-stone.js';
import {caveSeat,caveHall} from './cave-stage.js';
import {at} from './craft.js';

const dark='#281d20',gold='#bd905a';

// Chuyển bốn khung múa kiếm thành phù điêu. Bóng ở mép dưới làm rõ vết đục.
function carving(sheet,column,row){
  const stamp=canvas(144,168),ctx=stamp.getContext('2d');
  ctx.drawImage(sheet,column*288,row*336,288,336,0,0,144,168);
  const image=ctx.getImageData(0,0,144,168),d=image.data;
  for(let i=0;i<d.length;i+=4){
    const l=(d[i]*.3+d[i+1]*.6+d[i+2]*.1)/255;
    d[i]=94+l*133;d[i+1]=65+l*116;d[i+2]=46+l*85;
  }
  ctx.putImageData(image,0,0);
  return stamp;
}

function tablet(g,x,stamp,side){
  at(g,x,93,1,()=>{
    g.scale(side,1);
    const border=beveled(0,0,49,57,9);
    polygon(g,tint(g,0,-57,0,57,'#261c20','#574035','#38292a'),border);
    outline(g,border,dark,5);
    outline(g,beveled(0,0,46,54,8),'#a88255',1.2);
    outline(g,beveled(0,0,42,50,7),'#79583b',.8);
    g.shadowColor='#140e12';g.shadowOffsetY=3;g.shadowOffsetX=2;
    g.drawImage(stamp,-41,-48,82,96);
  });
}

function alcove(g,rng){
  const {x,y}=caveSeat;
  const cy=y-25;
  ellipse(g,'#180f12',x,cy,92,91);
  pixel(g,x-92,cy,184,68,'#180f12');
  wash(g,x,y-22,91,113,'#e18a34b3');
  for(const [r,c,w] of [[68,'#86532e',4],[65,gold,1],[56,'#dda565',1.3]])
    arc(g,x,cy,r,r,0,TAU,c,w);
  for(let i=0;i<56;i++){
    const a=i*TAU/56;
    const point=r=>[x+r*Math.cos(a),cy+r*Math.sin(a)];
    line(g,[point(58),point(i%7?62:73)],gold,i%7?1:2);
  }
  for(let i=0;i<17;i++){
    const a=Math.PI+i*Math.PI/17,b=a+.18;
    const p=(t,r)=>[x+Math.cos(t)*r,cy+Math.sin(t)*r];
    const r=107+rng()*4;
    const block=[p(a,86),p(a,r),p(b,r),p(b,86)];
    polygon(g,tint(g,...p(a,86),...p(a,r),'#ae8257','#755343','#473030'),block);
    outline(g,block,dark,1.6);
    line(g,[block[0],block[3]],'#e6b977',1);
  }
  for(const side of [-1,1]){
    const u=x+side*97;
    pixel(g,u-12,cy,24,68,dark);
    pixel(g,u-10,cy,20,67,tint(g,u-10,cy,u+10,cy,'#6c4836','#987053','#432e29'));
    for(const v of [cy,cy+9,cy+53])pixel(g,u-13,v,26,4,gold);
  }
  wash(g,x,146,100,13,'#120d10f5');
}

export function swordHall(g,sheet,rng){
  const {top}=caveHall;
  pixel(g,60,-110,840,top+110,'#20171c');
  for(let j=0;j<12;j++){
    for(let x=56-(j%2)*44;x<900;x+=88){
      const y=top-(j+1)*23;
      pixel(g,x,y,86,22,tint(g,x,y,x,y+22,'#564039','#473133','#362529'));
      pixel(g,x+3,y+1,79,1,'#b38e684a');
    }
  }
  for(const [y,h] of [[19,11],[149,9]]){
    pixel(g,76,y,808,h,dark);
    pixel(g,76,y+2,808,2,'#936848');
    pixel(g,76,y+5,808,1,'#ae8154');
  }
  for(const [x,c,r,side] of [[195,2,2,1],[309,3,1,1],[651,5,3,-1],[765,0,2,-1]])
    tablet(g,x,carving(sheet,c,r),side);
  alcove(g,rng);
}
