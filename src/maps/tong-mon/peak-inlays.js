import {detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {ascentFlights,ascentLandings,landingRails} from './ascent-layout.js';
import {herbBeds,herbGarden,roads,stairPitch} from './layout.js';
import {islandCompounds,islandPools,libraryPond,sealPlaza,swordPlaza,swordPondAt} from './island-layout.js';
import {courtAxis,courtStairs,lowerCourt,ring,upperCourt} from './plaza-layout.js';
import {herbBrook,herbBrookCrossing,herbKiln} from './valley-layout.js';
import {arc,beveled,diamond,outline,path,poolGlints,sealInlay,TAU,wash} from './inlay-art.js';

const jade=['#224b4c9c','#314b4b','#baad7f','#deefc7'];
const imperial=['#4d504a9c','#515655','#e1c387','#faf0c4'];
const silver=['#294d62a0','#3d6274','#9ec9cb','#e2f6ed'];
const violet=['#433952aa','#484059','#c4abcd','#e6cce8'];
const abyss=['#25223899','#373548','#9da9c3','#c6dded'];

function stairMetal(ctx,stairs,colors) {
  const [,edge,metal]=colors;
  for(const stair of stairs) {
    const {x,width,top,bottom}=stair;
    const step=stairPitch(stair);
    for(const side of [-1,1]) {
      const px=x+side*(width/2-7);
      pixel(ctx,px-2,top,4,bottom-top,edge+'aa');
      pixel(ctx,px,top,1,bottom-top,metal+'99');
      for(let y=top+step*.6;y<bottom;y+=step) pixel(ctx,px-2,y,4,1,metal);
    }
  }
}

function cloudMark(ctx,x,y,size,color) {
  const points=[[-1,.3],[-.78,0],[-.50,0],[-.32,-.34],[.06,-.36],
    [.25,-.70],[.69,-.61],[.89,-.32],[.68,-.06],[.37,-.16],[.34,-.34],[.53,-.37]];
  outline(ctx,points.map(([a,b])=>[x+a*size,y+b*size]),color,1.4,false);
}

function drawAscentInlays(ctx) {
  stairMetal(ctx,ascentFlights.slice(1),jade);
  for(const landing of ascentLandings) {
    const {x,y,w,h,exits}=landing, center=(exits[0]+exits[1])/2;
    const ribbon=beveled(x+w/2,y+h/2,w/2-12,h/2-9,10);
    outline(ctx,ribbon,'#536a61',3);
    outline(ctx,ribbon,'#d5c28e9c');
    sealInlay(ctx,center,y+h/2,25,11,jade,4);
    cloudMark(ctx,center,y+h/2+3,14,'#e0cb9d');
    for(const {a,b,y:py} of landingRails(landing)) {
      pixel(ctx,a+3,py+1,b-a-6,1,'#d9c891aa');
      for(const px of [a+9,b-9]) {
        wash(ctx,px,py,20,11,'#c0e9a855');
        diamond(ctx,px,py-10,3,6,'#426e5b');
        diamond(ctx,px,py-11,2,4,'#cbe5a9');
      }
    }
  }
}

function avenue(ctx,x,from,to,rx,colors) {
  const [,edge,metal]=colors;
  for(const side of [-1,1]) {
    const px=x+side*(rx-10);
    pixel(ctx,px-1,from,3,to-from,edge+'99');
    pixel(ctx,px,from,1,to-from,metal+'bb');
    for(let y=from+11;y<to-4;y+=19) diamond(ctx,px,y,4,2,metal);
  }
}

function drawHeavenCourt(ctx) {
  const {x,y,w,h}=lowerCourt;
  const rim=beveled(x+w/2,y+h/2,w/2-14,h/2-10,15);
  outline(ctx,rim,'#6f71607f',2);
  avenue(ctx,courtAxis,1183,1297,80,imperial);
  avenue(ctx,courtAxis,569,746,98,imperial);
  stairMetal(ctx,courtStairs.filter(stair=>!stair.painted),imperial);
  sealInlay(ctx,courtAxis,1235,52,28,imperial);
  cloudMark(ctx,courtAxis,1240,30,'#fbdf9f');
  sealInlay(ctx,courtAxis,665,67,36,jade,12);
  cloudMark(ctx,courtAxis-13,668,29,'#e4d2a4');
  cloudMark(ctx,courtAxis+17,674,21,'#c0dbce');
  for(const [x,y] of [[1387,1235],[2013,1235],[1592,665],[1808,665],[1980,703]]) {
    wash(ctx,x,y,48,24,'#ffc8796c');
  }
  for(const side of [-1,1]) {
    const x=courtAxis+side*318;
    cloudMark(ctx,x,581,50,'#e4d0a990');
    cloudMark(ctx,x,597,33,'#7f9d9677');
    outline(ctx,[[x-78,615],[x+78,615]],'#af99796f',1,false);
  }
  const upperRim=beveled(courtAxis,680,upperCourt.w/2-19,97,16);
  outline(ctx,upperRim,'#e1cd986c');
  arc(ctx,ring.x,ring.y,ring.rx-16,ring.ry-13,0,TAU,'#e3ba85af',1.5);
  arc(ctx,ring.x,ring.y,ring.rx-21,ring.ry-17,0,TAU,'#4937358a',2);
}

function clipCells(ctx,{x,y,w,h},contains) {
  ctx.beginPath();
  for(let py=y;py<y+h;py+=2) {
    let from;
    for(let px=x;px<=x+w;px+=2) {
      if(px<x+w && contains(px+1,py+1)) from??=px;
      else if(from!==undefined) {
        ctx.rect(from,py,px-from,2);
        from=undefined;
      }
    }
  }
  ctx.clip();
}

function drawSwordCourt(ctx) {
  const {x,y,platform}=swordPlaza;
  ctx.save();
  clipCells(ctx,platform,swordPondAt);
  const random=randomFrom(90215);
  for(const dx of [-174,174]) for(const dy of [-99,81]) {
    wash(ctx,x+dx,y+dy,110,71,'#429c99a6');
    poolGlints(ctx,x+dx,y+dy,100,68,random,34,'#b4f0d257');
  }
  ctx.restore();
  arc(ctx,x,y,185,100,0,TAU,'#426972c6',2);
  arc(ctx,x,y,178,95,0,TAU,'#d5e5c28f');
  sealInlay(ctx,x,y+23,79,45,silver,12);
  // Twin blades engraved in the slate, clear of the training posts.
  for(const side of [-1,1]) {
    const blade=[[0,-29],[4,-20],[3,9],[13,9],[13,12],[3,13],[2,24],[-2,24],
      [-3,13],[-13,12],[-13,9],[-3,9],[-4,-20]];
    ctx.save();
    ctx.translate(x+side*7,y+22);
    ctx.rotate(side*.66);
    polygon(ctx,'#79a5a8',blade);
    outline(ctx,blade,'#d5ead3b5');
    pixel(ctx,-1,-24,1,31,'#e3f2d9aa');
    ctx.restore();
  }
  stairMetal(ctx,[islandCompounds.sword.stair],silver);
  for(const [dx,dy] of [[-178,0],[178,0],[0,117]]) {
    diamond(ctx,x+dx,y+dy,14,6,'#50797a');
    diamond(ctx,x+dx,y+dy,9,3,'#c7e5cf');
  }
}

function pondSurface(ctx,{x,y,rx,ry,outline:bank},color,seed) {
  ctx.save();
  if(bank) path(ctx,bank);
  else {
    ctx.beginPath();
    ctx.ellipse(x,y,rx-3,ry-3,0,0,TAU);
  }
  ctx.clip();
  wash(ctx,x-rx*.3,y-ry*.42,rx*1.28,ry*1.28,color);
  poolGlints(ctx,x,y,rx*.87,ry*.85,randomFrom(seed),57,'#cbe8e367');
  ctx.restore();
}

const herbs=[
  ['#426647','#7fa768','#cad784'],['#3e6760','#72a38b','#c5edde'],['#67524a','#b37368','#e4a597']
];

function drawHerbCourts(ctx) {
  const pond=islandPools.find(item=>item.theme==='herb');
  pondSurface(ctx,pond,'#75c3919a',1517);
  const {x,y,w,h,axis}=herbGarden;
  outline(ctx,beveled(x+w/2,y+h/2,w/2-8,h/2-9,8),'#d1c58c9b',1.3);
  sealInlay(ctx,axis,y+17,18,8,jade,4);
  for(const {x,y,w,h,kind} of herbBeds) {
    const [dark,leaf,bloom]=herbs[kind];
    const random=randomFrom(x*29+y*17);
    const top=beveled(x,y,w/2-9,h/2-7,7);
    outline(ctx,top,leaf+'bb',1.4);
    for(let i=0;i<41;i++) {
      const px=x+(random()-.5)*(w-25),py=y+(random()-.5)*(h-20);
      ellipse(ctx,dark,px+1,py,3,1.5);
      detailLine(ctx,px,py,px+(i%2?3:-3),py-3,leaf);
      if(i%3===0) pixel(ctx,px-1,py-4,2,2,bloom);
    }
  }
  ctx.save();
  const crossing=herbBrookCrossing;
  ctx.beginPath();
  ctx.rect(355,1388,744,388);
  ctx.rect(crossing.x,crossing.y,crossing.w,crossing.h);
  ctx.clip('evenodd');
  ctx.lineJoin='round';
  outline(ctx,herbBrook,'#a7dfc292',2,false);
  ctx.restore();
  wash(ctx,herbKiln.x,herbKiln.y,37,21,'#efb16c80');
}

function drawLibraryCourt(ctx) {
  pondSurface(ctx,libraryPond,'#8f9cd298',5050);
  const {stair}=islandCompounds.library;
  stairMetal(ctx,[stair],violet);
  const x=3500,y=637;
  sealInlay(ctx,x,y,73,49,violet,12);
  const stars=[[-46,6],[-35,-16],[-11,-13],[-5,5],[17,3],[29,-15],[43,0],[23,19],
    [3,26],[-5,5],[-26,21],[-46,6]].map(([a,b])=>[x+a,y+b]);
  outline(ctx,stars,'#bfc9e8b6',1.35,false);
  for(const [px,py] of stars) diamond(ctx,px,py,3,3,'#e7e3fc');
  wash(ctx,x,y,65,45,'#a7a7d844');
  for(const [px,py] of [[3438,546],[3561,546],[3153,681],[3404,708]]) {
    wash(ctx,px,py+2,32,16,'#e5acd170');
  }
  const route=roads.find(road=>road.surface==='library');
  for(const [px,py] of route.points.slice(1,-1)) {
    diamond(ctx,px,py,9,4,'#4c4565a8');
    diamond(ctx,px,py,6,2.5,'#d2b5d6');
  }
}

function drawAbyssCourt(ctx) {
  const {x,y,braziers}=sealPlaza;
  ctx.save();
  ctx.beginPath();
  ctx.rect(2525,1137,661,534);
  ctx.moveTo(x+37,y);
  ctx.ellipse(x,y,37,21,0,0,TAU);
  ctx.clip('evenodd');
  wash(ctx,x,y-8,175,101,'#233153aa');
  sealInlay(ctx,x,y-1,117,73,abyss,12);
  for(let i=0;i<6;i++) {
    const a=i*TAU/6, arcStart=a+.08,arcEnd=a+.56;
    arc(ctx,x,y-1,124,78,arcStart,arcEnd,'#b3bbdfa0',2);
    arc(ctx,x,y-1,130,82,arcStart,arcEnd,'#7160a1ad');
  }
  for(const [a,b] of [[0,-92],[-91,-48],[91,-48],[-88,53],[88,53],[0,88]]) {
    const px=x+a,py=y+b;
    diamond(ctx,px,py,9,5,'#222738');
    diamond(ctx,px,py,5,3,'#9cbacf');
  }
  ctx.restore();
  for(const [px,py] of [...braziers,[2770,1626],[2920,1626]]) {
    wash(ctx,px,py,49,26,'#ea9f6666');
    arc(ctx,px,py,23,11,0,TAU,'#b89d8d82',1.3);
  }
  wash(ctx,x,y,67,35,'#8adee681');
  for(const [px,py] of [[2708,1216],[3004,1198],[2650,1368],[3089,1335],[2595,1459],[3096,1536]]) {
    const root=[[px-14,py+9],[px-3,py],[px-1,py-9],[px+10,py-14],[px+18,py-28]];
    outline(ctx,root,'#272132',5,false);
    outline(ctx,root,'#9679bb96',1.7,false);
    detailLine(ctx,px-1,py-9,px+5,py-16,'#b197cbb5');
    wash(ctx,px+2,py-8,22,18,'#b08ee84f');
  }
}

function movingArc(ctx,x,y,rx,ry,time,color,count=2) {
  for(let i=0;i<count;i++) {
    const angle=time*.24+i*TAU/count;
    arc(ctx,x,y,rx,ry,angle,angle+.34,color,1.6);
  }
}

function swordMotion(ctx,time) {
  const {x,y}=swordPlaza;
  movingArc(ctx,x,y+23,78,44,time,'#d0f7e4a8');
  for(let i=0;i<22;i++) {
    const px=x-267+(i*73)%534+Math.sin(time*.68+i)*8,py=y-152+(i*41)%267;
    if(swordPondAt(px,py) && swordPondAt(px+8,py)) pixel(ctx,px,py,8,1,'#b0f9e276');
  }
}

function herbMotion(ctx,time) {
  for(const {x,y,w,h,kind} of herbBeds) {
    const bloom=herbs[kind][2];
    for(let i=0;i<8;i++) {
      const px=x-w*.36+(i*39)%(w*.72),py=y-h*.32+(i*13)%(h*.64);
      const level=Math.sin(time*.73+i+x);
      if(level>.1) pixel(ctx,px,py,1+(i%2),1,level>.8?bloom:bloom+'85');
    }
  }
}

function abyssMotion(ctx,time) {
  const {x,y}=sealPlaza;
  movingArc(ctx,x,y-1,117,73,time,'#a7dfea99',3);
  movingArc(ctx,x,y-1,89,55,-time*.7,'#c5aedb99');
}

export const peakInlays=[
  {bounds:{x:1430,y:1348,w:410,h:507},paint:drawAscentInlays},
  {bounds:{x:1168,y:554,w:1062,h:788},paint:drawHeavenCourt},
  {bounds:{x:485,y:712,w:600,h:381},paint:drawSwordCourt,motion:swordMotion},
  {bounds:{x:355,y:1388,w:744,h:388},paint:drawHerbCourts,motion:herbMotion},
  {bounds:{x:3040,y:502,w:632,h:288},paint:drawLibraryCourt,
    motion:(ctx,time)=>movingArc(ctx,3500,637,72,48,time,'#f5e4ff99')},
  {bounds:{x:2525,y:1137,w:661,h:534},paint:drawAbyssCourt,motion:abyssMotion}
];

export const peakMotes=[
  [1626,1503,137,30,'#d0e8bd',14],[1698,674,341,98,'#f5ddb1',24],
  [785,916,263,121,'#ccf6e4',19],[750,1544,275,117,'#e1f2b6',22],
  [3414,632,278,96,'#dbdbf8',21],[2845,1362,186,119,'#d0c0ef',24]
];
