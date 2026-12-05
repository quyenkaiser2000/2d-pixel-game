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

export const ritual={x:courtAxis,y:972,rx:253,ry:114};
export const ritualPonds=[-181,181].map(dx=>{
  const pond={x:courtAxis+dx,y:972,rx:66,ry:101,chamfer:18};
  return {...pond,outline:ritualPondOutline(pond)};
});
export const ritualTablet={id:'ritual',x:courtAxis-93,y:897,label:'Đọc bia Thiên Môn'};
export const ring={x:2082,y:966,rx:116,ry:74};
export const gardens=[
  {x:1318,y:615,w:143,h:65},
  {x:1939,y:598,w:140,h:57},
  {x:1270,y:966,w:135,h:60}
];
export const galleries=[1347,1906].map(x=>({x,y:735,w:152,h:54}));
export const bellArch={type:'bell-arch',x:1980,y:703,width:153,style:'precinct'};
export const hallFoundation={x:courtAxis-mainHallWidth/2+3,y:515,w:mainHallWidth-6,h:40};
export const bellFootings=[-.31,.31].map(dx=>({x:bellArch.x+bellArch.width*dx-18,y:bellArch.y-13,w:36,h:16}));
export const gatePavilions=[1387,2013].map(x=>({type:'pavilion',x,y:1236,width:134,style:'precinct'}));
export const gardenTrees=gardens.map(({x,y,w,h},i)=>({
  x:x+w/2,y:y+h/2+1,seed:81648+i*1039,size:i===2?1.18:1.22
}));
export const braziers=[864,1082].flatMap(y=>[-103,103].map(dx=>({type:'brazier',x:courtAxis+dx,y})));

export function ritualPondEdge(x,y,{x:cx,y:cy,rx,ry,chamfer}){
  const a=rx-Math.abs(x-cx),b=ry-Math.abs(y-cy);
  return Math.min(a,b,(a+b-chamfer)/Math.SQRT2);
}

export function ritualPondOutline({x,y,rx,ry,chamfer},inset=0) {
  const a=rx-inset,b=ry-inset,c=chamfer-inset*(2-Math.SQRT2);
  return [[-a+c,-b],[a-c,-b],[a,-b+c],[a,b-c],[a-c,b],[-a+c,b],[-a,b-c],[-a,-b+c]]
    .map(([u,v])=>[x+u,y+v]);
}

const palaceStairs={x:courtAxis,top:746,bottom:859,width:206,run:10};
const sideStairs=[1305,2095].map(x=>({x,top:788,bottom:848,width:68,run:10}));
const entranceStairs={x:courtAxis,top:1120,bottom:1180,width:176,run:10};
const hallSteps={x:courtAxis,top:mainHallY-103,bottom:mainHallY,width:208,run:8,painted:true};
export const arenaStairs={x:ring.x,top:ring.y+ring.ry-12,bottom:ring.y+ring.ry+22,width:76,run:10};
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
  ...courtWalls,...courtRails,...galleries.flatMap(galleryPosts),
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
  return ritualPonds.some(pond=>ritualPondEdge(x,y,pond)>6);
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
