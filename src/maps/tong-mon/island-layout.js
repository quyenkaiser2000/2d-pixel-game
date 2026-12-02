export const islandCourts={
  sword:{x:785,y:918,rx:253,ry:133},
  herb:{x:602,y:1490,rx:126,ry:61},
  library:{x:3330,y:665,rx:228,ry:121},
  seal:{x:2845,y:1347,rx:211,ry:139}
};

export const islandPools=[
  {x:470,y:732,rx:59,ry:32,theme:'sword'},
  {x:1052,y:746,rx:46,ry:31,theme:'sword'},
  {x:429,y:1633,rx:113,ry:80,theme:'herb'},
  {x:3637,y:450,rx:91,ry:57,theme:'library'},
  {x:2992,y:1536,rx:100,ry:49,theme:'seal'}
];

export const islandMarkers=[
  {x:505,y:621,theme:'sword'},{x:893,y:637,theme:'sword'},
  {x:648,y:945,theme:'sword'},{x:922,y:945,theme:'sword'},
  {x:382,y:1510,theme:'herb'},{x:358,y:1714,theme:'herb'},
  {x:559,y:1752,theme:'herb'},{x:717,y:1512,theme:'herb'},
  {x:3347,y:437,theme:'library'},{x:3745,y:473,theme:'library'},
  {x:3198,y:683,theme:'library'},{x:3457,y:694,theme:'library'},
  {x:2679,y:1286,theme:'seal'},{x:3011,y:1286,theme:'seal'},
  {x:2680,y:1399,theme:'seal'},{x:3010,y:1399,theme:'seal'},
  {x:2879,y:1567,theme:'seal'},{x:3108,y:1562,theme:'seal'}
];

export const islandPoolMonuments=islandPools.filter(pool=>pool.theme!=='sword');

const compound=(theme,y,width,deckX,deckY)=>{
  const court=islandCourts[theme], {x}=court;
  const hall={type:'hall',x,y,width,style:theme,compound:true,
    name:theme==='sword'?'Vấn Kiếm Điện':'Tàng Vân Các'};
  const stair={x,top:y,bottom:y+44,width:102,run:11,stone:theme};
  const {y:cy,rx,ry}=court;
  const walks=[
    {x:x-39,y:stair.bottom-3,w:78,h:Math.max(18,cy-deckY-stair.bottom+19)},
    {x:x-37,y:cy+deckY-11,w:74,h:ry-deckY+29},
    {x:x-rx-10,y:cy-21,w:rx-deckX+29,h:42},
    {x:x+deckX-19,y:cy-21,w:rx-deckX+29,h:42}
  ];
  return {hall,stair,walks,court,deckX,deckY};
};

export const islandCompounds={
  sword:compound('sword',798,410,166,88),
  library:compound('library',546,432,153,76)
};
const compounds=Object.values(islandCompounds);

export function islandCompoundSolidAt(x,y) {
  return compounds.some(({hall,stair,walks,court,deckX,deckY})=>{
    const side=Math.abs(x-hall.x);
    if(y>=hall.y-37 && y<hall.y && side<hall.width*.45) return true;
    if(y>=stair.top && y<=stair.bottom && Math.abs(side-stair.width/2-4)<5) return true;
    const dx=x-court.x,dy=y-court.y;
    return (dx/court.rx)**2+(dy/court.ry)**2<1 &&
      (dx/deckX)**2+(dy/deckY)**2>1 &&
      !walks.some(w=>x>=w.x && x<=w.x+w.w && y>=w.y && y<=w.y+w.h) &&
      !(side<stair.width/2 && y>=stair.top && y<=stair.bottom);
  });
}

export function islandWaterAt(x,y,padding=0) {
  return islandPools.some(pool=>((x-pool.x)/(pool.rx+padding))**2+
    ((y-pool.y)/(pool.ry+padding))**2<1);
}

export function onIslandCourt(x,y,padding=0) {
  return Object.values(islandCourts).some(court=>((x-court.x)/(court.rx+padding))**2+
    ((y-court.y)/(court.ry+padding))**2<1);
}

export function behindIslandHall(x,y) {
  return compounds.some(({hall})=>Math.abs(x-hall.x)<hall.width/2+8 &&
    y>=hall.y-155 && y<=hall.y+15);
}

export function nearIslandWalk(x,y) {
  return compounds.some(({walks})=>walks.some(w=>
    x>w.x-13 && x<w.x+w.w+13 && y>w.y-10 && y<w.y+w.h+38));
}
