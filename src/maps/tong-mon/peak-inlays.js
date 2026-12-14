import {ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {ascentCheek,ascentFlights} from './ascent-layout.js';
import {drawCitadelCourtFloor} from './citadel-court-art.js';
import {roads,stairPitch,stairRiserHeight} from './layout.js';
import {drawHerbGardenMotion} from './herb-garden-art.js';
import {stairHalfWidthAt,sealPlaza,swordPlaza,swordPondAt} from './island-layout.js';
import {citadelFlights,courtAxis,courtStairs,lowerCourt,ring,upperCourt} from './plaza-layout.js';
import {herbBrook,herbBrookCrossing,herbKiln} from './valley-layout.js';
import {cloudMark,arc,beveled,diamond,outline,poolGlints,sealInlay,TAU,wash} from './inlay-art.js';

const jade=['#224b4c9c','#314b4b','#baad7f','#deefc7'];
const imperial=['#4d504a9c','#515655','#e1c387','#faf0c4'];
const silver=['#294d62a0','#3d6274','#9ec9cb','#e2f6ed'];
const violet=['#433952aa','#484059','#c4abcd','#e6cce8'];

function stairMetal(ctx,stairs,colors) {
  const [,edge,metal]=colors;
  for(const stair of stairs) {
    const {x,top,bottom}=stair;
    const step=stairPitch(stair);
    for(const side of [-1,1]) {
      for(let row=0;row<Math.round((bottom-top)/step);row++) {
        const y=top+Math.round(row*step),end=top+Math.round((row+1)*step);
        const nose=end-stairRiserHeight(end-y);
        const px=x+side*(stair.ascent?stairHalfWidthAt(stair,y)-6:stair.width/2-7);
        pixel(ctx,px-2,y,4,nose-y,edge+'aa');
        pixel(ctx,px,y,1,nose-y,metal+'99');
        pixel(ctx,px-2,nose-1,4,1,metal);
      }
    }
  }
}


export function drawAscentInlays(ctx) {
  stairMetal(ctx,ascentFlights,jade);
  for(const [x,y] of stairLights) lantern(ctx,x,y);
}


const stairLights=ascentFlights.slice(1).flatMap((stair,index)=>{
  const {x,top,bottom}=stair;
  // Leave room for the eaves of Sơn Môn and the upper signpost.
  const start=top+(index===1?43:8);
  const end=bottom-3;
  const runs=Math.max(1,Math.round((end-start)/81));
  return Array.from({length:runs+1},(_,i)=>start+(end-start)*i/runs)
    .flatMap(y=>[-1,1].map(side=>[x+side*(stairHalfWidthAt(stair,y)+ascentCheek/2),Math.round(y)]));
});

function lantern(ctx,x,y) {
  ellipse(ctx,'#142d3199',x+2,y,10,4);
  for(const [dy,w,h,face,cap] of [[0,8,5,'#273e40','#97a995'],[-4,6,4,'#46695e','#c4ac72'],
    [-7,4,12,'#294841','#73917d'],[-17,7,4,'#473d30','#e1b970']]) {
    pixel(ctx,x-w,y+dy-h,w*2,h,face);
    pixel(ctx,x-w+1,y+dy-h,2,h,'#bed0aa88');
    polygon(ctx,cap,beveled(x,y+dy-h,w,2,1));
  }
  diamond(ctx,x,y-12,2,4,'#eac67e');
  for(const side of [-1,1]) {
    const claw=[[x,y-19],[x+side*7,y-22],[x+side*9,y-28],[x+side*4,y-24]];
    polygon(ctx,'#33504b',claw);
    outline(ctx,claw,'#c39a59');
  }
  diamond(ctx,x,y-27,6,10,'#193839');
  diamond(ctx,x,y-27,5,9,'#edc47b');
  diamond(ctx,x,y-27,4,8,'#198e82');
  polygon(ctx,'#94ffdc',[[x,y-34],[x-4,y-27],[x,y-20]]);
  diamond(ctx,x,y-27,1.7,5,'#ecffe3');
  wash(ctx,x,y-26,23,24,'#52ffc055');
}

export function stairGlow(ctx,time) {
  // Stagger the banks so only the thin trailing wisps overlap the steps.
  for(const [x,y,side] of [[1700,1429,-1],[1558,1592,1],[1558,1724,-1],[1700,1860,1]]) {
    const phase=time*.29+y;
    const drift=side*(85+49*Math.sin(phase));
    for(let i=0;i<7;i++) {
      const px=x+drift+side*(i*17-46);
      const py=y+Math.sin(phase*2+i*.71)*6+i*1.8;
      wash(ctx,px,py,49+i*4,6+i*2,i<3?'#d8faff15':'#c3eeff24');
    }
  }
  for(const [x,y] of stairLights) {
    const phase=time*1.6+x*.04+y*.02;
    wash(ctx,x,y-27,15+3*Math.sin(phase),18,'#81ffda64');
    for(let i=0;i<3;i++) {
      const age=(time*.32+i/3+y*.11)%1;
      const px=x+Math.sin(phase+i*4+age*2)*(4+age*6);
      diamond(ctx,px,y-26-age*29,Math.sin(age*Math.PI),2*Math.sin(age*Math.PI),i?'#afffe4':'#ffe3a2');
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
  avenue(ctx,courtAxis,citadelFlights.at(-1).bottom+11,746,98,imperial);
  stairMetal(ctx,courtStairs.filter(stair=>!stair.painted),imperial);
  sealInlay(ctx,courtAxis,1235,52,28,imperial);
  cloudMark(ctx,courtAxis,1240,30,'#fbdf9f');
  drawCitadelCourtFloor(ctx);
  for(const [x,y] of [[1387,1235],[2013,1235],[1980,703]]) {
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
  for(const [dx,dy] of [[-178,0],[178,0],[0,117]]) {
    diamond(ctx,x+dx,y+dy,14,6,'#50797a');
    diamond(ctx,x+dx,y+dy,9,3,'#c7e5cf');
  }
}

function drawHerbCourts(ctx) {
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
  for(const [px,py] of sealPlaza.braziers) {
    wash(ctx,px,py,49,26,'#ea9f6666');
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
}

export const peakInlays=[
  {bounds:{x:1168,y:554,w:1062,h:788},paint:drawHeavenCourt},
  {bounds:{x:485,y:712,w:600,h:381},paint:drawSwordCourt,motion:swordMotion},
  {bounds:{x:355,y:1388,w:744,h:388},paint:drawHerbCourts,motion:drawHerbGardenMotion},
  {bounds:{x:3040,y:502,w:632,h:288},paint:drawLibraryCourt,
    motion:(ctx,time)=>movingArc(ctx,3500,637,72,48,time,'#f5e4ff99')},
  {bounds:{x:2636,y:1264,w:418,h:224},paint:drawAbyssCourt}
];

export const peakMotes=[
  [1626,1503,137,40,'jade',18],[1698,674,341,98,'dawn',34],
  [785,916,263,121,'jade',29],[750,1544,275,117,'leaf',26],
  [3414,632,278,96,'lilac',28],[2845,1362,186,119,'lilac',28]
];
