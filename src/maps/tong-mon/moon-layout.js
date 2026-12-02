import {bridgeOffset} from './bridges.js';

export const moonAxis=2555;
export const moonIslet={x:moonAxis,y:660,rx:312,ry:211,name:'Nguyệt Đài'};
export const moonLandforms=[moonIslet,
  {x:2400,y:508,rx:125,ry:112},{x:2710,y:508,rx:125,ry:112}];
export const moonPavilion={type:'pavilion',x:moonAxis,y:523,width:474,style:'moon'};
export const astrolabe={id:'astrolabe',type:'astrolabe',x:moonAxis+2,y:668,h:109,label:'Xem Thiên Nghi'};
export const moonBasin={x:moonAxis,y:670,rx:227,ry:123,deckX:150,deckY:80};
export const moonStairs=[{x:moonAxis,top:521,bottom:561,width:76,run:10,moon:true}];
export const moonWalkways=[
  {x:moonAxis-41,y:525,w:82,h:91},
  {x:moonAxis-52,y:525,w:104,h:52},
  {x:moonAxis-43,y:733,w:86,h:94},
  {x:2297,y:650,w:132,h:40},
  {x:2681,y:648,w:130,h:44}
];
export const moonGroves=[
  {x:2348,y:553,seed:76481,size:1.27},{x:2779,y:571,seed:76017,size:1.23},
  {x:2335,y:772,seed:16231,size:1.2},{x:2775,y:792,seed:78211,size:1.24},
  {x:2462,y:846,seed:11868,size:.89},{x:2652,y:846,seed:86272,size:.91}
];
export const moonLights=[
  [moonAxis-64,805],[moonAxis+64,805],[moonAxis-63,568],[moonAxis+63,568],
  [2316,630],[2790,722],[2449,821]
];

export function moonBridgeLanding({along,width,length,moonBank,rails:[left,right]}) {
  function side({lateral,first,last}) {
    const stations=moonBank==='end'?
      [[last-7,0,0],[last+6,3,0],[length,4,0],[length,8,19]]:
      [[0,8,-16],[0,4,0],[first-6,3,0],[first+7,0,0]];
    return stations.map(([distance,flare,extension])=>
      bridgeOffset(along(distance),Math.sign(lateral)*(width/2+flare),extension));
  }
  return [...side(left),...side(right).reverse()];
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
  const side=Math.abs(x-moonPavilion.x);
  return (y>=478 && y<=490 && side<208) ||
    (y>=509 && y<=529 && side>65 && side<224);
}
