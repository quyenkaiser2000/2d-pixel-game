// Distances are in map units. The top-down plan is authoritative for paths
// and collision; the camera projects a point to (x, y - elevation).
export const arrivalCourt={name:'Đài Truyền Tống',x:445,y:316,w:150,h:86,cut:42,rise:18};
export const arrivalLamps=[-1,1].map(s=>[arrivalCourt.x+s*108,arrivalCourt.y+73]);
const {rise}=arrivalCourt;

export function insideCourt(c,x,y,pad=0) {
  const dx=c.w-Math.abs(x-c.x),dy=c.h-Math.abs(y-c.y);
  return dx>=-pad && dy>=-pad && dx+dy>=c.cut-pad*Math.SQRT2;
}

// Each flight runs from a recessed landing to the snow. The second axis
// follows a tread across its width. The eastern road meets the rim obliquely.
function flight(x,y,endX,endY,sx,sy,top,bottom,count) {
  const dx=endX-x,dy=endY-y;
  const width=t=>top+(bottom-top)*t;
  function point(t,v) {
    return [x+dx*t+sx*v,y+dy*t+sy*v];
  }
  // Solve the same two axes in plan or in the projected image. The back
  // staircase shortens in projection, the one facing the camera lengthens.
  function sample(px,py,projected,pad) {
    const alongY=projected?dy+rise:dy;
    const u=px-x,v=py-y+(projected?rise:0);
    const det=dx*sy-alongY*sx;
    const t=(u*sy-v*sx)/det;
    if(t< -1e-9 || t>1+1e-9) return;
    const across=Math.abs((v*dx-u*alongY)/det);
    if(across<=width(t)+pad) return Math.max(0,Math.min(1,t));
  }
  return {point,width,sample,count};
}

export const arrivalStairs=[
  flight(315,296,282,292,0,1,15,14,6),
  flight(480,246,503,185,1,0,23,18,7),
  flight(577,337,612,366,-1,.45,17,19,6)
];

function stairAt(x,y,projected=false,pad=0) {
  if(x<270 || x>645 || y<175 || y>385) return;
  for(const stair of arrivalStairs) {
    const t=stair.sample(x,y,projected,pad);
    if(t!==undefined) return t;
  }
}

export function onArrivalSteps(x,y) {
  return stairAt(x,y)!==undefined;
}

export function arrivalHeight(x,y) {
  if(y<175 || y>405 || x<270 || x>645) return 0;
  const t=stairAt(x,y);
  // Feet follow the pitch line through the centres of the treads, avoiding
  // a vertical camera jerk on every nosing.
  if(t!==undefined) return rise*(1-t);
  return insideCourt(arrivalCourt,x,y)?rise:0;
}

export function arrivalGroundY(x,y) {
  const t=stairAt(x,y,true);
  if(t!==undefined) return y+rise*(1-t);
  if(insideCourt(arrivalCourt,x,y+rise)) return y+rise;
  return y;
}

export function atArrivalWall(x,y) {
  if(x<270 || x>645 || y<175 || y>408) return false;
  // Reserve the cheek walls on both sides, keeping each mouth open.
  if(stairAt(x,y,false,4)!==undefined) return stairAt(x,y,false,-3)===undefined;
  // Also reserve the strip hidden behind the lip or the stair cheeks.
  // Every walkable contact must have a unique projected point for aiming.
  if(insideCourt(arrivalCourt,x,y,-5)) return stairAt(x,y-rise,true,2)!==undefined;
  return insideCourt(arrivalCourt,x,y,5) || insideCourt(arrivalCourt,x,y+rise,3) ||
    stairAt(x,y,true,2)!==undefined;
}
