export const islandCourts={
  sword:{x:785,y:896,rx:280,ry:150},
  herb:{x:602,y:1490,rx:126,ry:61},
  library:{x:3370,y:625,rx:328,ry:166},
  seal:{x:2845,y:1347,rx:211,ry:139}
};

export const libraryPond={x:3274,y:603,rx:103,ry:79,theme:'library',outline:[
  [3197,555],[3224,540],[3265,528],[3312,532],[3355,554],[3371,580],[3377,616],
  [3360,647],[3331,669],[3294,680],[3250,672],[3217,660],[3188,633],[3171,594],[3177,572]
]};

export const islandPools=[
  {x:462,y:1628,rx:82,ry:54,theme:'herb'},
  libraryPond,
  {x:2976,y:1540,rx:56,ry:30,theme:'seal'}
];

export const swordBeds=[];
export const libraryBeds=[[3216,447,33,16],[3096,597,18,14],[3697,607,21,23],[3583,753,24,14]];
export const sealBeds=[[2690,1180,40,15],[3000,1180,40,15],[2640,1490,36,15],[3170,1320,22,36]];
export const herbIslandBeds=[[400,1400,46,18],[630,1660,38,16],[1120,1530,22,40],[985,1775,40,13]];
export function onSwordBed(x,y,padding=0) {
  return [...swordBeds,...herbIslandBeds,...libraryBeds,...sealBeds].some(([bx,by,rx,ry])=>((x-bx)/(rx+9+padding))**2+((y-by)/(ry+7+padding))**2<1);
}

/* Vấn Kiếm Phong (dựng lại theo ảnh mẫu): bệ điện cao phía bắc, nền vuông nâng cao,
   sân tròn ở giữa, bốn hồ sen ở bốn góc, bốn lối chữ thập, vòi nước tràn qua tường nam thành thác. */
export const swordPlaza={
  x:785,y:912,
  plaza:{rx:200,ry:110}, coping:{rx:209,ry:118},
  platform:{x:505,y:740,w:560,h:300,inset:12},
  plinth:{x:560,y:652,w:450,face:722,bottom:740},
  arms:[{x:725,y:740,w:120,h:70},{x:743,y:1000,w:84,h:86},{x:505,y:886,w:110,h:64},{x:955,y:886,w:110,h:64}],
  openings:{east:{y:886,h:64},west:{y:886,h:64},south:{x:743,w:84}},
  spouts:[{x:600,wall:1040,pool:{x:600,y:1062,rx:20,ry:9},edge:1142},{x:972,wall:1040,pool:{x:972,y:1060,rx:20,ry:9},edge:1119}]
};
const inRectP=(x,y,r,p=0)=>x>r.x-p&&x<r.x+r.w+p&&y>r.y-p&&y<r.y+r.h+p;
const plazaR=(x,y,e)=>((x-swordPlaza.x)/e.rx)**2+((y-swordPlaza.y)/e.ry)**2;
export function swordPondAt(x,y,padding=0) {
  const {platform:pl,coping,arms}=swordPlaza, i=pl.inset-padding;
  if(x<pl.x+i||x>pl.x+pl.w-i||y<pl.y+i||y>pl.y+pl.h-i) return false;
  if(plazaR(x,y,{rx:coping.rx+padding,ry:coping.ry+padding})<=1) return false;
  return !arms.some(r=>inRectP(x,y,r,padding));
}
export function swordMoatAt(x,y,padding=0) {
  if(swordPondAt(x,y,padding)) return true;
  for(const s of swordPlaza.spouts) {
    if(((x-s.pool.x)/(s.pool.rx+padding))**2+((y-s.pool.y)/(s.pool.ry+padding))**2<1) return true;
    if(Math.abs(x-s.x-Math.sin((y-s.pool.y)*.07)*4)<6+padding && y>s.pool.y && y<s.edge+padding) return true;
  }
  return false;
}
export function swordPlazaSolidAt(x,y) {
  const {platform:pl,plinth,openings}=swordPlaza, right=pl.x+pl.w, bottom=pl.y+pl.h;
  // lan can bao quanh nền (chừa bốn lối), tường nam
  const nearX=Math.min(Math.abs(x-pl.x),Math.abs(x-right)), nearY=Math.abs(y-bottom);
  if(y>pl.y && y<bottom+4 && nearX<4 && !(y>openings.east.y && y<openings.east.y+openings.east.h)) return true;
  if(x>pl.x-4 && x<right+4 && y>bottom-4 && y<bottom+14 && !(x>openings.south.x && x<openings.south.x+openings.south.w)) return true;
  // lan can mép trên nền hai bên bệ điện
  if(Math.abs(y-pl.y)<4 && ((x>pl.x && x<plinth.x) || (x>plinth.x+plinth.w && x<right))) return true;
  // mặt đứng bệ điện, chừa bậc thang
  if(y>=plinth.face && y<plinth.bottom-2 && x>plinth.x && x<plinth.x+plinth.w && Math.abs(x-swordPlaza.x)>58) return true;
  if(y>plinth.y+30 && y<plinth.bottom && (Math.abs(x-plinth.x)<4 || Math.abs(x-plinth.x-plinth.w)<4)) return true;
  return false;
}
const swordOutline=[[505,1040],[505,740],[560,740],[560,652],[1010,652],[1010,740],[1065,740],[1065,1040],
  [827,1040],[827,1084],[743,1084],[743,1040]];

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
    hall:hall('sword',785,700,400,'Vấn Kiếm Điện'),
    stair:{x:785,top:718,bottom:796,width:112,run:10,stone:'sword'},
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
