import {bridgeOffset} from './bridges.js';
import {skywalk} from './plaza-layout.js';

export const moonAxis=2555;
export const moonIslet={x:moonAxis,y:660,rx:298,ry:195,name:'Nguyệt Đài'};
export const moonTerrace=moonIslet;
export const moonBank=[
  [2270,620],[2280,572],[2311,545],[2355,509],[2415,498],[2451,468],
  [2511,449],[2661,445],[2753,460],[2809,500],[2832,539],[2853,614],
  [2847,670],[2820,731],[2781,774],[2722,803],[2670,837],[2599,854],
  [2523,854],[2465,865],[2411,854],[2350,826],[2321,785],[2289,731],[2272,672]
];

export const moonPavilion={type:'pavilion',x:2634,y:544,width:372,style:'moon'};
export const moonStairs=[
  {x:moonPavilion.x,top:500,bottom:moonPavilion.y+2,width:64,run:4,painted:true}
];
export const moonForecourt=[
  [2444,482],[2495,466],[2760,470],[2803,501],[2820,535],
  [2789,567],[2717,577],[2618,568],[2528,558],[2465,539]
];
export const moonObservatory={x:2468,y:779,rx:64,ry:34};
export const astrolabe={id:'astrolabe',type:'astrolabe',x:moonObservatory.x,y:moonObservatory.y-5,
  h:109,label:'Xem Thiên Nghi'};

export const moonLake=[
  [2417,601],[2442,575],[2477,565],[2521,576],[2557,598],[2597,598],
  [2632,583],[2673,592],[2709,621],[2723,649],[2724,689],[2698,720],
  [2658,740],[2608,748],[2567,733],[2534,730],[2483,746],[2441,728],
  [2406,698],[2398,670],[2413,647],[2408,622]
];

const {x:bankX}=skywalk.east;
export const moonWestLanding=[
  [bankX,skywalk.y-24],[bankX+29,skywalk.y-28],[bankX+91,skywalk.y-51],
  [bankX+91,skywalk.y+44],[bankX+32,skywalk.y+29],[bankX,skywalk.y+26]
];

export const moonGroves=[
  {x:2357,y:548,seed:76481,size:1.11},{x:2336,y:769,seed:16231,size:1.12},
  {x:2577,y:815,seed:11868,size:1.01},{x:2698,y:784,seed:86272,size:.93},
  {x:2780,y:716,seed:78211,size:1.10},{x:2807,y:538,seed:76017,size:.96}
];
export const moonLights=[
  [2322,624],[2377,585],[2373,661],[2417,745],[2513,801],
  [2599,561],[2670,555],[2733,755],[2806,631]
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

function outlineDistance(x,y,outline) {
  let closest=Infinity;
  for(let i=0,j=outline.length-1;i<outline.length;j=i++) {
    const [ax,ay]=outline[j], [bx,by]=outline[i];
    const dx=bx-ax,dy=by-ay;
    const u=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));
    closest=Math.min(closest,(x-ax-dx*u)**2+(y-ay-dy*u)**2);
  }
  return Math.sqrt(closest)*(withinOutline(x,y,outline)?1:-1);
}

export function moonTerrainMargin(x,y) {
  if(x<Math.min(2270,bankX)-80 || x>2933 || y<365 || y>945) return -80;
  return Math.max(outlineDistance(x,y,moonBank),outlineDistance(x,y,moonWestLanding),-80);
}

export function moonWalkableAt(x,y,crossings=[]) {
  const margin=moonTerrainMargin(x,y);
  if(margin>=3) return true;
  if(margin>=-70 && crossings.some(bridge=>bridge.moonBank && withinOutline(x,y,moonBridgeLanding(bridge)))) return true;
  if(x>=2270 && x<=2860 && y>=442 && y<=885) return false;
}

export function moonWaterAt(x,y) {
  return x>=2397 && x<=2724 && y>=565 && y<=748 && withinOutline(x,y,moonLake);
}

export function moonSolidAt(x,y) {
  if(moonWaterAt(x,y)) return true;
  if(Math.abs(x-astrolabe.x)<26 && Math.abs(y-astrolabe.y)<11) return true;
  const [stairs]=moonStairs,side=Math.abs(x-stairs.x);
  const wall=moonPavilion.width*.473;
  return (y>=stairs.top-10 && y<stairs.top && side<wall-8) ||
    (y>=stairs.top && y<stairs.bottom-3 && side>=stairs.width/2-3 && side<wall);
}
