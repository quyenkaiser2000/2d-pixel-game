import {clamp} from '../../engine/pixels.js';
import {bridgeDistance} from '../tong-mon/bridges.js';

// Map a foot position back to the same cross section used by the mason.
// The chord table is a starting estimate. A tangent correction eliminates
// the tiny side jumps at joins in that table.
export function locate(b,x,y){
  let d=bridgeDistance(b,x,y).position;
  for(let j=0;j<2;j++){
    const {x:u,y:v,tx,ty}=b.along(d);
    d+=tx*(x-u)+ty*(y-v);
  }
  const p=b.along(d);
  return {d,p,side:(y-p.y)*p.tx-(x-p.x)*p.ty};
}

export const railOffset=b=>b.width/2-4;

// The rail is one continuous strip, with a round cap at each terminal
// post. No separate grid-aligned square can catch a diagonal step.
function contact(b,x,y){
  const {d,p,side}=locate(b,x,y);
  const station=clamp(d,b.start,b.end);
  const {x:u,y:v,tx,ty}=station===d?p:b.along(station);
  const s=side<0?-railOffset(b):railOffset(b);
  const dx=x-u+ty*s,dy=y-v-tx*s;
  const radius=13+1.5*clamp(1-Math.min(station-b.start,b.end-station)/32,0,1);
  return {dx,dy,radius,dist:Math.hypot(dx,dy)};
}

// A coarse index only selects a candidate. The actual walk boundary
// and the height interpolation stay continuous across cell boundaries.
export function bridgeIndex(bridges){
  const size=64,cols=160,lookup=new Map();
  for(const b of bridges){
    for(let d=b.start;d<b.end+16;d+=16){
      const {x,y}=b.along(Math.min(d,b.end));
      const reach=b.width/2+105;
      for(let j=Math.floor((y-reach)/size);j<=(y+reach)/size;j++)
        for(let i=Math.floor((x-reach)/size);i<=(x+reach)/size;i++)
          lookup.set(j*cols+i,b);
    }
  }
  return (x,y)=>lookup.get(Math.floor(y/size)*cols+Math.floor(x/size));
}

export function onRail(b,x,y){
  const {radius,dist}=contact(b,x,y);
  return dist<radius;
}

// Consume a walk in short pieces. Project just the penetrating component
// out of the rail. A straight approach to a wall stops instead of jumping
// to an arbitrary side. Dash and click paths use the same walk boundary.
export function walkDeck(b,x,y,dx,dy,canWalk){
  const length=Math.hypot(dx,dy);
  const near=contact(b,x,y);
  if(near.dist>near.radius+length*1.1+1)return;
  const count=Math.max(1,Math.ceil(length/.55));
  const sx=dx/count,sy=dy/count;
  for(let i=0;i<count;i++){
    let a=x+sx,c=y+sy;
    const hit=contact(b,a,c);
    if(hit.dist<hit.radius){
      if(!hit.dist)break;
      const push=(hit.radius+.000001)/hit.dist-1;
      a+=hit.dx*push;c+=hit.dy*push;
      if((a-x)*dx+(c-y)*dy<=0)break;
    }
    if(!canWalk(a,c))break;
    x=a;y=c;
  }
  return [x,y];
}
