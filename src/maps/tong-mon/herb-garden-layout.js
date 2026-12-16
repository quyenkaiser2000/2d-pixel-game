const axis=696, width=364;
export const herbGarden={x:axis-width/2,y:1496,w:width,h:293,axis};
const {x,y,w,h}=herbGarden;
const west=x+10,east=x+w-10,header=y+8;
const rows=[
  {id:'thanh-diep',name:'Thanh Diệp',y:y+54},
  {id:'ngoc-lo',name:'Ngọc Lộ',y:y+146},
  {id:'xich-chi',name:'Xích Chi',y:y+238}
];

export const herbs=rows.map((row,kind)=>({...row,kind,x:axis+(kind===1?17:-17)}));
export const herbBeds=rows.flatMap(({y},kind)=>[-93,93].map(side=>
  ({x:axis+side,y,w:130,h:62,kind})));

export const herbGardenTiers=[[y-2,y+88,6,13],[y+93,y+180,2,14],[y+185,y+280,-4,16]]
  .map(([top,front,inset,depth])=>({top,front,left:x+inset,right:x+w-inset,depth,
    stair:{x:axis,top:front-2,bottom:front+depth+1,topWidth:45,width:50,run:5,painted:true}}));

export const herbGardenBasins=[west+70,east-70].map(x=>({x,y:header,rx:17,ry:8}));
export const herbGardenSluices=herbGardenTiers.flatMap(({front})=>[west,east].map(x=>({x,y:front+1})));
export const herbGardenIntakes=herbBeds.map(({x,y,w})=>{
  const side=Math.sign(x-axis);
  return {x:x+side*(w/2-1),y:y-2,bank:side<0?west:east,side};
});
export const herbSupply=[[west,header],[506,header+4],[484,1517],[465,1520]];
export const herbChannels=[
  {points:herbSupply,width:7},
  {points:[[west,header],[west,y+h-1]],width:10},
  {points:[[west,header],[east,header],[east,y+h-1]],width:10},
  ...herbGardenIntakes.map(({x,y,bank})=>({width:6,points:[[bank,y],[x,y]]}))
];
// Cross the feeder channels at the foot of each internal riser.
export const herbCulverts=herbGardenTiers.slice(0,-1).flatMap(({front})=>
  [west,east].map(x=>({x:x-17,y:front+10,w:34,h:14})));
export const herbGardenWaterCovers=[
  ...herbCulverts,
  {x:axis-25,y:header-8,w:50,h:16},
  ...herbGardenSluices.map(({x,y})=>({x:x-8,y:y-3,w:16,h:7})),
  ...herbGardenIntakes.map(({x,y})=>({x:x-4,y:y-5,w:8,h:10}))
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
