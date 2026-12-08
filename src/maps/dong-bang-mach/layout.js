export const iceVeinMapId = 'dong-bang-mach';
export const positionScale = 2;
export const mapWidth = 1680*positionScale;
export const mapHeight = 1152*positionScale;
export const cell = 12;
export const toWorldPoint = ([x,y]) => [x*positionScale,y*positionScale];
export const spawn = toWorldPoint([840,1056]);

const roomPlan = {
  vault: {x:840,y:79,rx:112,ry:56,name:'Phòng cuối'},
  lake: {x:840,y:330,rx:426,ry:177,name:'Hồ Lõi'},
  camp: {x:840,y:604,rx:198,ry:92,name:'Bãi Nghỉ'},
  garden: {x:312,y:789,rx:252,ry:170,name:'Dược Cốc'},
  mine: {x:1368,y:789,rx:252,ry:170,name:'Mỏ Hàn Tinh'},
  entrance: {x:840,y:1016,rx:124,ry:107,name:'Cửa Động'}
};
export const rooms = Object.fromEntries(Object.entries(roomPlan).map(([key,{x,y,rx,ry,name}])=>
  [key,{x:x*2,y:y*2,rx:rx*2,ry:ry*2,name}]));

export const stairs = [
  {x:840,y:130,w:78,h:58},
  {x:840,y:522,w:96,h:76},
  {x:840,y:1051,w:93,h:57}
].map(({x,y,w,h})=>({x:x*2,y:y*2,w:w*2,h:h*2}));

const corridors = [
  [[840,1068],[840,918],[320,918],[320,876]],
  [[840,918],[1360,918],[1360,876]],
  [[332,708],[332,557],[503,557],[534,588],[730,588]],
  [[1348,708],[1348,557],[1177,557],[1146,588],[950,588]],
  [[840,592],[840,467]],
  [[840,182],[840,87]]
].map(path=>path.map(toWorldPoint));

export const pillars = [
  {x:625,y:251},{x:1055,y:251},{x:625,y:428},{x:1055,y:428}
].map(({x,y})=>({x:x*2,y:y*2}));

export const beds = [
  [159,688,94,47], [142,759,118,53], [141,817,122,52], [172,896,110,44],
  [330,676,115,49], [384,728,134,49], [475,746,119,49],
  [355,786,152,54], [463,802,144,54], [369,848,152,55], [463,864,124,53], [393,905,139,49]
].map(([x,y,w,h])=>({x:x*2,y:y*2,w,h}));

export const gardenStream = [[211,647],[206,672],[210,693],[233,714],[249,733],[250,751],
  [238,778],[222,807],[222,827],[237,851],[251,871],[254,897],[249,926],[240,954]].map(toWorldPoint);
export const gardenBridges = [{x:254,y:884,w:98,h:30},{x:229,y:711,w:96,h:30}]
  .map(({x,y,w,h})=>({x:x*2,y:y*2,w,h}));
export const mineRail = [[1246,885],[1219,865],[1209,835],[1209,767],[1223,733],[1268,698],
  [1326,678],[1410,685],[1489,709],[1531,746],[1546,788],[1540,835],[1514,865],
  [1465,897],[1405,916],[1322,916],[1267,899]].map(toWorldPoint);

const orePlatforms = [
  {x:1360,y:731,sprite:'oreIce'},
  {x:1257,y:830,sprite:'orePurple'},
  {x:1453,y:830,sprite:'oreGold'},
  {x:1296,y:782,sprite:'oreIce'},
  {x:1460,y:769,sprite:'orePurple'}
].map(({x,y,sprite})=>({x:x*2,y:y*2,sprite}));

export const fixtures = [
  {x:2720,y:1832,w:45,h:32,rx:17,ry:8,sprite:'mineCart'},
  ...pillars.map(({x,y})=>({x,y,w:64,h:112,sprite:'pillar',rx:29,ry:16})),
  ...orePlatforms.map(entry=>({...entry,w:79,h:62,rx:31,ry:19})),
  {x:1680,y:1204,w:71,h:60,sprite:'fire',rx:27,ry:15},
  ...[[937,637],[738,633],[1417,884]].map(([x,y])=>({x:x*2,y:y*2,w:56,h:47,sprite:'crates',rx:24,ry:12})),
  ...[[779,1057],[901,1057],[780,564],[900,564],[818,152],[862,152],[356,642],[1324,642],
    [715,595],[965,595],[739,664],[941,664],[1282,872],[1510,806]]
    .map(([x,y])=>({x:x*2,y:y*2,w:27,h:52,sprite:'lantern',rx:8,ry:6}))
];

const roomList=Object.values(rooms);

export const landmarks = roomList.map(({name,x,y})=>({type:'cave',name,x,y}));

function insideEllipse(x,y,{x:cx,y:cy,rx,ry}) {
  return ((x-cx)/rx)**2 + ((y-cy)/ry)**2 <= 1;
}

function nearSegment(x,y,[ax,ay],[bx,by],radius) {
  const dx=bx-ax, dy=by-ay;
  const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));
  return (x-ax-t*dx)**2 + (y-ay-t*dy)**2 <= radius**2;
}

const cols=mapWidth/cell, rows=mapHeight/cell;
const floor=new Uint8Array(cols*rows);

for (let row=0; row<rows; row++) {
  for (let col=0; col<cols; col++) {
    const x=(col+.5)*cell, y=(row+.5)*cell;
    const room=roomList.findIndex(area=>insideEllipse(x,y,area));
    const path=corridors.some(points=>points.some((point,index)=>index>0 && nearSegment(x,y,points[index-1],point,82)));
    if (room>=0 || path) floor[row*cols+col]=room+2;
  }
}

export function floorAt(x,y) {
  if (x<0 || y<0 || x>=mapWidth || y>=mapHeight) return 0;
  return floor[Math.floor(y/cell)*cols+Math.floor(x/cell)];
}

export function isBossRoom(x,y) {
  return floorAt(x,y)===roomList.indexOf(rooms.lake)+2;
}

export function gardenStreamAt(x,y,radius) {
  return gardenStream.some((point,index)=>index>0 && nearSegment(x,y,gardenStream[index-1],point,radius));
}

export const rocks=[
  [1167,758,44],[1555,728,49],[1589,806,42],
  [758,1051,49],[922,1051,51],
  [697,566,44],[983,566,43],[985,638,45],[695,637,43],
  [488,381,55],[1188,382,56]
].map(([x,y,w])=>({x:x*2,y:y*2,w,h:w*.91,sprite:'boulder',rx:w*.37,ry:11}));

export const crystals=[
  [490,344,32],[516,413,29],[555,442,22],[470,293,31],[1202,349,30],[1155,427,25],
  [518,233,27],[1158,243,31],[781,84,36],[900,83,35],
  [1180,843,23],[1492,752,24],[1556,848,26],[1119,581,17],[523,568,17]
].map(([x,y,w])=>({x:x*2,y:y*2,w,h:w*.85,sprite:'crystals',rx:w*.37,ry:7}));

export const archPosts=[
  [790,1004],[890,1004],[785,532],[895,532],[799,124],[881,124],[1295,660],[1378,660]
].map(([x,y])=>({x:x*2,y:y*2,w:24,h:27,sprite:'wall',rx:8,ry:5}));

export const obstacles=[...fixtures,...rocks,...archPosts,...crystals];

const bodyClearance=5;

export function canWalk(x,y) {
  if (!floorAt(x-bodyClearance,y) || !floorAt(x+bodyClearance,y) ||
      !floorAt(x,y-bodyClearance) || !floorAt(x,y+bodyClearance)) return false;
  if (!gardenBridges.some(bridge=>Math.abs(x-bridge.x)<bridge.w/2 && Math.abs(y-bridge.y)<bridge.h/2) &&
      gardenStreamAt(x,y,21)) return false;
  if (beds.some(bed=>Math.abs(x-bed.x)<bed.w/2+bodyClearance && Math.abs(y-bed.y)<bed.h/2+bodyClearance)) return false;
  return !obstacles.some(({x:cx,y:cy,rx,ry})=>
    ((x-cx)/(rx+bodyClearance))**2+((y-cy)/(ry+bodyClearance))**2<1);
}

export function zoneAt(x,y) {
  const room=roomList[floorAt(x,y)-2];
  return room?.name ?? 'Hành lang Băng Mạch';
}
