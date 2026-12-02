export const courtAxis=1700;
export const greatGateY=1334;
export const mainHallY=551;
export const mainHallWidth=920;
export const hallCliff={x:courtAxis-530,y:-175,w:1060,h:863};
export const hallRidge={id:'thien-mon',x:courtAxis,y:269,rx:510,ry:298};
export const skywalk={
  y:594,width:44,
  west:{x:2143,y:564,w:76,h:60},
  east:{x:2274,y:564,w:80,h:60}
};
export const grounds={x:1170,y:480,w:1060,h:855};
export const lowerCourt={x:1285,y:1130,w:830,h:205};
export const mainCourt={x:1170,y:795,w:1060,h:350};
export const upperCourt={x:1194,y:480,w:1012,h:323};
export const terraces=[lowerCourt,mainCourt,upperCourt];

export const ritual={x:courtAxis,y:970,rx:202,ry:111,deckX:107,deckY:58};
export const ritualTablet={id:'ritual',x:courtAxis+26,y:952,label:'Đọc bia Minh Tâm'};
export const ring={x:2082,y:966,rx:116,ry:74};
export const gardens=[
  {x:1269,y:903,w:169,h:120},
  {x:1297,y:603,w:168,h:88},
  {x:1935,y:603,w:168,h:88}
];
export const galleries=[1363,1805].map(x=>({x,y:744,w:232,h:54}));
export const bellArch={type:'bell-arch',x:courtAxis,y:738,width:173,style:'precinct'};
export const hallFoundation={x:courtAxis-mainHallWidth/2+3,y:515,w:mainHallWidth-6,h:40};
export const bellFootings=[-72,33].map(dx=>({x:bellArch.x+dx-4,y:bellArch.y-13,w:47,h:16}));
export const gatePavilions=[1387,2013].map(x=>({type:'pavilion',x,y:1243,width:134,style:'precinct'}));
export const gardenTrees=[{x:1238,y:1048,seed:81648},
  {x:1497,y:659,seed:86713},{x:1903,y:659,seed:87228}];
export const braziers=[857,1083].flatMap(y=>[-132,132].map(dx=>({type:'brazier',x:courtAxis+dx,y})));
const bridgeRailWidth=6;

const {x:cx,y:cy,rx,ry,deckX,deckY}=ritual;
const bridgeHalf=32, crossHalf=22;
export const bridgesToRitual=[
  {x:cx-bridgeHalf,y:cy-ry-9,w:bridgeHalf*2,h:ry-deckY+19},
  {x:cx-bridgeHalf,y:cy+deckY-10,w:bridgeHalf*2,h:ry-deckY+19},
  {x:cx-rx-28,y:cy-crossHalf,w:rx-deckX+39,h:crossHalf*2},
  {x:cx+deckX-11,y:cy-crossHalf,w:rx-deckX+39,h:crossHalf*2}
];
export const ritualBridgeRails=bridgesToRitual.flatMap(({x,y,w,h},i)=>{
  const trim=bridgeRailWidth;
  if(i<2) {
    const top=Math.max(y+7,cy-ry+8), bottom=Math.min(y+h-7,cy+ry-8);
    return [x,x+w-trim].map(left=>({x:left,y:top,w:trim,h:bottom-top}));
  }
  const left=Math.max(x+6,cx-rx+8), right=Math.min(x+w-6,cx+rx-8);
  return [y,y+h-trim].map(top=>({x:left,y:top,w:right-left,h:trim}));
});

const palaceStairs={x:courtAxis,top:759,bottom:859,width:160,run:10};
const sideStairs=[1305,2095].map(x=>({x,top:788,bottom:848,width:68,run:10}));
const entranceStairs={x:courtAxis,top:1120,bottom:1180,width:126,run:10};
const hallSteps={x:courtAxis,top:mainHallY-103,bottom:mainHallY,width:208,run:8,painted:true};
export const arenaStairs={x:ring.x,top:ring.y+ring.ry-8,bottom:ring.y+ring.ry+22,width:76,run:10};
export const courtStairs=[
  palaceStairs,...sideStairs,entranceStairs,
  {x:courtAxis,top:1298,bottom:1338,width:120,run:10},hallSteps,arenaStairs
];

export function galleryPosts({x,y,w,h}) {
  return Array.from({length:7},(_,i)=>({x:x+10+i*(w-20)/6-5,y:y+h-5,w:10,h:6}));
}

function steppedWall(left,right,y,depth,openings) {
  const spans=[];
  for(const {x,width} of openings) {
    spans.push({x:left,y,w:x-width/2-8-left,h:depth});
    left=x+width/2+8;
  }
  spans.push({x:left,y,w:right-left,h:depth});
  return spans;
}

export const courtWalls=[
  ...steppedWall(1194,2206,803,37,[sideStairs[0],palaceStairs,sideStairs[1]]),
  ...steppedWall(1285,2115,1130,29,[entranceStairs]),
  {x:1170,y:820,w:10,h:66},{x:1170,y:941,w:10,h:177},
  {x:2220,y:815,w:10,h:116},{x:2220,y:996,w:10,h:123},
  {x:1194,y:501,w:10,h:260},
  {x:2196,y:501,w:10,h:skywalk.west.y-501},
  {x:2196,y:skywalk.west.y+skywalk.west.h,w:10,h:160},
  {x:1290,y:1183,w:10,h:56},{x:2100,y:1193,w:10,h:99},
  {x:1290,y:1310,w:10,h:25}
];
export const courtRails=courtWalls.filter(({w})=>w>12).map(({x,y,w})=>({x,y:y-7,w,h:7}));

export const plazaObstacles=[
  ...courtWalls,...courtRails,...ritualBridgeRails,...galleries.flatMap(galleryPosts),
  ...courtStairs.flatMap(({x,width,top,bottom})=>
    [x-width/2-10,x+width/2].map(left=>({x:left,y:top,w:10,h:bottom-top}))),
  ...bellFootings,
  ...steppedWall(hallFoundation.x,hallFoundation.x+hallFoundation.w,hallSteps.top,
    hallFoundation.y+hallFoundation.h-hallSteps.top,[hallSteps]),
  {x:upperCourt.x-30,y:0,w:upperCourt.w+60,h:hallSteps.top},
  {x:hallCliff.x,y:hallSteps.top,w:hallFoundation.x-hallCliff.x,h:88},
  {x:hallFoundation.x+hallFoundation.w,y:hallSteps.top,
    w:hallCliff.x+hallCliff.w-hallFoundation.x-hallFoundation.w,h:91},
  ...braziers.map(({x,y})=>({x:x-9,y:y-5,w:18,h:7})),
  ...gardenTrees.map(({x,y})=>({x:x-18,y:y-11,w:36,h:21})),
  {x:ritualTablet.x-8,y:ritualTablet.y-5,w:16,h:6}
];

export function insideCourt(x,y,{x:left,y:top,w,h},padding=0) {
  return x>=left-padding && x<=left+w+padding && y>=top-padding && y<=top+h+padding;
}

export function inRitualWater(x,y) {
  const dx=x-ritual.x,dy=y-ritual.y;
  return (dx/(ritual.rx-4))**2+(dy/(ritual.ry-3))**2<1 &&
    (dx/ritual.deckX)**2+(dy/ritual.deckY)**2>1 &&
    !bridgesToRitual.some(bridge=>insideCourt(x,y,bridge));
}

export function pavilionPlatform({x,y}) {
  return [[-48,-37],[48,-37],[58,-27],[58,-22],[46,-13],[32,-9],
    [-32,-9],[-46,-13],[-58,-22],[-58,-27]].map(([dx,dy])=>[x+dx,y+dy]);
}

const pavilionPlatforms=gatePavilions.map(pavilionPlatform);

export function hitsPavilionBase(x,y) {
  return pavilionPlatforms.some(outline=>outline.every(([ax,ay],i)=>{
    const [bx,by]=outline[(i+1)%outline.length];
    return (bx-ax)*(y-ay)-(by-ay)*(x-ax)>=0;
  }));
}

export function hitsArenaEdge(x,y) {
  if(insideCourt(x,y,{x:arenaStairs.x-arenaStairs.width/2,y:arenaStairs.top,
    w:arenaStairs.width,h:arenaStairs.bottom-arenaStairs.top})) return false;
  const dx=Math.abs(x-ring.x),dy=Math.abs(y-ring.y);
  const inside=(width,depth)=>{
    const a=dx/width,b=dy/depth;
    return a<=1 && b<=1 && a*.54+b*.37<=.7102;
  };
  return inside(ring.rx+2,ring.ry+5) && !inside(ring.rx-8,ring.ry-9);
}
