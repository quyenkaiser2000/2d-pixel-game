export const herbGarden={x:709,y:1456,w:364,h:293,axis:891};
const {x,y,w,axis}=herbGarden;
const west=x+10,east=x+w-10,header=y+8;
const rows=[
  {id:'thanh-diep',name:'Thanh Diệp',y:1510},
  {id:'ngoc-lo',name:'Ngọc Lộ',y:1602},
  {id:'xich-chi',name:'Xích Chi',y:1694}
];

export const herbs=rows.map((row,kind)=>({...row,kind,x:axis+(kind===1?17:-17)}));
export const herbBeds=rows.flatMap(({y},kind)=>[-93,93].map(side=>
  ({x:axis+side,y,w:130,h:62,kind})));

export const herbGardenTiers=[[1454,1544,6,13],[1549,1636,2,14],[1641,1736,-4,16]]
  .map(([top,front,inset,depth])=>({top,front,left:x+inset,right:x+w-inset,depth,
    stair:{x:axis,top:front-2,bottom:front+depth+1,topWidth:45,width:50,run:5,painted:true}}));

export const herbGardenBasins=[west+70,east-70].map(x=>({x,y:header,rx:17,ry:8}));
export const herbGardenSluices=herbGardenTiers.flatMap(({front})=>[west,east].map(x=>({x,y:front+1})));
export const herbGardenIntakes=herbBeds.map(({x,y,w})=>{
  const side=Math.sign(x-axis);
  return {x:x+side*(w/2-1),y:y-2,bank:side<0?west:east,side};
});
export const herbSupply=[[550,1527],[581,1503],[613,1486],[665,1478],[691,1471],[west,header]];
export const herbChannels=[
  {points:herbSupply,width:7},
  {points:[[west,header],[west,1748]],width:10},
  {points:[[west,header],[east,header],[east,1748]],width:10},
  ...herbGardenIntakes.map(({x,y,bank})=>({width:6,points:[[bank,y],[x,y]]}))
];
export const herbGardenWaterCovers=[
  {x:axis-25,y:header-8,w:50,h:16},
  ...herbGardenSluices.map(({x,y})=>({x:x-8,y:y-3,w:16,h:7})),
  ...herbGardenIntakes.map(({x,y})=>({x:x-4,y:y-5,w:8,h:10}))
];

export function herbBedAt(x,y,padding=0) {
  return herbBeds.some(bed=>Math.abs(x-bed.x)<bed.w/2+padding && Math.abs(y-bed.y)<bed.h/2+padding);
}

export function herbGardenSolidAt(x,y) {
  if(herbBedAt(x,y,4)) return true;
  if(herbGardenBasins.some(pool=>Math.abs(x-pool.x)<pool.rx-2 && Math.abs(y-pool.y)<pool.ry-1)) return true;
  return Math.abs(x-axis)>=29 && herbGardenTiers.some(tier=>x>tier.left+19 && x<tier.right-19 &&
    y>=tier.front && y<tier.front+tier.depth-2);
}
