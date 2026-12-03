export const islandCourts={
  sword:{x:785,y:906,rx:219,ry:166},
  herb:{x:602,y:1490,rx:126,ry:61},
  library:{x:3370,y:625,rx:328,ry:166},
  seal:{x:2845,y:1347,rx:211,ry:139}
};

export const libraryPond={x:3274,y:603,rx:103,ry:79,theme:'library',outline:[
  [3197,555],[3224,540],[3265,528],[3312,532],[3355,554],[3371,580],[3377,616],
  [3360,647],[3331,669],[3294,680],[3250,672],[3217,660],[3188,633],[3171,594],[3177,572]
]};

export const islandPools=[
  {x:400,y:770,rx:44,ry:26,theme:'sword'},
  {x:560,y:1062,rx:40,ry:22,theme:'sword'},
  {x:462,y:1628,rx:82,ry:54,theme:'herb'},
  libraryPond,
  {x:2976,y:1540,rx:56,ry:30,theme:'seal'}
];

export const swordBeds=[[538,757,33,19],[1035,763,34,18],[524,908,30,20],[1027,1004,21,14]];
export const libraryBeds=[[3216,447,33,16],[3096,597,18,14],[3697,607,21,23],[3583,753,24,14]];
export const sealBeds=[[2690,1180,40,15],[3000,1180,40,15],[2640,1490,36,15],[3170,1320,22,36]];
export const herbIslandBeds=[[400,1400,46,18],[630,1660,38,16],[1120,1530,22,40],[985,1775,40,13]];
export function onSwordBed(x,y,padding=0) {
  return [...swordBeds,...herbIslandBeds,...libraryBeds,...sealBeds].some(([bx,by,rx,ry])=>((x-bx)/(rx+9+padding))**2+((y-by)/(ry+7+padding))**2<1);
}

export const islandMarkers=[
  {x:684,y:846,theme:'sword'},{x:884,y:846,theme:'sword'},
  {x:663,y:986,theme:'sword'},{x:901,y:986,theme:'sword'},
  {x:382,y:1510,theme:'herb'},{x:358,y:1714,theme:'herb'},
  {x:559,y:1752,theme:'herb'},{x:717,y:1512,theme:'herb'},
  {x:3438,y:546,theme:'library'},{x:3561,y:546,theme:'library'},
  {x:3153,y:681,theme:'library'},{x:3404,y:708,theme:'library'},
  {x:2679,y:1286,theme:'seal'},{x:3011,y:1286,theme:'seal'},
  {x:2680,y:1399,theme:'seal'},{x:3010,y:1399,theme:'seal'},
  {x:2879,y:1567,theme:'seal'},{x:3108,y:1562,theme:'seal'}
];

export const islandPoolMonuments=islandPools.filter(pool=>pool.theme!=='sword' && !pool.outline);

const hall=(style,x,y,width,name)=>({type:'hall',compound:true,style,x,y,width,name});

export const islandCompounds={
  sword:{
    hall:hall('sword',785,772,365,'Vấn Kiếm Điện'),
    stair:{x:785,top:772,bottom:826,width:103,run:11,stone:'sword'},
    court:islandCourts.sword,
    outline:[[608,745],[958,745],[983,768],[983,881],[1002,898],[1051,898],[1065,904],
      [1095,904],[1095,949],[1065,949],[1051,942],[988,942],[983,955],[983,1007],[945,1041],[842,1041],[825,1065],[825,1081],
      [744,1081],[744,1065],[728,1041],[623,1041],[588,1007],[588,775]]
  },
  library:{
    hall:hall('library',3500,514,322,'Tàng Vân Các'),
    stair:{x:3500,top:514,bottom:551,width:75,run:9,stone:'library'},
    court:islandCourts.library,
    outline:[[3007,684],[3087,675],[3123,618],[3132,580],[3106,550],[3098,526],
      [3111,485],[3146,474],[3241,474],[3262,492],[3300,485],[3386,497],[3420,476],
      [3648,477],[3682,501],[3683,662],[3671,708],[3615,738],[3545,735],[3505,765],
      [3502,806],[3447,806],[3445,773],[3411,737],[3293,743],[3217,730],[3106,737],[3010,723]]
  }
};
const academyCourts=Object.values(islandCompounds);

const arcade=(id,x,y,w,h,depth,columns)=>({
  type:'island-structure',kind:'arcade',id,x,y,w,h,depth,
  posts:columns.flatMap(dx=>[{x:x+dx,y:y-depth+8},{x:x+dx,y:y-2}])
});
const annex=(id,x,y,w,h,depth)=>({
  type:'island-structure',kind:'annex',id,x,y,w,h,depth,
  wall:{x:x-w*.44,y:y-depth,w:w*.88,h:depth}
});

export const islandStructures=[
  {...arcade('sword-west',627,865,83,65,31,[-32,30]),theme:'sword'},
  {...arcade('sword-east',947,865,83,65,31,[-28,30]),theme:'sword'},
  {...arcade('sword-south',631,997,81,65,27,[-31,31]),theme:'sword'},
  {...annex('library-west',3176,528,144,85,31),theme:'library'},
  {...arcade('library-gallery',3486,648,211,76,42,[-92,-48,47,92]),theme:'library'},
  {...annex('library-east',3640,686,96,78,28),theme:'library'}
];

const inRect=(x,y,{x:left,y:top,w,h})=>x>=left && x<=left+w && y>=top && y<=top+h;

export function pointInOutline(x,y,points,padding=0) {
  let inside=false;
  for(let i=0;i<points.length;i++){
    const [ax,ay]=points[i], [bx,by]=points[(i+1)%points.length],dx=bx-ax,dy=by-ay;
    if((ay>y)!==(by>y) && x<ax+(y-ay)*dx/dy) inside=!inside;
    if(padding>0){
      const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));
      if((x-ax-t*dx)**2+(y-ay-t*dy)**2<=padding*padding) return true;
    }
  }
  return inside;
}

export function islandCompoundSolidAt(x,y) {
  if(academyCourts.some(({hall,stair})=>{
    if(y>=hall.y-39 && y<hall.y && Math.abs(x-hall.x)<hall.width*.44) return true;
    const side=Math.abs(x-stair.x);
    return y>=stair.top && y<=stair.bottom && Math.abs(side-stair.width/2-4)<5;
  })) return true;
  return islandStructures.some(item=>{
    if(Math.abs(x-item.x)>item.w*.58 || y<item.y-item.depth-12 || y>item.y+8) return false;
    if(item.wall) return inRect(x,y,item.wall);
    return item.posts.some(post=>((x-post.x)/5)**2+((y-post.y)/4)**2<1);
  });
}

export function islandWaterAt(x,y,padding=0) {
  return islandPools.some(pool=>{
    if(Math.abs(x-pool.x)>pool.rx+padding || Math.abs(y-pool.y)>pool.ry+padding) return false;
    return pool.outline?pointInOutline(x,y,pool.outline,padding):((x-pool.x)/(pool.rx+padding))**2+
      ((y-pool.y)/(pool.ry+padding))**2<1;
  });
}

export function onIslandCourt(x,y,padding=0) {
  if(academyCourts.some(({outline,court})=>Math.abs(x-court.x)<court.rx+padding+55 &&
      Math.abs(y-court.y)<court.ry+padding+30 && pointInOutline(x,y,outline,padding))) return true;
  return [islandCourts.herb,islandCourts.seal].some(court=>((x-court.x)/(court.rx+padding))**2+
    ((y-court.y)/(court.ry+padding))**2<1);
}

export function behindIslandHall(x,y) {
  return academyCourts.some(({hall})=>Math.abs(x-hall.x)<hall.width/2+8 &&
    y>=hall.y-155 && y<=hall.y+15) || islandStructures.some(item=>
    Math.abs(x-item.x)<item.w/2+9 && y>=item.y-item.h && y<=item.y+12);
}

export function nearIslandWalk(x,y) {
  return academyCourts.some(({stair})=>Math.abs(x-stair.x)<stair.width/2+20 &&
    y>=stair.top-10 && y<=stair.bottom+38);
}
