// Distances are in map units. The top-down plan is authoritative for paths
// and collision; the camera projects a point to (x, y - elevation).
export const arrivalCourt={name:'Đài Truyền Tống',x:445,y:316,w:150,h:86,cut:42,rise:18};
const {x:cx,y:cy,w,h,cut,rise}=arrivalCourt;
export const arrivalLamps=[-1,1].map(s=>[cx+s*(w-cut-14),cy+h-13]);

export function insideCourt(c,x,y,pad=0) {
  const dx=c.w-Math.abs(x-c.x),dy=c.h-Math.abs(y-c.y);
  return dx>=-pad && dy>=-pad && dx+dy>=c.cut-pad*Math.SQRT2;
}

// The head lies on the outside edge. (sx,sy) runs along that edge,
// (dx,dy) runs outwards to the snow. The approach inside is level.
function flight(x,y,dx,dy,sx,sy,top,bottom,apronRun) {
  const width=t=>top+(bottom-top)*t;
  function point(t,v) {
    return [x+dx*t+sx*v,y+dy*t+sy*v];
  }
  // Past the last riser a short level apron narrows into the path.
  function apronPoint(t,v) {
    return point(1+t*apronRun,v*(bottom-4*t));
  }
  // Only extend the walkable lane inwards through the rim's collision
  // margin. The height calculation starts at t=0 exactly.
  const approachLimit=-8*Math.hypot(sx,sy)/Math.abs(dx*sy-dy*sx);
  function sample(px,py,projected,pad,approach=false) {
    // Projection shortens the rear flight and lengthens the front one.
    const alongY=projected?dy+rise:dy;
    const u=px-x,v=py-y+(projected?rise:0);
    const det=dx*sy-alongY*sx;
    const t=(u*sy-v*sx)/det;
    if(t<(approach?approachLimit:-1e-9) || t>1+apronRun) return;
    const across=Math.abs((v*dx-u*alongY)/det);
    if(t>1+1e-9) {
      // An apron is at ground level. It needs paving but no side wall
      // or aiming correction beyond the foot of the staircase.
      if(!projected && pad===0 && across<=bottom-4*(t-1)/apronRun) return 1;
      return;
    }
    const progress=Math.max(0,Math.min(1,t));
    if(across<=width(progress)+pad) return progress;
  }
  return {point,width,sample,apronPoint,count:3};
}

// The south-east flight spans the middle of the chamfer, parallel to
// the entire face x + y = cx + cy + w + h - cut.
export const eastStair=flight(cx+w-cut/2,cy+h-cut/2,30,16,-1,1,16,18,1/4);
export const arrivalStairs=[
  flight(cx-w,298,-21,-6,0,1,14,12,1/21),
  // The north flight recedes from the wide court lip toward the trail.
  flight(cx+49,cy-h,0,-45,1,0,30,23,6/45),
  eastStair
];

function stairAt(x,y,projected=false,pad=0) {
  if(x<270 || x>645 || y<175 || y>425) return;
  for(const stair of arrivalStairs) {
    const t=stair.sample(x,y,projected,pad);
    if(t!==undefined) return t;
  }
}

export function onArrivalSteps(x,y) {
  return stairAt(x,y)!==undefined;
}

export function arrivalHeight(x,y) {
  if(y<175 || y>425 || x<270 || x>645) return 0;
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
  if(x<270 || x>645 || y<175 || y>425) return false;
  // Reserve the cheek walls on both sides, keeping each mouth open.
  if(stairAt(x,y,false,4)!==undefined) return stairAt(x,y,false,-3)===undefined;
  // Also reserve the strip hidden behind the lip or the stair cheeks.
  // Every walkable contact must have a unique projected point for aiming.
  if(insideCourt(arrivalCourt,x,y,-5)) return stairAt(x,y-rise,true,2)!==undefined;
  if(insideCourt(arrivalCourt,x,y)) {
    return !arrivalStairs.some(stair=>stair.sample(x,y,false,-3,true)!==undefined);
  }
  return insideCourt(arrivalCourt,x,y,5) || insideCourt(arrivalCourt,x,y+rise,3) ||
    stairAt(x,y,true,2)!==undefined;
}
