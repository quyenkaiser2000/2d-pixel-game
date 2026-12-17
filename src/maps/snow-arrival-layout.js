// Distances are in map units. The top-down plan is authoritative for paths
// and collision; the camera projects a point to (x, y - elevation).
export const arrivalCourt={name:'Đài Truyền Tống',x:445,y:316,w:150,h:86,cut:42,rise:0};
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
  flight(313,292,286,292,0,1,13,16,4),
  flight(480,248,480,225,1,0,22,25,4),
  flight(574,350,603,350,0,1,13,16,4)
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
