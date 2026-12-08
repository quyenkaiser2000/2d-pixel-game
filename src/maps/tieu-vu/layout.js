export const retreatMapId = 'tieu-vu';
export const mapWidth = 1280;
export const mapHeight = 960;
export const center = {x:640,y:450};
export const paving = {rx:475,ry:340};
export const pool = {rx:330,ry:235};
export const spring = {...center};
export const spawn = [640,746];

export const retreatScenery = [
  [342,308,1.58,'plum'], [968,267,1.05,'bamboo',1],
  [192,488,.98,'rocks'], [1075,494,1.2,'bamboo',0],
  [312,695,1.13,'bamboo',1], [939,718,1.22,'youngPlum'],
  [523,132,.85,'rocks'], [793,142,.93,'bamboo',2],
  [355,873,.98,'rocks'], [920,896,.82,'rocks'],
  [421,233,.95,'lamp'], [859,233,.95,'lamp'], [427,681,1.02,'lamp'], [853,681,1.02,'lamp']
].sort((a,b)=>a[1]-b[1]);

// Ground contact in sprite coordinates. Canopies and cast shadows stay walkable.
const rockFootings = [[-31,0,10,5],[-17,-4,19,9],[11,-5,12,8],[24,0,15,6]];
const plumFootings = [[-7,-3,13,8],[-22,0,9,6],[8,0,8,4]];
const footingsByKind = {
  rocks:rockFootings,
  bamboo:[...rockFootings,[1,-10,35,4]],
  plum:plumFootings,
  youngPlum:plumFootings.map(([x,y,rx,ry])=>[x*.89-y*.1,y*.91,rx*.89,ry*.91]),
  lamp:[[0,1,24,7]]
};
const clearance = 4;
const obstacles = retreatScenery.flatMap(([x,y,scale,kind]) =>
  footingsByKind[kind].map(([dx,dy,rx,ry]) =>
    [x+dx*scale,y+dy*scale,rx*scale+clearance,ry*scale+clearance]));

export function radiusAt(x,y,{rx,ry}) {
  return Math.hypot((x-center.x)/rx,(y-center.y)/ry);
}

export function canWalk(x,y) {
  return x >= 18 && x <= mapWidth-18 && y >= 18 && y <= mapHeight-18 &&
    !obstacles.some(([cx,cy,rx,ry])=>
      Math.abs(x-cx)<rx && Math.abs(y-cy)<ry && ((x-cx)/rx)**2+((y-cy)/ry)**2<1);
}
export const waterAt = (x,y) => radiusAt(x,y,pool) < 1;
