export const islandCourts={
  sword:{x:785,y:935,rx:216,ry:137},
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

export const swordBeds=[[538,757,33,19],[1035,763,34,18],[452,1004,26,16],[1027,1004,21,14]];
export const libraryBeds=[[3216,447,33,16],[3096,597,18,14],[3697,607,21,23],[3583,753,24,14]];
export const sealBeds=[[2690,1180,40,15],[3000,1180,40,15],[2640,1490,36,15],[3170,1320,22,36]];
export const herbIslandBeds=[[400,1400,46,18],[630,1660,38,16],[1120,1530,22,40],[985,1775,40,13]];
export function onSwordBed(x,y,padding=0) {
  return [...swordBeds,...herbIslandBeds,...libraryBeds,...sealBeds].some(([bx,by,rx,ry])=>((x-bx)/(rx+9+padding))**2+((y-by)/(ry+7+padding))**2<1);
}

/* Vấn Kiếm Phong: sân tròn giữa hào sen, bệ điện phía bắc, ba lối qua hào, hai kênh tràn ra vách thành thác. */
export const swordPlaza={
  x:785,y:935,
  disk:{rx:150,ry:92}, coping:{rx:159,ry:99}, water:{rx:204,ry:128}, rim:{rx:216,ry:137},
  terrace:{x:597,y:742,w:376,face:786,bottom:800}, moatTop:850,
  stair:{x:785,w:104,top:772,bottom:852},
  walkways:[{x:556,y:890,w:90,h:60},{x:924,y:890,w:92,h:60},{x:757,y:1012,w:56,h:76}],
  channels:[{x:651,top:1048,bottom:1150,w:20},{x:931,top:1040,bottom:1104,w:20}]
};
const inWalk=(x,y,p)=>swordPlaza.walkways.some(w=>x>w.x-p&&x<w.x+w.w+p&&y>w.y-p&&y<w.y+w.h+p);
export function swordMoatAt(x,y,padding=0) {
  const {x:cx,y:cy,water,coping,moatTop,channels}=swordPlaza, dx=x-cx, dy=y-cy;
  for(const c of channels) if(Math.abs(x-c.x)<c.w/2+padding && y>c.top-padding && y<c.bottom+padding) return true;
  if(y<moatTop+2-padding) return false;
  if((dx/(water.rx+padding))**2+(dy/(water.ry+padding))**2>=1) return false;
  if((dx/(coping.rx-padding))**2+(dy/(coping.ry-padding))**2<=1) return false;
  return !inWalk(x,y,-padding);
}
export function swordPlazaSolidAt(x,y) {
  const {x:cx,y:cy,rim,moatTop,terrace,stair}=swordPlaza, dx=x-cx, dy=y-cy;
  // lan can vòng ngoài hào (chừa lối đi), mặt đứng và hai bên bệ điện
  const n=Math.hypot(dx/(rim.rx-4),dy/(rim.ry-4));
  if(n>.975 && n<1.02 && y>moatTop && !inWalk(x,y,6)) return true;
  if(y>=terrace.face && y<=terrace.bottom-2 && x>terrace.x && x<terrace.x+terrace.w && Math.abs(x-stair.x)>stair.w/2-2) return true;
  if(y>terrace.y+40 && y<terrace.bottom && (Math.abs(x-terrace.x)<4 || Math.abs(x-terrace.x-terrace.w)<4)) return true;
  return false;
}
const swordOutline=(()=>{
  const {x,y,coping,terrace,moatTop}=swordPlaza, pts=[];
  for(let i=0;i<=24;i++){
    const a=Math.PI*(1-i/24)*-1+Math.PI;            // 0..pi lower half, then add terrace on top
    pts.push([x+Math.cos(a)*coping.rx,y+Math.sin(a)*coping.ry]);
  }
  return [[terrace.x,moatTop],[terrace.x,terrace.y],[terrace.x+terrace.w,terrace.y],[terrace.x+terrace.w,moatTop],
    ...pts.filter(([,py])=>py>=moatTop-1)];
})();

export const islandMarkers=[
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
    stair:{x:785,top:772,bottom:852,width:104,run:11,stone:'sword'},
    court:islandCourts.sword,
    outline:swordOutline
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
  {...annex('library-west',3176,528,144,85,31),theme:'library'},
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
  if(swordPlazaSolidAt(x,y)) return true;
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
  if(swordMoatAt(x,y,padding)) return true;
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
