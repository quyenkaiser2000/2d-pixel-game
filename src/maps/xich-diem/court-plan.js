// Plan coordinates are measured at the upper lip of each flight. Keep the
// same octagon, stair throats and runs for painting, picking and collision.
export const plinth=23,frontRun=32,backRun=40,sideRun=36,steps=4;
// The light and the carved channels share one local floor projection.
export const sealPitch=.54;
export const sealOffset=d=>d.seal==='key'?56:0;
export const sealSpokes={ember:8,sun:12,star:6,chain:4,kiln:3,crown:8,key:4};
const wallDepth=14;
export const terraces=[
  {x:3900,y:5496,w:232,h:135,seal:'ember',south:0,north:true,cut:59,r:123},
  {x:3900,y:4632,w:375,h:229,seal:'sun',south:-68,sides:[[-1,-55],[1,-61]],cut:74,r:157},
  {x:1536,y:1656,w:342,h:234,seal:'chain',south:0,sides:[[1,-47]],cut:57,r:155},
  {x:6280,y:1624,w:340,h:226,seal:'kiln',south:0,sides:[[-1,-92]],cut:73,r:159},
  {x:3900,y:840,w:427,h:273,seal:'crown',south:0,cut:142,r:235,wide:92},
  {x:3900,y:1520,w:241,h:201,seal:'key',south:0,north:true,cut:48,r:104,wide:132},
  // The island and its two iron decks share one level above the magma.
  {x:6216,y:3240,w:155,h:103,seal:'star',cut:77,r:92,flush:true}
];
export const courts=terraces.map(({x,y,w,h})=>[x,y,w,h]);
for(const p of terraces){
  p.wide??=68;
  p.flights=[];
  const flight=(nx,ny,x,y,run,half)=>p.flights.push({nx,ny,x:p.x+x,y:p.y+y,run,half,flank:nx?backRun:12});
  if(p.south!==undefined)flight(0,1,p.south,p.h,frontRun,p.wide);
  if(p.north)flight(0,-1,0,-p.h,backRun,61);
  for(const [s,v] of p.sides??[])flight(s,0,s*p.w,v,sideRun,42);
}

// One signed distance for the corner cuts as well as the straight walls.
// In this projection a chamfer moves two units east for one unit south.
function rim(p,u,v){
  return Math.max(u,v,.5*(u+p.cut)+v);
}
export function onPavement(p,x,y){
  return rim(p,Math.abs(x-p.x)-p.w,Math.abs(y-p.y)-p.h)<=0;
}

// The floor stays level all the way to its lip. Outside a stair, interpolate
// only through the solid masonry. The far edge needs more plan depth than
// the rise so y - z stays strictly increasing for mouse picking.
export function courtLift(x,y){
  for(const p of terraces){
    const v=Math.abs(y-p.y)-p.h;
    if(v>backRun||p.flush)continue;
    const u=Math.abs(x-p.x)-p.w;
    if(u>sideRun)continue;
    const edge=rim(p,u,v);
    if(edge<=0)return plinth;
    let fall=Math.max(u/wallDepth,Math.max(v,.5*(u+p.cut)+v)/(y<p.y?backRun:wallDepth));
    for(const f of p.flights){
      const a=x-f.x,b=y-f.y;
      const d=a*f.nx+b*f.ny;
      if(d<0||d>f.run)continue;
      const across=Math.abs(a*f.ny-b*f.nx);
      fall=Math.min(fall,Math.max(d/f.run,(across-f.half)/f.flank));
    }
    return plinth*Math.max(0,1-fall);
  }
  return 0;
}

// Only used during construction of the shared client/server solid grid.
export function wallAt(p,x,y,pad){
  const u=Math.abs(x-p.x)-p.w,v=Math.abs(y-p.y)-p.h;
  if(p.flush)return rim(p,u,v)>-6 && Math.abs(y-p.y)>47;
  if(rim(p,u,v)<-6)return false;
  for(const f of p.flights){
    const a=x-f.x,b=y-f.y,d=a*f.nx+b*f.ny;
    if(d< -12||d>f.run+pad)continue;
    const width=Math.abs(a*f.ny-b*f.nx);
    if(width<=f.half-8)return false;
    if(width<=f.half+8||(width<f.half+f.flank+pad&&d<f.run+pad))return true;
  }
  // A coordinate rounds to the closest cell centre. Reject a cell if its
  // inward corner still lies on the vertical face, including cut corners.
  return u-pad<wallDepth && Math.max(v-pad,.5*(u-pad+p.cut)+v-pad)<(y<p.y?backRun:wallDepth);
}

// Smooth stride over the same four noses used in the art. Walking parallel
// to an edge, standing still and mounted movement produce no vertical kick.
export function courtStep(hero,dir){
  if(!dir||hero.mounted||!hero.stride)return 0;
  for(const p of terraces){
    if(Math.abs(hero.y-p.y)>p.h+backRun||Math.abs(hero.x-p.x)>p.w+sideRun)continue;
    for(const f of p.flights){
      const a=hero.x-f.x,b=hero.y-f.y,t=(a*f.nx+b*f.ny)/f.run;
      if(t<=0||t>=1||Math.abs(a*f.ny-b*f.nx)>f.half)continue;
      return Math.abs(dir.x*f.nx+dir.y*f.ny)*2.1*Math.sin(Math.PI*t*steps)**2;
    }
  }
  return 0;
}
