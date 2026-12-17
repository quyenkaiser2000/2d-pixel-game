import {bridgeOffset} from './bridges.js';
import {pointInOutline} from './island-layout.js';
import {skywalk} from './plaza-layout.js';
import {field} from './terrain-field.js';

export const moonAxis=2555;
export const moonIslet={x:moonAxis,y:660,rx:298,ry:195,name:'Nguyệt Đài'};
export const moonTerrace=moonIslet;
const headlands=[
  [2270,620],[2270,534],[2272,502],[2294,481],[2320,468],[2355,462],[2414,465],[2451,460],
  [2511,449],[2661,445],[2753,460],[2802,485],[2824,505],[2834,539],[2853,614],
  [2847,670],[2820,731],[2781,774],[2722,803],[2670,837],[2599,854],
  [2523,854],[2465,865],[2411,854],[2350,826],[2321,785],[2289,731],[2272,672]
];

// Work in the ground plane. Keep the abutments steady while letting exposed
// ledges erode. The cliff, the turf, pathfinding and the server all use this rim.
export const moonPitch=.57;
const mix=([x,y],[u,v],t)=>[x+(u-x)*t,y+(v-y)*t];
function roundCorners(vertices,cut,steps) {
  const points=[];
  for(let i=0;i<vertices.length;i++) {
    const joint=vertices[i],next=vertices[(i+1)%vertices.length];
    const a=mix(joint,vertices.at(i-1),cut),b=mix(joint,next,cut),c=mix(next,joint,cut);
    for(const [p,q,r] of [[a,joint,b],[b,mix(b,c,.5),c]]) {
      const n=steps??Math.max(1,Math.ceil(Math.hypot(p[0]-r[0],(p[1]-r[1])/moonPitch)/12));
      for(let j=0;j<n;j++) {
        const t=j/n;
        points.push(mix(mix(p,q,t),mix(q,r,t),t));
      }
    }
  }
  return points;
}

export const moonBank=roundCorners(headlands,.21).map(([x,y],i,points)=>{
  const [a,b]=points.at(i-1),[u,v]=points[(i+1)%points.length];
  const dx=u-a,dy=(v-b)/moonPitch;
  const protectedBank=(x<2300 && y<645) || (x>2820 && y>565 && y<680) ||
    (x>2350 && x<2440 && y>790);
  const relief=protectedBank?0:(field(x/29,y/17,819)-.5)*11+(field(x/10,y/8,480)-.5)*5;
  const scale=relief/Math.hypot(dx,dy);
  return [Math.max(2270,Math.min(2853,x+dy*scale)),Math.max(445,Math.min(865,y-dx*moonPitch*scale))];
});

export const moonPavilion={type:'pavilion',x:2634,y:544,width:372,style:'moon'};
export const moonPlatform={halfWidth:176,bevel:9,front:43,landing:14};
export const moonStairs=[
  {x:moonPavilion.x,top:500,bottom:moonPavilion.y+2,width:64,run:4,painted:true}
];
// The approach includes a flat landing at the threshold. Only the flight
// below it has risers, stair movement and sloped side cheeks.
export const moonFlight={...moonStairs[0],top:moonStairs[0].top+moonPlatform.landing};
export const moonForecourt=[
  [2442,492],[2495,466],[2760,470],[2803,501],[2820,535],
  [2790,578],[2717,581],[2632,574],[2580,583],[2528,569],[2465,557],[2421,539]
];
export const moonObservatory={x:2468,y:779,rx:64,ry:34};
export const astrolabeFoot={rx:26,ry:11,dy:1,cut:26*.28};
export const astrolabe={id:'astrolabe',type:'astrolabe',x:moonObservatory.x,y:moonObservatory.y-5,
  w:112,h:147,overhang:46,label:'Xem Thiên Nghi'};

// Six samples per arc and six per straight. Masonry joints follow these
// stations, and collision follows their ground contact, not the raised lip.
export const moonLake=roundCorners([
  [2417,601],[2442,575],[2477,565],[2521,576],[2557,598],[2597,598],
  [2632,583],[2673,592],[2709,621],[2723,649],[2724,689],[2698,720],
  [2658,740],[2608,748],[2567,733],[2534,730],[2483,746],[2441,728],
  [2406,698],[2398,670],[2413,647],[2408,622]
],.28,6);

const {x:bankX}=skywalk.east;
export const moonWestLanding=[
  [bankX,skywalk.y-24],[bankX+29,skywalk.y-28],[bankX+91,skywalk.y-51],
  [bankX+91,skywalk.y+44],[bankX+32,skywalk.y+29],[bankX,skywalk.y+26]
];

export const moonWillow={x:2365,y:518,planter:{rx:76,ry:29,dy:-1},signOffset:[-6,39]};
const {rx,ry,dy}=moonWillow.planter;
export const moonBasinFoot={x:moonWillow.x,y:moonWillow.y+dy+6,rx:rx+3,ry:ry+3*.62};
export const moonGroves=[
  [2325,733,'mist',.94,-1],[2354,782,'plum',.55,-1],
  [2574,836,'plum',.42,1],[2655,818,'plum',.48,1],[2746,770,'mist',.62,1],
  [2792,736,'plum',.58,1],[2827,579,'mist',.43,1]
].map(([x,y,form,size,lean])=>({
  type:'tree',x,y,form,size,lean,kind:form==='mist'?'pine':'silver',
  age:size>.85?'ancient':size<.55?'young':'mature',footprint:{rx:10*size,ry:6*size}
}));
export const moonLights=[
  [2321,638],[2389,648],[2392,763],[2539,799],
  [2575,572],[2693,570],[2726,714],[2788,665],[2793,591]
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

// Precompute the segment vectors once. Skip projections outside the current
// closest distance during terrain sampling and repeated auto-run queries.
function signedDistance(points) {
  const edges=points.map(([x,y],i)=>{
    const [u,v]=points[(i+1)%points.length],dx=u-x,dy=v-y;
    return {x,y,dx,dy,v,inv:1/(dx*dx+dy*dy),lo:Math.min(y,v),hi:Math.max(y,v)};
  });
  return (x,y)=>{
    let closest=Infinity,inside=false;
    for(const e of edges) {
      const gap=Math.max(e.lo-y,y-e.hi,0);
      if(gap*gap>closest) continue;
      const px=x-e.x,py=y-e.y;
      if((e.y>y)!==(e.v>y) && px<py*e.dx/e.dy) inside=!inside;
      const t=Math.max(0,Math.min(1,(px*e.dx+py*e.dy)*e.inv));
      closest=Math.min(closest,(px-e.dx*t)**2+(py-e.dy*t)**2);
    }
    return Math.sqrt(closest)*(inside?1:-1);
  };
}
const bankDistance=signedDistance(moonBank),landingDistance=signedDistance(moonWestLanding);
const lakeDistance=signedDistance(moonLake);

export function moonTerrainMargin(x,y) {
  if(x<Math.min(2270,bankX)-80 || x>2933 || y<365 || y>945) return -80;
  return Math.max(bankDistance(x,y),landingDistance(x,y),-80);
}

export function moonWalkableAt(x,y,crossings=[]) {
  const margin=moonTerrainMargin(x,y);
  if(margin>=3) return true;
  if(margin>=-70 && crossings.some(bridge=>bridge.moonBank && pointInOutline(x,y,moonBridgeLanding(bridge)))) return true;
  if(x>=2270 && x<=2860 && y>=442 && y<=885) return false;
}

export function moonWaterAt(x,y) {
  return x>=2397 && x<=2724 && y>=565 && y<=748 && lakeDistance(x,y)>=0;
}

export function moonSolidAt(x,y) {
  if(x<2270 || x>2853 || y<445 || y>865) return false;
  if(moonWaterAt(x,y)) return true;
  if(((x-moonBasinFoot.x)/moonBasinFoot.rx)**2+((y-moonBasinFoot.y)/moonBasinFoot.ry)**2<=1) return true;
  for(const [lx,ly] of moonLights) {
    const u=Math.abs(x-lx),v=Math.abs(y-ly)/moonPitch;
    if(u<=11 && v<=8 && u+v<=19-8*.58) return true;
  }
  const {rx,ry,dy,cut}=astrolabeFoot;
  const ax=Math.abs(x-astrolabe.x),ay=Math.abs(y-astrolabe.y-dy);
  if(ax<=rx && ay<=ry && ax+ay<=rx+ry-cut) return true;
  const [stairs]=moonStairs,side=Math.abs(x-stairs.x);
  const {halfWidth,bevel,front}=moonPlatform;
  const foot=stairs.top+front;
  const corner=Math.max(0,y-foot+bevel);
  if(y<stairs.top) return side<halfWidth;
  if(y<moonFlight.top-2 && side<halfWidth-bevel-2) return false;
  if(side<stairs.width/2-3) return false;
  if(y<foot && side<halfWidth-corner) return true;
  // The two sloping cheeks and the small octagonal end posts outlast the wall.
  const post=Math.abs(side-stairs.width/2-2.5);
  return post<=4.7 && y<=stairs.bottom+2 && post+2*(y-stairs.bottom)<=7.5;
}
