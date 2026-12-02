import {bridgeOffset} from './bridges.js';
import {skywalk} from './plaza-layout.js';

export const moonAxis=2555;
export const moonIslet={x:moonAxis,y:660,rx:312,ry:211,name:'Nguyệt Đài'};
export const moonLandforms=[moonIslet,
  {x:2400,y:508,rx:125,ry:112},{x:2710,y:508,rx:125,ry:112}];
export const moonPavilion={type:'pavilion',x:moonAxis,y:523,width:474,style:'moon'};
export const astrolabe={id:'astrolabe',type:'astrolabe',x:moonAxis+2,y:668,h:109,label:'Xem Thiên Nghi'};
export const moonBasin={x:moonAxis,y:670,rx:227,ry:123,deckX:150,deckY:80};
export const moonTerrace={x:moonAxis,y:moonBasin.y,rx:290,ry:170};
export const moonStairs=[{x:moonAxis,top:467,bottom:moonPavilion.y+2,width:82,run:5,painted:true}];
const {x:bankX,y:bankY,h:bankHeight}=skywalk.east;
const bankBottom=bankY+bankHeight,bankTop=bankY+5;
export const moonWestLanding=[
  [bankX,bankTop+5],[bankX+24,bankTop],[bankX+63,bankTop+8],
  [bankX+63,bankBottom-8],[bankX+22,bankBottom-1],[bankX,bankBottom-7]
];
export const moonForecourt=[
  [-233,483],[233,483],[233,514],[222,531],[203,544],[176,555],
  [-176,555],[-203,544],[-222,531],[-233,514]
].map(([dx,y])=>[moonAxis+dx,y]);
export const moonWalkways=[
  {x:moonAxis-41,y:525,w:82,h:91},
  {x:moonAxis-43,y:733,w:86,h:94},
  {x:2297,y:650,w:132,h:40},
  {x:2681,y:648,w:130,h:44}
];
export const moonGroves=[
  {x:2348,y:557,seed:76481,size:1.27},{x:2748,y:562,seed:76017,size:1.23},
  {x:2347,y:752,seed:16231,size:1.2},{x:2748,y:765,seed:78211,size:1.24},
  {x:2452,y:810,seed:11868,size:.89},{x:2655,y:812,seed:86272,size:.91}
];
export const moonLights=[
  [moonAxis-64,805],[moonAxis+64,805],[moonAxis-63,568],[moonAxis+63,568],
  [2316,630],[2790,722],[2449,821]
];

const bridgeLandings=new WeakMap();
export function moonBridgeLanding(bridge) {
  if(bridgeLandings.has(bridge)) return bridgeLandings.get(bridge);
  const {along,width,length,moonBank,rails:[left,right]}=bridge;
  function side({lateral,first,last}) {
    const stations=moonBank==='end'?
      [[last-7,0,0],[last+6,3,0],[length,4,0],[length,8,19]]:
      [[0,8,-16],[0,4,0],[first-6,3,0],[first+7,0,0]];
    return stations.map(([distance,flare,extension])=>
      bridgeOffset(along(distance),Math.sign(lateral)*(width/2+flare),extension));
  }
  const outline=[...side(left),...side(right).reverse()];
  bridgeLandings.set(bridge,outline);
  return outline;
}

function withinOutline(x,y,points) {
  let inside=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++) {
    const [ax,ay]=points[j],[bx,by]=points[i];
    if((ay>y)!==(by>y) && x<ax+(bx-ax)*(y-ay)/(by-ay)) inside=!inside;
  }
  return inside;
}

export function moonWalkableAt(x,y,crossings=[]) {
  const {x:cx,y:cy,rx,ry}=moonTerrace;
  if(Math.abs(x-cx)>moonIslet.rx+10 || y<moonForecourt[0][1] || y>moonIslet.y+moonIslet.ry+10) {
    return;
  }
  if(((x-cx)/(rx-4))**2+((y-cy)/(ry-4))**2<=1 ||
    withinOutline(x,y,moonForecourt) || withinOutline(x,y,moonWestLanding)) return true;
  if(crossings.some(bridge=>bridge.moonBank && withinOutline(x,y,moonBridgeLanding(bridge)))) return true;
  if(y>=cy) return false;
}

export function moonWaterAt(x,y) {
  const {x:cx,y:cy,rx,ry,deckX,deckY}=moonBasin;
  const dx=x-cx,dy=y-cy;
  return (dx/rx)**2+(dy/ry)**2<1 && (dx/deckX)**2+(dy/deckY)**2>1 &&
    !moonWalkways.some(r=>x>=r.x && x<=r.x+r.w && y>=r.y && y<=r.y+r.h);
}

export function moonSolidAt(x,y) {
  if(moonWaterAt(x,y)) return true;
  if(Math.abs(x-astrolabe.x)<24 && Math.abs(y-astrolabe.y)<10) return true;
  const [stairs]=moonStairs,side=Math.abs(x-stairs.x);
  return (y>=stairs.top-10 && y<stairs.top && side<208) ||
    (y>=stairs.top && y<stairs.bottom-3 && side>=stairs.width/2-3 && side<224);
}
