import {courtStone,drawMasonryFlight,drawMasonryCheeks,drawRetainingEdge,drawStairFootShadow} from './masonry-art.js';
import {detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {paveRegion,rgb} from './island-art.js';
import {ascentLandings,ascentFlights,entranceCourt,landingRails} from './ascent-layout.js';
import {outline} from './inlay-art.js';

const stone=rgb(['#a3aa99','#acb2a1','#929e92','#b3b6a5']);
const axis=1700;
export const ascentArtBounds={x:1430,y:1340,w:520,h:760};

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

function cutDeck(ctx,{x,y,w,h},foothill=false) {
  const cut=foothill?17:12, bottom=y+h;
  const pts=[[x+cut,y],[x+w-cut,y],[x+w,y+cut],[x+w,bottom-cut],
    [x+w-cut,bottom],[x+cut,bottom],[x,bottom-cut],[x,y+cut]];
  const floorEdge=(px,py)=>{
    const a=Math.min(px-x,x+w-px),b=Math.min(py-y,bottom-py);
    return Math.min(a,b,(a+b-cut)/Math.SQRT2);
  };
  const drop=foothill?10:29;
  if(!foothill) {
    const left=x,right=x+w;
    polygon(ctx,'#3149395d',[[left-11,y+19],[right+13,y+22],[right+15,bottom+19],
      [right-4,bottom+drop+6],[left+8,bottom+drop+5],[left-13,bottom+16]]);
    for(const side of [-1,1]) {
      const edge=side<0?left:right;
      const footing=[[edge,y+cut],[edge+side*8,y+cut+10],[edge+side*10,bottom-3],
        [edge-side*cut,bottom+drop-4],[edge,bottom-cut]];
      polygon(ctx,side<0?'#647769':'#4b6359',footing);
      detailLine(ctx,edge+side*7,y+cut+16,edge+side*9,bottom-3,'#839183',1.5);
    }
  }
  drawRetainingEdge(ctx,pts.slice(3,7),drop,courtStone,x+y);
  if(!foothill) {
    for(const offset of [20,w-20]) {
      const px=x+offset;
      polygon(ctx,'#53695e',[[px-5,bottom-2],[px+5,bottom-2],[px+7,bottom+drop],
        [px-7,bottom+drop],[px-8,bottom+drop-5]]);
      polygon(ctx,'#889b86',[[px-4,bottom+2],[px+3,bottom+2],[px+4,bottom+drop-5],[px-5,bottom+drop-5]]);
      pixel(ctx,px-5,bottom+drop-6,10,2,'#9bab95');
    }
  }
  paveRegion(ctx,x-1,y-1,w+2,h+2,floorEdge,()=>stone,
    ([r,g,b])=>[r*.90+11,g*.95+10,b*.90+8],false);
}

function stairFoundation(ctx,{x,top,bottom,width}) {
  const length=bottom-top,half=width/2;
  const random=randomFrom(x+top*31);
  for(const side of [-1,1]) {
    const wall=x+side*(half+4),segments=Math.round(length/14);
    const ledge=Array.from({length:segments+1},(_,i)=>{
      const progress=i/segments,py=top+length*progress;
      const spread=5+(1-progress)*(side<0?13:18);
      return [wall+side*(spread+(random()-.5)*4),py];
    });
    const flank=[[wall,top],...ledge,[wall,bottom+2]];
    const shadow=ledge.map(([px,py],i)=>[px+side*(4+(1-i/segments)*11),py+3]);
    const falloff=ctx.createLinearGradient(wall,0,shadow[0][0],0);
    falloff.addColorStop(0,'#253f37a6');
    falloff.addColorStop(1,'#253f3700');
    polygon(ctx,falloff,[[wall,top],...shadow,[wall,bottom+5]]);
    polygon(ctx,side<0?'#586e61':'#415950',flank);
    for(let i=1;i<ledge.length;i++) {
      const [a,b]=[ledge[i-1],ledge[i]],y0=a[1],y1=b[1];
      const face=side<0?['#778679','#83907c','#687f6e']:['#5a7165','#63776a','#4f695d'];
      const front=b[0]-side*2;
      polygon(ctx,face[i%face.length],[[wall,y0],[a[0]-side*2,y0+1],[front,y1-2],[wall,y1-1]]);
      detailLine(ctx,wall,y0+1,a[0]-side*2,y0+1,'#a1ab927a');
      detailLine(ctx,wall,y1-1,front,y1-2,'#304d449b',1.3);
      if(i%4===1) {
        polygon(ctx,'#93a28485',[[front,y1-7],[front+side*2,y1-5],[front+side,y1-1],[wall,y1-2]]);
      }
    }
    outline(ctx,ledge,side<0?'#879980':'#718873',1.25,false);
  }
}

function treadAndCheek(ctx,stair) {
  drawStairFootShadow(ctx,stair,11,courtStone);
  drawMasonryFlight(ctx,stair,courtStone);
  drawMasonryCheeks(ctx,stair,11,courtStone);
}

function landingRail(ctx,{a,b,y}) {
  pixel(ctx,a,y,b-a,4,'#61786f');
  pixel(ctx,a,y-7,b-a,3,'#abb7a6');
  const posts=Math.ceil((b-a-6)/24);
  for(let i=0;i<=posts;i++){
    const x=a+3+(b-a-6)*i/posts;
    pixel(ctx,x-3,y-9,6,12,'#83998d');
    pixel(ctx,x-3,y-9,6,2,'#bfcbba');
  }
}

export function drawAscent(ctx) {
  const bottom=entranceCourt.y+entranceCourt.h;
  entryTrail(ctx,bottom-9,2100);
  cutDeck(ctx,entranceCourt,true);
  const threshold=[[axis-55,bottom-8],[axis+55,bottom-8],[axis+60,bottom+9],[axis-60,bottom+9]];
  polygon(ctx,'#737f70',threshold);
  pixel(ctx,axis-54,bottom-3,108,10,'#a4aa98');
  pixel(ctx,axis-54,bottom+5,108,1,'#c9cbb4');
  for(const stair of ascentFlights) stairFoundation(ctx,stair);
  for(const landing of ascentLandings) {
    cutDeck(ctx,landing);
    for(const rail of landingRails(landing)) landingRail(ctx,rail);
  }
  for(const stair of ascentFlights) treadAndCheek(ctx,stair);
}
