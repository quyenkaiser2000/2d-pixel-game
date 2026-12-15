import {pointInOutline,stairHalfWidthAt,swordHallView} from './island-layout.js';

export const courtAxis=1700;
// Keep the mountain road and tower together as the southern apron grows.
export const plazaExtension=320;
export const greatGateY=1334+plazaExtension;
export const greatGateWidth=712;
export const gateGuardianX=158,gateTowerX=201,gateWallEnd=335;
const wallStart=gateTowerX+28;
export const greatGatePosts=[
  {offset:86,halfWidth:21,back:-25,front:5,main:true},
  {offset:86,halfWidth:17,back:-62,front:-39,main:true,rear:true},
  {offset:gateGuardianX,halfWidth:36,back:-24,front:4},
  {offset:gateTowerX,halfWidth:28,back:-32,front:1},
  {offset:(wallStart+gateWallEnd)/2,halfWidth:(gateWallEnd-wallStart)/2,back:-22,front:0}
];
export const mainHallY=565;
export const mainHallWidth=944;
export const hallCliff={x:courtAxis-530,y:-175,w:1060,h:863};
// Only the foot of the cliff borders the walkable court. The upper ridges
// extend out over the sea of clouds, behind both approaches.
const summitNorth=-248;
export const summitBounds={x:courtAxis-1200,y:summitNorth,w:2400,h:hallCliff.y+hallCliff.h-summitNorth};
export const hallRidge={id:'thien-mon',x:courtAxis,y:269,rx:510,ry:298};
export const skywalk={
  y:594,width:44,
  west:{x:2143,y:564,w:76,h:60},
  east:{x:2274,y:564,w:80,h:60}
};
export const lowerCourt={x:courtAxis-490,y:1130,w:980,h:205+plazaExtension};
export const grounds={x:1170,y:480,w:1060,h:lowerCourt.y+lowerCourt.h-480};
const lowerEnd=lowerCourt.x+lowerCourt.w;
export const courtCrossings={
  herb:[lowerCourt.x+17,1260],
  seal:[lowerEnd-17,1183],
  tower:[lowerEnd-75,greatGateY-30]
};
export const forecourtY=lowerCourt.y+204;
export const mainCourt={x:1170,y:795,w:1060,h:350};
export const upperCourt={x:1194,y:480,w:1012,h:323};
export const terraces=[lowerCourt,mainCourt,upperCourt];
export const citadelCourtMedallion={x:courtAxis,y:665};
export const citadelCourtLanterns=[-119,119].map(offset=>({type:'citadel-court-lantern',
  x:citadelCourtMedallion.x+offset,y:citadelCourtMedallion.y,h:69}));

export const ritual={x:courtAxis,y:972,rx:253,ry:114};
export const pondRimWidth=6;
export const ritualPonds=[-181,181].map(dx=>{
  const pond={x:courtAxis+dx,y:972,rx:66,ry:101,chamfer:18};
  return {...pond,outline:ritualPondOutline(pond)};
});
export const ritualTablet={id:'ritual',x:courtAxis-93,y:897,label:'Đọc bia Thiên Môn'};
export const ring={x:2082,y:966,rx:116,ry:74};
export const arenaTargets=[[ring.x-59,ring.y-12],[ring.x+59,ring.y-12],[ring.x,ring.y+37]];
export const courtSigns=[
  {x:1218,y:953,text:'← Vấn Kiếm'},
  {x:lowerCourt.x+46,y:1303,text:'← Linh Dược'},
  {x:2160,y:881,text:'Nguyệt Đài · Tàng Vân →'},
  {x:lowerEnd-37,y:1224,text:'Trấn Uyên →'},
  {x:lowerEnd-102,y:greatGateY-73,text:'↓ Thông Thiên Tháp'},
  {x:ring.x-84,y:ring.y+119,text:'Võ đài luyện kiếm'},
  {x:1217,y:1068,text:'Vườn tĩnh tu'},
  {x:1750,y:greatGateY+19,text:'↑ Cổng lớn'}
].map(sign=>({...sign,mountain:true,singlePost:true}));
export const courtLamps=[[greatGateY+18,112],[forecourtY+128,188],[forecourtY+21,254],[1242,139],[1188,103]].flatMap(([y,gap])=>
  [-gap,gap].map(dx=>({type:'court-lamp',x:courtAxis+dx,y,h:61})));
export const courtBanners=[[1456,1199],[1944,1199],[1270,716],[2130,716],[1388,1488],[2012,1488]]
  .map(([x,y],index)=>({type:'court-banner',x,y,index,h:74}));
export const gardens=[
  {x:1318,y:615,w:143,h:65},
  {x:1939,y:598,w:140,h:57},
  {x:1270,y:966,w:135,h:60}
];
export const galleries=[1347,1906].map(x=>({x,y:735,w:152,h:54}));
export const bellArch={type:'bell-arch',x:1980,y:703,width:153,style:'precinct'};
export const bellFootings=[-.31,.31].map(dx=>({x:bellArch.x+bellArch.width*dx-18,y:bellArch.y-13,w:36,h:16}));
export const gatePavilions=[-347,347].map(dx=>({type:'pavilion',x:courtAxis+dx,y:1280,width:134,style:'precinct'}));
export const gardenTrees=gardens.map(({x,y,w,h},i)=>({
  x:x+w/2,y:y+h/2+1,seed:81648+i*1039,size:i===2?1.18:1.22
}));
export const ritualBrazierBase={rx:15,ry:7,cut:4};
export const braziers=[864,1082].flatMap(y=>[-103,103].map(dx=>({x:courtAxis+dx,y})))
  .map((item,index)=>({...item,type:'ritual-brazier',phase:index*21}));

export function ritualBrazierSolidAt(x,y) {
  const {rx,ry,cut}=ritualBrazierBase;
  return braziers.some(item=>{
    const dx=Math.abs(x-item.x),dy=Math.abs(y-item.y);
    return dx<=rx && dy<=ry && dx+dy<=rx+ry-cut;
  });
}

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
export const gateStairs={x:courtAxis,top:greatGateY-36,bottom:greatGateY+4,width:120,run:10};
const hallFlight=(top,bottom,topWidth,width,run)=>({x:courtAxis,top,bottom,topWidth,width,run,painted:true});
export const citadelFlights=[hallFlight(434,470,112,128,6),hallFlight(486,528,140,156,7),
  hallFlight(546,586,168,184,8)];
export const citadelLandings=[{x:courtAxis,top:470,bottom:486,topWidth:128,width:140},
  {x:courtAxis,top:528,bottom:546,topWidth:156,width:168}];
export const citadelStairCheek=11;
export const citadelView={depthScale:swordHallView.depthScale,heightScale:swordHallView.heightScale,
  doorY:citadelFlights[0].top};
export const citadelPlan={
  main:{left:-219,right:219,back:-212,front:0},
  wings:[{left:-404,right:-189,back:-204,front:-82},{left:189,right:404,back:-204,front:-82}],
  wingsEnd:[{left:-454,right:-359,back:-171,front:-72},{left:359,right:454,back:-171,front:-72}]
};
export const citadelWallHeight=53;
export const citadelWallFootY=553;
export const citadelPlatform=[[-474,367],[-445,349],[445,349],[474,367],
  [474,535],[445,citadelWallFootY],[-445,citadelWallFootY],[-474,535]]
  .map(([offset,y])=>[courtAxis+offset,y]);
const citadelSections=[...citadelFlights,...citadelLandings];
export function citadelSolidAt(x,y) {
  if(x<hallCliff.x || x>hallCliff.x+hallCliff.w || y>citadelFlights.at(-1).bottom) return false;
  const side=Math.abs(x-courtAxis),section=citadelSections.find(item=>y>=item.top && y<=item.bottom);
  if(section) {
    const half=stairHalfWidthAt(section,y);
    if(side<half) return false;
    if(side<half+citadelStairCheek) return true;
  }
  if(y<citadelFlights[0].top) return true;
  return pointInOutline(x,y,citadelPlatform);
}
export const arenaPlatformDepth=16;
export const arenaStairs={x:ring.x,top:ring.y+ring.ry-12,bottom:ring.y+ring.ry+22,width:76,run:8,painted:true};
export const courtStairs=[
  palaceStairs,...sideStairs,entranceStairs,
  gateStairs,...citadelFlights,arenaStairs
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

const west=mainCourt.x,east=west+mainCourt.w;
const [towerX]=courtCrossings.tower;
const lowerFoot=lowerCourt.y+lowerCourt.h;
export const courtWalls=[
  ...steppedWall(west,east,803,37,[sideStairs[0],palaceStairs,sideStairs[1]]),
  ...steppedWall(lowerCourt.x,lowerEnd,1130,29,[entranceStairs]),
  // The two short returns stop above the approach to the eastern bridge.
  {x:west,y:1130,w:lowerCourt.x-west,h:6},{x:lowerEnd,y:1130,w:east-lowerEnd,h:6},
  {x:west,y:803,w:10,h:83},{x:west,y:941,w:10,h:189},
  {x:east-10,y:803,w:10,h:128},{x:east-10,y:996,w:10,h:134},
  {x:1194,y:501,w:10,h:302},
  {x:2196,y:501,w:10,h:skywalk.west.y-501},
  {x:2196,y:skywalk.west.y+skywalk.west.h,w:10,h:803-skywalk.west.y-skywalk.west.h},
  {x:lowerCourt.x+5,y:1159,w:10,h:70},
  {x:lowerCourt.x+5,y:1295,w:10,h:lowerFoot-1295},
  {x:lowerEnd-15,y:1220,w:10,h:lowerFoot-1220},
  // Close the exposed wings, leaving a continuous opening for Cầu Thanh Mộc.
  {x:lowerCourt.x,y:lowerFoot,w:courtAxis-gateWallEnd-lowerCourt.x,h:6},
  {x:courtAxis+gateWallEnd,y:lowerFoot,w:towerX-36-courtAxis-gateWallEnd,h:6},
  {x:towerX+36,y:lowerFoot,w:lowerEnd-towerX-36,h:6}
];
export const courtRails=courtWalls.filter(({w})=>w>12).map(({x,y,w})=>({x,y:y-7,w,h:7}));

// The exposed side of the parapet projects out over the rocky shoulder.
export const wallOverhang=11;
const footprints=courtWalls.map(wall=>wall.w!==10?wall:{
  ...wall,x:wall.x-(wall.x<courtAxis?wallOverhang:0),w:wall.w+wallOverhang
});
export const plazaObstacles=[
  ...footprints,...courtRails,...galleries.flatMap(galleryPosts),
  ...arenaTargets.map(([x,y])=>({x:x-6,y:y-3,w:12,h:6})),
  ...courtLamps.map(({x,y})=>({x:x-11,y:y-6,w:22,h:9})),
  ...courtBanners.map(({x,y})=>({x:x-9,y:y-5,w:18,h:7})),
  ...courtSigns.map(({x,y})=>({x:x-6,y:y-4,w:12,h:6})),
  ...citadelCourtLanterns.map(({x,y})=>({x:x-13,y:y-5,w:26,h:10})),
  ...courtStairs.filter(stair=>!stair.topWidth).flatMap(({x,width,top,bottom})=>
    [x-width/2-10,x+width/2].map(left=>({x:left,y:top,w:10,h:bottom-top}))),
  ...bellFootings,
  {x:ritualTablet.x-11,y:ritualTablet.y-6,w:22,h:7}
];

export function insideCourt(x,y,{x:left,y:top,w,h},padding=0) {
  return x>=left-padding && x<=left+w+padding && y>=top-padding && y<=top+h+padding;
}

export function inRitualWater(x,y) {
  return ritualPonds.some(pond=>ritualPondEdge(x,y,pond)>pondRimWidth);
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
  const dx=Math.abs(x-ring.x),dy=y-ring.y;
  const inside=(width,depth,offset)=>{
    const a=dx/width,b=offset/depth;
    return a<=1 && b<=1 && a*.54+b*.37<=.7102;
  };
  const atBase=dy>0?Math.max(0,dy-arenaPlatformDepth+4):-dy;
  return inside(ring.rx+2,ring.ry+5,atBase) && !inside(ring.rx-8,ring.ry-9,Math.abs(dy));
}
