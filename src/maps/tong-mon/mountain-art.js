import {detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {paveRegion,rgb} from './island-art.js';

// Sân chân núi trước Sơn Môn, lối đất dẫn vào, chiếu nghỉ trên bậc đá lên núi.
export const footCourt={x:1592,y:1922,w:216,h:80};
export const stairLandings=[1514,1670,1826];
const stone=rgb(['#a6a69b','#b3b4a7','#9b9d93','#b2b1a4']);
const landingStone=['#a9aa9f','#a1a49b','#b6b7ab','#999f96'];
const axis=1700;

export function drawHallCliffFoot(ctx,cliff) {
  const contact=cliff.y+cliff.h*.80;
  const stoneFace=ctx.createLinearGradient(0,contact-75,0,contact+184);
  stoneFace.addColorStop(0,'#75818a');
  stoneFace.addColorStop(.42,'#535f70');
  stoneFace.addColorStop(.83,'#4b6273');
  stoneFace.addColorStop(1,'#506a8000');
  const shadow=ctx.createLinearGradient(0,contact-70,0,contact+176);
  shadow.addColorStop(0,'#293b4e90');
  shadow.addColorStop(.7,'#233a5088');
  shadow.addColorStop(1,'#293b4e00');
  const light=ctx.createLinearGradient(0,contact-52,0,contact+154);
  light.addColorStop(0,'#a9afb477');
  light.addColorStop(.67,'#83939a70');
  light.addColorStop(1,'#83939a00');

  for(const {x,side,rise,seed} of [
    {x:cliff.x,side:1,rise:0,seed:71767},
    {x:cliff.x+cliff.w,side:-1,rise:13,seed:71783}
  ]) {
    const at=(u,v)=>[x+u*side,contact+v-rise];
    const shape=points=>points.map(([u,v])=>at(u,v));
    const outline=shape([[44,-85],[14,-72],[2,-53],[-10,-29],[-18,-1],
      [-17,31],[-11,54],[-8,76],[-2,93],[2,123],[15,149],[25,184],[62,181],[86,141],[83,-34]]);
    ctx.save();
    ctx.beginPath();
    for(const p of outline) ctx.lineTo(...p);
    ctx.closePath();
    ctx.clip();
    polygon(ctx,stoneFace,outline);
    polygon(ctx,shadow,shape([[8,-69],[-7,-25],[-11,5],[-8,37],[0,51],[5,86],[2,102],[-8,113],
      [-26,94],[-33,-41]]));
    polygon(ctx,light,shape([[24,-65],[26,-26],[16,1],[18,22],[9,40],[11,72],[23,83],
      [32,57],[30,38],[40,16],[41,-27]]));
    polygon(ctx,shadow,shape([[34,10],[29,40],[27,59],[17,80],[13,105],[17,124],[19,148],
      [28,158],[29,124],[35,108],[39,70],[53,46],[55,17]]));
    polygon(ctx,light,shape([[12,68],[21,87],[20,104],[11,125],[16,144],[19,152],[22,129],[27,114],[28,82]]));
    for(const bed of [
      [[-17,27],[10,30],[22,23],[50,17],[79,12]],
      [[-13,63],[8,63],[28,58],[48,49],[82,44]],
      [[-8,96],[6,100],[24,94],[47,88],[79,77]],
      [[0,126],[26,120],[40,116],[58,109],[81,108]]
    ]){
      for(let i=1;i<bed.length;i++){
        const [a,b]=at(...bed[i-1]),[c,d]=at(...bed[i]);
        detailLine(ctx,a,b,c,d,'#253c4e55',2);
        detailLine(ctx,a,b-1,c,d-1,'#9ea8a840');
      }
    }
    const random=randomFrom(seed);
    for(let i=0;i<117;i++) {
      const u=-18+random()*80,v=-62+random()*198;
      const [px,py]=at(u,v);
      pixel(ctx,px,py,1+random()*2,2+random()*9,i%3?'#abb1b225':'#20394b3f');
    }
    for(const seam of [
      [[12,-46],[7,-7],[10,29],[5,67],[14,96],[14,119]],
      [[39,-41],[31,-5],[36,20],[24,71],[27,100],[23,127]],
      [[1,-28],[-5,5],[-3,30],[1,48]]
    ]) {
      for(let i=1;i<seam.length;i++) {
        const [a,b]=at(...seam[i-1]),[c,d]=at(...seam[i]);
        detailLine(ctx,a,b,c,d,'#2d40537b',2);
        detailLine(ctx,a+side*2,b,c+side*2,d,'#a0aead30');
      }
    }
    ctx.restore();
  }
}

function entryTrail(ctx,top,bottom) {
  const random=randomFrom(19717);
  const across=py=>44+(py-top)/(bottom-top)*15;
  polygon(ctx,'#4f664f60',[[axis-49,top],[axis+49,top],[axis+66,bottom],[axis-66,bottom]]);
  polygon(ctx,'#6b7360',[[axis-45,top],[axis+45,top],[axis+61,bottom],[axis-61,bottom]]);
  const shades=['#a9ab99','#b5b8a6','#bebdae','#9ea391','#c4c1ac','#9ca99b'];
  for(let y=top+3,row=0;y<bottom;y+=14,row++){
    const h=14,left=axis-across(y),right=axis+across(y);
    const middle=row%2?8:-7;
    const cuts=[left+3,axis-across(y)*.34+middle,axis+across(y)*.36+middle,right-2];
    for(let n=0;n<cuts.length-1;n++){
      const ax=cuts[n]+random()*1.5,bx=cuts[n+1]-1-random()*1.6;
      const dy=Math.floor(random()*3)-1,corner=2+Math.floor(random()*4);
      const outline=[[ax,y+3+dy],[ax+corner,y+dy],[bx-4,y+dy],[bx,y+3+dy],
        [bx-1,y+h-2],[bx-5,y+h],[ax+3,y+h-1]];
      polygon(ctx,'#505e52',outline);
      polygon(ctx,shades[(n+row*3)%shades.length],
        [[ax+1,y+3+dy],[ax+corner,y+1+dy],[bx-4,y+1+dy],[bx-1,y+4+dy],
          [bx-2,y+h-3],[bx-5,y+h-2],[ax+3,y+h-3]]);
      detailLine(ctx,ax+corner,y+1+dy,bx-5,y+1+dy,'#dcdcc25c');
      const mx=ax+(bx-ax)*.37;
      pixel(ctx,mx,y+5,6,1,'#747e6b74');
      pixel(ctx,mx+3,y+7,8,1,'#ded9be60');
    }
    for(const side of [-1,1]){
      const x=axis+side*(across(y)+1.5);
      const fx=side<0?x-4:x-1;
      pixel(ctx,fx,y+2,5,10,'#738579');
      pixel(ctx,fx,y+1,5,2,'#b4bba5');
      pixel(ctx,fx,y+9,5,2,'#657568');
      if((row+side)%3===0){
        const dx=side<0?fx-3:fx+2;
        pixel(ctx,dx,y+7,6,2,'#617b54');
        pixel(ctx,dx+2,y+6,3,1,'#91a477');
      }
    }
  }
}

export function drawFootCourt(ctx) {
  const {x,y,w,h}=footCourt, ch=10;
  entryTrail(ctx,y+h-4,2100);
  // The entry's short exposed plinth follows the same chamfer as the paving.
  const foot=y+h;
  const outline=[[x+10,y+4],[x+w-10,y+4],[x+w,y+14],[x+w,foot-5],
    [x+w-10,foot+7],[x+10,foot+7],[x,foot-5],[x,y+14]];
  polygon(ctx,'#35474270',outline.map(([px,py])=>[px+2,py+3]));
  polygon(ctx,'#657875',outline);
  const edgeAt=(px,py)=>{
    if(px<x||px>x+w||py<y||py>y+h) return -1;
    const a=Math.min(px-x,x+w-px), b=Math.min(py-y,y+h-py), c=(a+b-ch)/Math.SQRT2;
    return c<0?-1:Math.min(a,b,c);
  };
  paveRegion(ctx,x-1,y-1,w+3,h+3,edgeAt,()=>stone,c=>c,false);
  const walkLeft=axis-39;
  pixel(ctx,walkLeft,y+2,78,h-4,'#ded2ab37');
  for(const px of [walkLeft,walkLeft+77]){
    pixel(ctx,px,y+10,1,h-19,'#65786d70');
    pixel(ctx,px+1,y+10,1,h-19,'#d7d3b38a');
  }
  for(const [a,b] of [[x+13,axis-56],[axis+56,x+w-13]]){
    pixel(ctx,a,foot,b-a,2,'#adbaae');
    pixel(ctx,a,foot+2,b-a,4,'#7c8881');
    pixel(ctx,a,foot+6,b-a,1,'#526263');
    for(let u=a+8;u<b-1;u+=19) pixel(ctx,u,foot+2,1,4,'#5f6c69');
  }
  // bậc thềm thấp ở mép trước sân
  for(let i=0;i<2;i++) {
    const sw=96+i*16, sy=y+h-2+i*6, sx=axis-sw/2;
    pixel(ctx,sx-1,sy+5,sw+2,2,'#3d4a3366');
    pixel(ctx,sx,sy,sw,6,'#9da398');
    pixel(ctx,sx,sy,sw,1,'#d5d6c4');
    pixel(ctx,sx,sy+5,sw,1,'#667370');
    for(let jx=sx+(i?10:22);jx<sx+sw-4;jx+=24) pixel(ctx,jx,sy+1,1,4,'#707d76');
  }
}

function stairTreads(ctx,{x,width,top,bottom,run}) {
  const left=x-width/2,right=x+width/2;
  const count=Math.max(1,Math.round((bottom-top)/run));
  const pitch=(bottom-top)/count;
  const random=randomFrom(75521);
  const tops=['#a8aba0','#b2b4a7','#a4aba0','#b9b9aa','#aeb3a5'];
  for(let row=0;row<count;row++){
    const y=top+Math.round(pitch*row),end=top+Math.round(pitch*(row+1));
    const face=end-5;
    pixel(ctx,left,y,width,end-y,'#76877f');
    const cut=row%2===0?-7:8;
    const joints=[left,x+cut-14,x+cut+17,right];
    for(let k=0;k<joints.length-1;k++){
      const a=joints[k],b=joints[k+1]-1,shade=tops[(k+row*2)%tops.length];
      pixel(ctx,a,y+1,b-a,face-y-1,shade);
      pixel(ctx,a,face-1,b-a,2,'#dddcc3');
      pixel(ctx,a,face+1,b-a,3,k===0?'#87978e':'#7f9087');
      pixel(ctx,a,end-1,b-a,1,'#5b716a');
      const u=a+2+random()*(b-a-9),v=y+3+random()*Math.max(1,face-y-7);
      pixel(ctx,u,v,4,1,'#78887c78');
      pixel(ctx,u+2,v+2,5,1,'#d5d6be8e');
      if((row+k)%4===0){
        detailLine(ctx,a+3,y+2,a+1,y+5,'#e4e0c59e');
        pixel(ctx,b-4,face,3,1,'#718678');
      }
    }
    pixel(ctx,left,y,3,end-y,'#3b61555f');
    pixel(ctx,right-3,y,3,end-y,'#43675864');
    if(row%7===1) pixel(ctx,left+1,y+5,7,2,'#718b69');
    if(row%7===4) pixel(ctx,right-9,y+3,7,2,'#78936e');
  }
}

function stairShoulders(ctx,{x,width,top,bottom}) {
  for(const side of [-1,1]){
    const edge=x+side*width/2;
    const face=side<0?edge-15:edge+9;
    const lip=side<0?edge-10:edge+8;
    const foundation=side<0?[[edge-7,top],[edge-15,top+13],[edge-15,bottom-9],[edge-10,bottom+3],[edge-7,bottom]]:
      [[edge+7,top],[edge+15,top+13],[edge+15,bottom-9],[edge+10,bottom+3],[edge+7,bottom]];
    polygon(ctx,'#455958',foundation);
    pixel(ctx,face,top+13,6,bottom-top-22,'#6b7a74');
    pixel(ctx,lip,top,3,bottom-top,'#a9b1a4');
    for(let y=top+17,row=0;y<bottom-11;y+=13,row++){
      pixel(ctx,face+1,y,5,11,['#74857d','#76877f','#808c83','#687b75'][row%4]);
      pixel(ctx,face+1,y,5,1,'#adb9a63a');
      pixel(ctx,face,y+11,6,2,'#4459578d');
      if(row%5===side+1) pixel(ctx,face+2,y+9,3,2,'#748669');
    }
  }
}

/* Chiếu nghỉ: thay vài bậc bằng mặt đá phẳng, hai bên có bệ cho cột đèn; trụ đá + rêu trên thành thang. */
export function drawMountainLandings(ctx,stair) {
  const {x,top,bottom,width}=stair, left=x-width/2, right=x+width/2;
  const random=randomFrom(5501);
  stairTreads(ctx,stair);
  stairShoulders(ctx,stair);
  // trụ đá theo nhịp trên thành thang
  for(let py=top+40;py<bottom-20;py+=52) {
    if(stairLandings.some(ly=>Math.abs(py-ly)<34)) continue;
    for(const wall of [left-10,right]) {
      pixel(ctx,wall-1,py-2,12,14,'#53625f');
      pixel(ctx,wall,py-3,10,12,'#a8ada0');
      pixel(ctx,wall,py-3,10,2,'#d5d7c6');
      pixel(ctx,wall+8,py-1,2,10,'#7c8b82');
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
      polygon(ctx,'#65736e',[[px-15,y+h/2-4],[px+15,y+h/2-4],[px+17,y+h/2+5],[px-17,y+h/2+5]]);
      polygon(ctx,'#adb4a8',[[px-14,y+h/2-7],[px+14,y+h/2-7],[px+15,y+h/2+2],[px-15,y+h/2+2]]);
      detailLine(ctx,px-13,y+h/2-7,px+13,y+h/2-7,'#dddcc8');
    }
    pixel(ctx,lx,y+h,lw,3,'#4a473f');
    pixel(ctx,lx,y,lw,h,'#88948b');
    for(let row=0;row<2;row++) for(let cx=lx+(row?-12:0);cx<lx+lw;cx+=24) {
      const a=Math.max(lx+1,cx+1), b=Math.min(lx+lw-1,cx+23);
      if(b<=a) continue;
      pixel(ctx,a,y+1+row*11,b-a,10,landingStone[(Math.floor(cx/24)+row)&3]);
      pixel(ctx,a,y+1+row*11,b-a,1,'#e2dcc8');
      pixel(ctx,a,y+10+row*11,b-a,1,'#77726640');
    }
    pixel(ctx,lx,y,lw,2,'#ece5cf');
    pixel(ctx,lx,y+h-2,lw,2,'#6c675b');
    for(let dx=8;dx<lw-8;dx+=11){
      const span=2+random()*5,offset=random()*9;
      pixel(ctx,lx+dx,y+4+offset,span,1,'#7f786c5a');
      if(random()<.47) pixel(ctx,lx+dx+1,y+5+offset,span,1,'#e4dfce65');
    }
    for(const wall of [lx,lx+lw-4]) {pixel(ctx,wall,y-2,4,h+4,'#9a9483');pixel(ctx,wall,y-2,4,1,'#e6dfc9');}
  }
}
