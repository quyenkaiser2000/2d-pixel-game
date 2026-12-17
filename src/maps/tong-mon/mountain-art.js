import {footpath,sedge} from './tran-uyen-ground.js';
import {stairHalfWidthAt} from './island-layout.js';
import {stairPitch,stairRiserHeight} from './layout.js';
import {courtStone,drawMasonryFlight,drawMasonryCheeks,drawRetainingEdge,drawStairFootShadow} from './masonry-art.js';
import {detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {ascentLamps,ascentCheek,ascentLandings,ascentFlights,ascentY,
  entranceCourt,entranceGateY,entranceSteps,courtDrop,sideEntryY,landingRails} from './ascent-layout.js';
import {plazaExtension} from './plaza-layout.js';
import {ascentTrees} from './ascent-groves.js';
import {beveled,diamond,outline,path,landingInlay,wash} from './inlay-art.js';
import {etch,jewel,stoneCourse} from './seal-stone-art.js';

const axis=entranceSteps.x;
const shale=['#425856','#7d9483','#273d3c','#94a78f','#dfd1a4'];
const jadeStone=['#264147','#4c716a','#192e35','#567971','#91b69e'];
export const shelfBounds={x:1250,y:ascentY(1840),w:900,h:395};
// Includes the soft shadows at the sides of the gate, from x=1426 to 1930.
export const ascentArtBounds={x:1420,y:ascentY(1296),w:520,h:896};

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

// Slabs share a lit bevel, a recessed front edge and worn mineral streaks.
export function flagstone(ctx,left,y,width,h,random,shades=['#9da994','#aab09b','#b4b59f','#99a799','#a9b3a1']) {
  const x=left+width/2,cut=1+random()*1.4;
  const face=beveled(x,y+h/2,width/2-.45,h/2-.4,cut);
  const tone=shades[Math.floor(random()*shades.length)];
  const bevel=ctx.createLinearGradient(0,y,0,y+h);
  bevel.addColorStop(0,'#687d71');
  bevel.addColorStop(.23,tone);
  bevel.addColorStop(.84,tone);
  bevel.addColorStop(1,'#869581');
  polygon(ctx,bevel,face);
  outline(ctx,face.slice(3,7),'#64776d',1.4,false);
  detailLine(ctx,left+cut,y+1,left+width-cut,y+1,'#ded8ba');
  for(let i=0;i<19;i++) {
    const px=left+3+random()*(width-10),py=y+3+random()*(h-6);
    ctx.fillStyle=i%3?'#334e442e':'#fcf2ca50';
    ctx.fillRect(px,py,.4+random()**2*4,.4+random()*.55);
  }
  if(random()<.24) outline(ctx,[[x,y+1],[x-3,y+4],[x-2,y+5],[x-5,y+7]],'#52665b8a',1,false);
}

function entryTrail(ctx,top,bottom) {
  const random=randomFrom(19717);
  const half=y=>entranceSteps.width/2+6*(y-top)/(bottom-top);
  polygon(ctx,'#344e46',[[axis-55,top],[axis+55,top],[axis+63,bottom],[axis-63,bottom]]);
  for(let y=top,row=0;y<bottom;y+=13,row++) {
    const r=half(y+6),joint=row%2?12:19;
    const cuts=[-r,-joint,joint,r];
    for(let i=0;i<3;i++) flagstone(ctx,axis+cuts[i],y,cuts[i+1]-cuts[i],13,random);
    for(const side of [-1,1]) {
      const x=axis+side*(r+5);
      polygon(ctx,'#203d39',beveled(x,y+6,6,8,2));
      polygon(ctx,'#688376',beveled(x,y+4,5,6,1));
      pixel(ctx,x-4,y-1,8,1,'#bcc6a9');
      pixel(ctx,x-side*4,y,1,10,'#d6b675');
      pixel(ctx,x-5,y+10,10,1,'#40584e');
      if(row%2===0) jewel(ctx,x,y+4,1.6,2.6,'#7abfa4');
      else outline(ctx,[[x-2,y+7],[x,y+3],[x+2,y+7]],'#284b45',1,false);
      for(let i=0;i<9;i++) {
        const px=x+side*(5+random()*7),py=y+random()*13;
        pixel(ctx,px,py,2,2,i%3?'#4e6951':'#98a670');
      }
    }
  }
  const throat=ctx.createLinearGradient(0,top,0,top+14);
  throat.addColorStop(0,'#142730c9');
  throat.addColorStop(1,'#263c3600');
  ctx.fillStyle=throat;
  ctx.fillRect(axis-57,top,114,14);
}

function approachThreshold(ctx) {
  const y=ascentY(2150);
  wash(ctx,axis,y+17,86,22,'#0d2228e0');
  const apron=beveled(axis,y,68,24,15);
  paveDeck(ctx,apron,axis-68,y-24,136,48);
  ctx.save();
  ctx.translate(axis,y);
  const lip=beveled(0,0,62,17,10);
  polygon(ctx,'#2e4949',lip);
  outline(ctx,lip,'#182f39',2);
  outline(ctx,beveled(0,0,60,15,9),'#c9ab70',1);
  outline(ctx,beveled(0,0,58,13,8),'#58766c',1);
  for(const side of [-1,1]) {
    ctx.save();
    ctx.scale(side,1);
    for(const dy of [-1,1]) {
      ctx.save();
      ctx.scale(1,dy);
      etch(ctx,[[10,8],[21,8],[29,3],[40,3],[47,8],[51,8],[53,5],[50,3],[48,5]]);
      outline(ctx,[[25,10],[32,6],[38,6],[43,10]],'#9eae8a',.9,false);
      ctx.restore();
    }
    jewel(ctx,27,0,4.2,2.6,'#83cfac');
    ctx.restore();
  }
  ellipse(ctx,'#162b36',0,0,22,12);
  ctx.scale(1,.5);
  for(let i=0;i<8;i++) {
    ctx.rotate(Math.PI/4);
    etch(ctx,[[5,0],[11,-3.6],[19,0],[11,3.6],[5,0]]);
  }
  jewel(ctx,0,0,6,7,'#abecc4');
  ctx.restore();
}

function paveDeck(ctx,pts,x,y,w,h) {
  const random=randomFrom(x+y-plazaExtension);
  ctx.save();
  path(ctx,pts);
  ctx.clip();
  polygon(ctx,'#495d56',pts);
  for(let row=0;row*15<h;row++) {
    for(let left=x-(row%2)*18;left<x+w;left+=36) {
      flagstone(ctx,left,y+row*15,36,15,random);
    }
  }
  outline(ctx,pts,'#344e49',10);
  outline(ctx,pts,'#98ad96',7);
  outline(ctx,pts,'#dfd6ae',2);
  ctx.restore();
}

// Crosswise flights broaden and descend onto the paths. The near stringer
// covers the tread ends; the far one sits behind them.
function sideFlight(ctx,edge,side) {
  ctx.save();
  ctx.translate(edge,sideEntryY);
  ctx.scale(side,1);
  const rail=near=>{
    const a=near?14:-14,b=near?23:-8;
    const cap=[[-5,a-5],[21,b-5],[21,b],[-5,a]];
    polygon(ctx,'#203139',[[-5,a],[21,b],[21,b+5],[-5,a+10]]);
    outline(ctx,[[-4,a+3],[20,b+2]],'#597369',2,false);
    polygon(ctx,'#527368',cap);
    outline(ctx,cap,'#253639',1);
    outline(ctx,[[-4,a-4],[20,b-4]],'#d8c899',.9,false);
    outline(ctx,[[-4,a-1],[20,b-1]],'#918460',.85,false);
    for(const [x,y] of [[-4,a],[20,b]]) {
      ctx.save();
      ctx.translate(x,y+3);
      stoneCourse(ctx,0,4,5,2,0,5,shale);
      stoneCourse(ctx,0,5,6,2,5,8,jadeStone);
      diamond(ctx,0,-8,2,1.4,'#d9b270');
      ctx.restore();
    }
  };
  wash(ctx,15,16,28,23,'#0c1b25ed');
  polygon(ctx,'#172d30',[[-5,-13],[21,-8],[22,26],[-5,27]]);
  polygon(ctx,'#405051',[[19,-7],[26,-5],[26,21],[19,24]]);
  outline(ctx,[[22,-4],[22,19]],'#778776',1.2,false);
  rail(false);
  for(let i=0;i<3;i++) {
    const x=i*8-5,y=i*3,half=13+i;
    const a=y-half,b=y+half;
    polygon(ctx,'#2d4545',[[x,a],[x+8,a+1],[x+8,b+4],[x,b+5]]);
    polygon(ctx,ascentStone.tread[i],[[x+1,a],[x+8,a+1],[x+8,b+1],[x+1,b]]);
    pixel(ctx,x+1,a+1,2,b-a-1,'#54675e');
    pixel(ctx,x+7,a+1,1,b-a,'#f6deb0');
    pixel(ctx,x+1,b+1,6,2,'#6d8577');
    pixel(ctx,x+1,y+(i%2?4:-4),6,1,'#6c8477');
    diamond(ctx,x+5,y-7,1.7,2.2,'#426159');
    diamond(ctx,x+5,y-7,.9,1.3,'#efd094');
  }
  rail(true);
  ctx.restore();
}

// Recessed cloud relief between two buttresses. The upper cap casts a
// narrow shadow across the carvings and the foot flares onto the ground.
function courtFrieze(ctx,cx,bottom) {
  ctx.save();
  ctx.translate(cx,bottom);
  wash(ctx,1,courtDrop,71,11,'#0d2128db');
  for(const [y,h,color] of [[0,4,'#24403f'],[1,1,'#a6af90'],[4,2,'#172d32a6'],
    [16,6,'#243d41'],[16,2,'#8fa38c'],[18,2,'#516d64']]) pixel(ctx,-47,y,94,h,color);
  const panel=beveled(0,10,32,6,3);
  polygon(ctx,'#1e3b3c',panel);
  outline(ctx,panel,'#374c45',1.3);
  outline(ctx,panel.slice(3,7),'#b3bc96',1,false);
  for(const side of [-1,1]) {
    const cloud=[[4,11],[10,7],[16,7],[18,9],[16,12],[12,12],[11,10],[14,10]];
    const strand=[[16,12],[22,12],[27,8],[30,8]];
    for(const seq of [cloud,strand]) {
      const relief=seq.map(([u,v])=>[side*u,v]);
      outline(ctx,relief,'#745f45',2,false);
      outline(ctx,relief,'#dfbf80',.85,false);
    }
    const x=side*41;
    polygon(ctx,'#182f34',[[x-6,1],[x+6,1],[x+8,courtDrop],[x-8,courtDrop]]);
    pixel(ctx,x-5,2,10,16,'#809586');
    pixel(ctx,x-5,2,2,16,'#bec5a3');
    pixel(ctx,x+3,2,2,16,'#536a62');
    pixel(ctx,x-6,2,12,2,'#344f4c');
    pixel(ctx,x-6,16,12,3,'#526a5f');
    pixel(ctx,x-7,18,14,2,'#b0b997');
    diamond(ctx,x,10,3.5,6,'#284943');
    diamond(ctx,x,10,1.8,3.5,'#dfb879');
    ctx.save();
    ctx.translate(x,3);
    stoneCourse(ctx,0,7.5,5,2,0,3,shale);
    ctx.restore();
  }
  jewel(ctx,0,10,5,3.5,'#94dcc0');
  ctx.restore();
}

function courtSteps(ctx,bottom) {
  const {x,y,w}=entranceCourt;
  for(const side of [-1,1]) {
    const edge=side<0?x:x+w;
    sideFlight(ctx,edge,side);
    courtFrieze(ctx,axis+side*105,bottom);
    const inner=axis+side*99,outer=edge-side*21;
    landingRail(ctx,{a:Math.min(outer,inner),b:Math.max(outer,inner),y:y+6});
    wash(ctx,axis+side*57,entranceSteps.bottom-5,27,14,'#142933ed');
  }
  treadAndCheek(ctx,entranceSteps,10);
  // Pitting is concentrated at newel bases and exposed mortar joints.
  const rng=randomFrom(9472);
  for(let i=0;i<1320;i++) {
    const u=rng()*310-155,step=Math.abs(u)<61;
    const v=bottom+rng()*(step?31:21);
    ctx.fillStyle=i%3?'#08182346':'#dccfaa57';
    ctx.fillRect(axis+u,v,.35+rng()*1.35,.52);
  }
  for(const side of [-1,1]) {
    for(const d of [57,64,146,152]) {
      const x=axis+side*d,y=d===57?entranceSteps.bottom+3:bottom+courtDrop;
      for(let i=0;i<28;i++) {
        const t=rng();
        ctx.fillStyle=i%4===0?'#a5ae77a6':'#38574ca9';
        ctx.fillRect(x+rng()*9-4,y-t*t*6,.6+rng()*1.8,.85);
      }
    }
  }
}

function landingBase(ctx,x,bottom,w,drop) {
  const toe=bottom+drop;
  const shade=ctx.createLinearGradient(0,toe-4,0,toe+15);
  shade.addColorStop(0,'#102531cb');
  shade.addColorStop(1,'#142d3100');
  polygon(ctx,shade,[[x+5,toe-5],[x+w-4,toe-5],[x+w+5,toe+15],[x-2,toe+15]]);
  for(const [y,h,color] of [[toe-6,8,'#223d40'],[toe-6,3,'#819183'],
    [toe-3,2,'#50675f'],[bottom,5,'#283f42'],[bottom+1,1,'#abb398']]) {
    pixel(ctx,x+10,y,w-20,h,color);
  }
  for(const offset of [19,76,w-76,w-19]) {
    const px=x+offset;
    polygon(ctx,'#223b3d',[[px-6,bottom],[px+7,bottom],[px+11,toe+4],[px-10,toe+4]]);
    polygon(ctx,'#758b7e',[[px-5,bottom+3],[px+3,bottom+3],[px+5,toe],[px-8,toe]]);
    polygon(ctx,'#425e5b',[[px+3,bottom+3],[px+6,bottom+3],[px+9,toe],[px+5,toe]]);
    pixel(ctx,px-9,toe-3,19,5,'#47615c');
    pixel(ctx,px-9,toe-3,18,2,'#a1ad91');
    pixel(ctx,px-7,bottom+1,14,3,'#bcc2a4');
    diamond(ctx,px-1,bottom+12,4,6,'#344d48');
    diamond(ctx,px-1,bottom+12,2,3,'#bca66d');
  }
}

function cutDeck(ctx,{x,y,w,h},foothill=false) {
  const cut=17, bottom=y+h;
  const pts=[[x+cut,y],[x+w-cut,y],[x+w,y+cut],[x+w,bottom-cut],
    [x+w-cut,bottom],[x+cut,bottom],[x,bottom-cut],[x,y+cut]];
  const drop=foothill?courtDrop:29;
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
  drawRetainingEdge(ctx,pts.slice(3,7),drop,courtStone,x+y-plazaExtension);
  if(!foothill) landingBase(ctx,x,bottom,w,drop);
  paveDeck(ctx,pts,x,y,w,h);
}

function stairFoundation(ctx,stair) {
  const {x,top,bottom,width}=stair;
  const length=bottom-top,half=width/2;
  const random=randomFrom(x+(top-plazaExtension)*31);
  for(const side of [-1,1]) {
    const edge=x+side*half;
    const contactShade=ctx.createLinearGradient(edge,0,edge+side*42,0);
    contactShade.addColorStop(0,'#102931dd');
    contactShade.addColorStop(1,'#19323b00');
    polygon(ctx,contactShade,[[edge,top],[edge+side*42,top+7],[edge+side*27,bottom+5],[edge,bottom]]);
    const wall=x+side*(stairHalfWidthAt(stair,top)+4),segments=Math.round(length/14);
    const ledge=Array.from({length:segments+1},(_,i)=>{
      const progress=i/segments,py=top+length*progress;
      const spread=5+(1-progress)*(side<0?13:18);
      return [x+side*(stairHalfWidthAt(stair,py)+4+spread+(random()-.5)*4),py];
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

const ascentStone={
  ...courtStone,tread:['#b8c3ac','#c7c8af','#b5bda8'],riser:['#738e80','#698579'],
  nose:'#e5dbb6',shadow:'#354f50',joint:'#86988b',
  wall:['#233e41','#57766b','#3a5b58','#a2b59c','#8ca692','#e0dbb9','#47695f','#718c7a','#44645e','#bcc9a8']
};

function carvedCoping(ctx,stair,side,cheek) {
  const {x,top,bottom}=stair;
  const center=cheek/2;
  const at=(y,offset)=>[x+side*(stairHalfWidthAt(stair,y)+offset),y-5];
  const strip=(a,b)=>[at(top,a),at(top,b),at(bottom,b),at(bottom,a)];
  polygon(ctx,'#274844',strip(2,cheek-2));
  for(const offset of [2,cheek-2]) {
    outline(ctx,[at(top,offset),at(bottom,offset)],'#cead6b',1,false);
  }
  const blocks=Math.round((bottom-top)/27);
  for(let i=0;i<blocks;i++) {
    const y=top+(bottom-top)*(i+.5)/blocks;
    const point=(dx,dy)=>at(y+dy,center+dx);
    const scroll=[point(0,-11),point(0,-7),point(-2.5,-4),point(-2.5,1),
      point(1,4),point(2.5,1),point(2.5,-2),point(0,-2),point(0,0)];
    outline(ctx,scroll,'#91ac8b',1,false);
    diamond(ctx,...point(0,8),2,3,'#cdad6b');
    const joint=top+(bottom-top)*i/blocks;
    outline(ctx,[at(joint,0),at(joint,cheek)],'#304c48',1,false);
  }
  const foot=x+side*(stair.width/2+center);
  ctx.save();
  ctx.translate(foot,bottom);
  stoneCourse(ctx,0,8,7,3,0,3,jadeStone);
  stoneCourse(ctx,0,7,6,2,3,9,shale);
  stoneCourse(ctx,0,8,7,3,9,11,jadeStone);
  jewel(ctx,0,-3,2,1.8,'#92e0be');
  ctx.restore();
}

export function treadAndCheek(ctx,stair,cheek=ascentCheek) {
  const {x,top,bottom}=stair;
  const pitch=stairPitch(stair),random=randomFrom(stair.ascent || stair===entranceSteps ? top-plazaExtension : top);
  drawStairFootShadow(ctx,stair,cheek,ascentStone);
  drawMasonryFlight(ctx,stair,ascentStone);
  for(let i=0;i<Math.round((bottom-top)/pitch);i++) {
    const y=top+Math.round(i*pitch),end=top+Math.round((i+1)*pitch);
    const nose=end-stairRiserHeight(end-y),half=stairHalfWidthAt(stair,y);
    pixel(ctx,x-half,nose,half*2,1,'#223839ad');
    pixel(ctx,x-half,end-1,half*2,1,'#263e3d99');
    if(stair===entranceSteps) {
      // Deeper courses have a return under the overhang and a worn tread.
      const light=ctx.createLinearGradient(0,y,0,nose);
      light.addColorStop(0,'#13293275');
      light.addColorStop(.45,'#40554512');
      light.addColorStop(1,'#ffe7b530');
      ctx.fillStyle=light;
      ctx.fillRect(x-half,y,half*2,nose-y);
      pixel(ctx,x-half,nose+1,half*2,1,'#aeb39c');
      for(const side of [-1,1]) {
        const u=x+side*(half-10);
        diamond(ctx,u,y+3.5,6,2.5,'#395951');
        diamond(ctx,u,y+3.5,4,1.5,'#ebc17c');
        diamond(ctx,u,y+3.5,2,1,'#46746b');
      }
    }
    for(const side of [-1,1]) {
      const edge=x+side*half;
      const shade=ctx.createLinearGradient(edge,0,edge-side*15,0);
      shade.addColorStop(0,side<0?'#172c34ca':'#1c34358a');
      shade.addColorStop(1,'#243e3b00');
      ctx.fillStyle=shade;
      ctx.fillRect(edge-side*15,y,side*15,end-y);
      const chip=x+side*(9+random()*(half-21));
      pixel(ctx,chip,nose-1,1+random()*4,1,'#707b68');
      if(random()<.35) outline(ctx,[[chip,nose],[chip+2,nose-3],[chip+1,y]],'#55655c9c',1,false);
    }
    if(i%5===2) {
      diamond(ctx,x,nose+1,7,2,'#234543');
      diamond(ctx,x,nose+1,4,1.5,'#d3bb81');
    }
  }
  drawMasonryCheeks(ctx,stair,cheek,ascentStone);
  for(const side of [-1,1]) carvedCoping(ctx,stair,side,cheek);
}

function baluster(ctx,x,y,terminal) {
  const height=terminal?21:16;
  ctx.save();
  ctx.translate(x,y);
  ellipse(ctx,'#1a303b73',2,2,8,3);
  stoneCourse(ctx,0,6,6,2,0,4,jadeStone);
  stoneCourse(ctx,0,4.5,5,2,4,height,shale);
  jewel(ctx,0,2-height/2,1.4,2.4,'#daba77');
  stoneCourse(ctx,0,6.5,6,2,height-1,height+2,jadeStone);
  if(terminal) jewel(ctx,0,-height-4,2.8,4.8,'#9eefd0');
  ctx.restore();
}

function parapet(ctx,points) {
  const raised=h=>points.map(([x,y])=>[x,y-h]);
  for(const [height,width,color] of [[1,9,'#254341'],[4,6,'#657f71'],[7,5,'#304f4c'],
    [10,4,'#496963'],[13,4,'#203a3c'],[15,3,'#94a994'],[16,1,'#e0d2a4']]) {
    outline(ctx,raised(height),color,width,false);
  }
}

function landingRail(ctx,{a,b,y}) {
  const count=Math.max(1,Math.round((b-a)/36));
  const span=(b-a)/count;
  parapet(ctx,[[a,y],[b,y]]);
  for(let i=0;i<count;i++) {
    const x=a+(i+.5)*span;
    pixel(ctx,x-span/2,y-9,span,1,'#af935b');
    diamond(ctx,x,y-9,8,4,'#c3a46a');
    diamond(ctx,x,y-9,6,3,'#1c3e40');
    diamond(ctx,x,y-9,2,2,'#91dab6');
  }
  for(let i=0;i<=count;i++) baluster(ctx,a+i*span,y,i===0 || i===count);
}

function landingSides(ctx,{x,y,w,h}) {
  for(const side of [-1,1]) {
    const edge=side<0?x:x+w;
    const inset=d=>edge-side*d;
    const corners=[[inset(17),y+4],[inset(5),y+17],[inset(5),y+h-18],[inset(17),y+h-9]];
    parapet(ctx,corners);
    for(const [px,py] of corners) baluster(ctx,px,py,false);
  }
}

export function lowerShelves(ctx,land) {
  const rng=randomFrom(21931);
  const {x,y,w,h}=entranceCourt;
  for(let n=0;n<605;n++) {
    const px=1290+rng()*820,py=ascentY(1870)+rng()*350;
    const margin=land.marginAt(px,py);
    if(margin<8 || land.biomeAt(px,py)!==0 || Math.abs(px-axis)<75 ||
      (px>x-15 && px<x+w+15 && py<y+h+18)) continue;
    const r=3+rng()*Math.min(15,margin*.5);
    if(n%5===0 && margin>r+8) {
      const d=r*.34;
      const face=[[-1,0],[-.58,-.8],[.25,-1],[.93,-.25],[.8,.57],[0,1],[-.76,.6]]
        .map(([u,v])=>[px+u*r,py+(v+rng()*.19)*d]);
      polygon(ctx,'#1e33338c',face.map(([u,v])=>[u+1,v+2]));
      polygon(ctx,rng()<.5?'#64766a':'#627374',face);
      outline(ctx,face.slice(0,4),'#b9c3a890',1,false);
      outline(ctx,face.slice(4),'#364944',1,false);
    } else if(n%6===0) sedge(ctx,px,py,rng,true);
    for(let j=0;j<9;j++) {
      pixel(ctx,px+(rng()-.5)*r*2,py+(rng()-.5)*r,1+rng()*3,1,
        j%3?'#213f4080':'#bbc59b87');
    }
  }
  // Bake the fallen needles and blossoms into the grass, behind the footpaths.
  for(const tree of ascentTrees) {
    if(tree.y<shelfBounds.y) continue;
    const flower=tree.kind==='osmanthus',radius=tree.size*39;
    const cx=tree.x+tree.lean*radius*.24;
    wash(ctx,cx,tree.y,radius,radius*.44,flower?'#56603496':'#102e2fbf');
    for(let i=0;i<radius*1.8;i++) {
      const a=rng()*Math.PI*2,d=radius*Math.sqrt(rng());
      const px=cx+d*Math.cos(a),py=tree.y+d*Math.sin(a)*.42;
      if(land.marginAt(px,py)<9) continue;
      if(i%16===0) sedge(ctx,px,py,rng,true);
      else pixel(ctx,px,py,1+rng()*2,1,flower && i%3===0?'#ffe8a394':i%2?'#89a36080':'#203e37bb');
    }
  }
  for(const side of [-1,1]) {
    const path=side<0
      ? [[166,1964,16],[191,1978,17],[207,2019,18],[185,2052,15],[149,2063,14],
        [122,2066,15],[79,2078,16],[52,2079,16]]
      : [[166,1963,13],[187,1967,13],[190,2005,12],[178,2058,14],[117,2069,15],
        [83,2068,15],[52,2073,17]];
    footpath(ctx,path.map(([dx,py,r])=>[axis+side*dx,ascentY(py),r]),513+side,
      ['#989a7840','#889786c9','#9a9f8ac7']);
    wash(ctx,axis+side*152,ascentY(1971),39,60,'#152e3788');
  }
  wash(ctx,axis,ascentY(2040),210,26,'#142832ad');
}

// Keep stonework out of the 1x terrain tiles so zoom reveals the carving.
export function drawAscent(ctx) {
  const bottom=entranceCourt.y+entranceCourt.h;
  entryTrail(ctx,entranceSteps.bottom-2,ascentY(2143));
  approachThreshold(ctx);
  wash(ctx,axis,bottom+courtDrop,211,26,'#0f222dda');
  cutDeck(ctx,entranceCourt,true);
  courtSteps(ctx,bottom);
  const gate=entranceGateY;
  polygon(ctx,'#172b3059',[[1587,gate-24],[1802,gate-24],[1821,gate+1],[1598,gate+1]]);
  for(const side of [-1,1]) {
    const px=axis+side*74;
    wash(ctx,px,gate-4,42,18,'#122328b0');
  }
  for(const [lampX,lampY] of ascentLamps) {
    for(const [dy,color] of [[3,'#203939'],[0,'#879887'],[-2,'#4a6358']]) {
      polygon(ctx,color,beveled(lampX,lampY-3+dy,18,9,6));
    }
  }
  for(const stair of ascentFlights) stairFoundation(ctx,stair);
  for(const landing of ascentLandings) {
    cutDeck(ctx,landing);
    landingInlay(ctx,landing);
    landingSides(ctx,landing);
    for(const rail of landingRails(landing)) landingRail(ctx,rail);
  }
  for(const stair of ascentFlights) treadAndCheek(ctx,stair);
}
