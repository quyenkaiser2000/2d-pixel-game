import {herbHallCanalCrossing} from './herb-hall-layout.js';
import {herbBrook} from './valley-layout.js';

const axis=696, width=364;
export const herbGarden={x:axis-width/2,y:1496,w:width,h:293,axis};
const {x,y,w}=herbGarden;
const west=x+10,east=x+w-10,header=y+8;
const rows=[
  {id:'thanh-diep',name:'Thanh Diệp',y:y+54},
  {id:'ngoc-lo',name:'Ngọc Lộ',y:y+146},
  {id:'xich-chi',name:'Xích Chi',y:y+238}
];

export const herbs=rows.map((row,kind)=>({...row,kind,x:axis+(kind===1?17:-17)}));
export const bedOffset=93;
export const herbBeds=rows.flatMap(({y},kind)=>[-bedOffset,bedOffset].map(side=>
  ({x:axis+side,y,w:130,h:62,kind})));

// Each lower landing starts at the foot of the preceding wall. The
// projected run extends past the face of the masonry on both sides.
const wallOffset=30,wallHeight=12;
export const herbGardenTiers=rows.map(({y:cy},i)=>{
  const inset=6-5*i,last=i===rows.length-1;
  const top=i===0?y-2:rows[i-1].y+wallOffset+wallHeight;
  const front=cy+wallOffset+(last?6:0),depth=wallHeight+(last?3:0);
  return {top,front,left:x+inset,right:x+w-inset,depth,
    stair:{x:axis,top:front-4,bottom:front+depth+2,topWidth:43,width:51,run:6,painted:true}};
});

const banks=[west,east];
export const herbGardenBasins=banks.map((bank,i)=>({
  x:bank+(i===0?70:-70),y:header,rx:21,ry:10,bank
}));
const lowest=herbGardenTiers.at(-1);
export const herbGardenDrains=banks.map(x=>({x,y:lowest.front+lowest.depth+7}));
export const herbGardenSluices=herbGardenTiers.flatMap(({front,depth})=>
  banks.map(x=>({x,y:front-3,depth})));
export const herbGardenIntakes=herbBeds.map(({x,y,w})=>{
  const side=Math.sign(x-axis);
  return {x:x+side*(w/2-3),y:y-16,bank:side<0?west:east,side,outlet:x+side*(w/2-11)};
});

// Points run downstream. Each spring feeds its own side of the garden.
// At the western bend an overflow continues beneath the hall bridge.
// Turn before the east abutment. The channel crosses the face squarely
// and its entire stone surround fits under the paving.
const deck=herbHallCanalCrossing;
export const herbOverflowMouth={x:deck.x+deck.w,y:deck.y+10};
const mouth=herbOverflowMouth;
export const herbSupply=[[west,header],[mouth.x+7,mouth.y],[mouth.x-8,mouth.y],herbBrook[0]];
export const herbChannels=[
  {role:'overflow',points:herbSupply,width:7},
  ...herbGardenBasins.map(({x,y,bank},i)=>({role:'feeder',width:11,
    points:[[x,y],[bank,y],[bank,herbGardenDrains[i].y]]})),
  ...herbGardenIntakes.map(({outlet,y,bank})=>({role:'branch',width:5,points:[[bank,y],[outlet,y]]}))
];
// The drop is set back from the wall so water can settle before it
// passes beneath the paving of the lower cross aisle.
export const herbCulverts=herbGardenTiers.slice(0,-1).flatMap(({front,depth})=>
  banks.map(x=>({x:x-17,y:front+depth,w:34,h:16})));
export const herbGardenWaterCovers=[
  ...herbCulverts,
  ...herbGardenBasins.map(({x,y,rx,ry})=>({x:x-rx,y:y-ry,w:rx*2,h:ry*2})),
  ...herbGardenSluices.map(({x,y,depth})=>({x:x-9,y:y-2,w:18,h:depth+5})),
  ...herbGardenIntakes.map(({x,y,outlet})=>({x:Math.min(x,outlet)-4,y:y-5,w:Math.abs(outlet-x)+8,h:10})),
  ...herbGardenDrains.map(({x,y})=>({x:x-10,y:y-3,w:20,h:8}))
];

export function herbBedAt(x,y,padding=0) {
  return herbBeds.some(bed=>Math.abs(x-bed.x)<bed.w/2+padding && Math.abs(y-bed.y)<bed.h/2+padding);
}

export function herbGardenSolidAt(x,y) {
  if(herbBedAt(x,y,2)) return true;
  if(herbGardenBasins.some(pool=>Math.abs(x-pool.x)<pool.rx-2 && Math.abs(y-pool.y)<pool.ry-1)) return true;
  // Feet may overlap the lower bevel and shadow. Leave a continuous
  // cross aisle wide enough for two 8-unit navigation grid lines.
  return Math.abs(x-axis)>=29 && herbGardenTiers.some(tier=>x>tier.left+19 && x<tier.right-19 &&
    y>=tier.front && y<=tier.front+tier.depth/2);
}
