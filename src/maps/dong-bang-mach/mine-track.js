import {mineRail,fixtures,projectY} from './layout.js';

// Work in the plane of the paving stones. The camera shortens the north
// axis, not the gauge or the spacing between the two axles.
export const halfGauge=21,railHeight=5;
const pitch=.64;
const distance=(a,b)=>Math.hypot(b[0]-a[0],(b[1]-a[1])/pitch);
const unit=(a,b)=>{
  const n=distance(a,b);
  return [(b[0]-a[0])/n,(b[1]-a[1])/pitch/n];
};

function section(x,y,dx,dy,d){
  const plan=(n=0,s=0)=>[x+dx*s-dy*n,y+(dy*s+dx*n)*pitch];
  const at=(n=0,z=0,s=0)=>{
    const [u,v]=plan(n,s);
    return [u,projectY(u,v)-z];
  };
  return {x,y,dx,dy,d,at,plan};
}

function curve(samples,a,b,c,d){
  const count=Math.ceil((distance(a,b)+distance(b,c)+distance(c,d))/6);
  for(let i=0;i<count;i++){
    const t=i/count,q=1-t;
    samples.push(a.map((u,j)=>q*q*q*u+3*t*q*q*b[j]+3*t*t*q*c[j]+t*t*t*d[j]));
  }
}

function measure(points,closed){
  let length=0;
  const last=points.length-1;
  return points.map(([x,y],i)=>{
    if(i)length+=distance(points[i-1],points[i]);
    const a=points[i-1]??points[closed?last-1:0];
    const b=points[i+1]??points[closed?1:last];
    return section(x,y,...unit(a,b),length);
  });
}

// The original landmark samples also seed the collision layout. Round the
// old Y junction only for rendering and give the siding a tangent entry.
function buildTrack(){
  const exit=mineRail.findIndex(([x,y],i)=>i>0&&x===mineRail[0][0]&&y===mineRail[0][1]);
  const start=exit-5,join=5;
  const approach=mineRail[start],resume=mineRail[join];
  const axis=i=>unit(mineRail[i-1],mineRail[i+1]);
  const along=(i,length)=>{
    const [x,y]=mineRail[i],[dx,dy]=axis(i);
    return [x+dx*length,y+dy*length*pitch];
  };
  const main=[],siding=[];
  curve(main,approach,along(start,176),along(join,-123),resume);
  for(let i=join;i<start;i++){
    const l=distance(mineRail[i],mineRail[i+1])/3;
    curve(main,mineRail[i],along(i,l),along(i+1,-l),mineRail[i+1]);
  }
  main.push(approach);
  curve(siding,approach,along(start,158),[2920,6404],mineRail.at(-1));
  siding.push(mineRail.at(-1));
  const loop=measure(main,true),spur=measure(siding,false);
  // Both paths leave the same switch tongue. Use exactly the same
  // cross section on the join, including the two outer edges.
  spur[0]=loop[0];
  return {loop,spur};
}
export const {loop,spur}=buildTrack();

export function sectionAt(track,d){
  let lo=0,hi=track.length-1;
  if(d<=0)return track[lo];
  if(d>=track[hi].d)return track[hi];
  while(hi>lo+1){
    const mid=(lo+hi)>>1;
    if(track[mid].d<=d)lo=mid;else hi=mid;
  }
  const a=track[lo],b=track[hi],t=(d-a.d)/(b.d-a.d);
  const dx=a.dx+(b.dx-a.dx)*t,dy=a.dy+(b.dy-a.dy)*t,len=Math.hypot(dx,dy);
  return section(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,dx/len,dy/len,d);
}

// Project a rigid cart along the local tangent. Intersect each axle
// with both rail heads, rather than shearing a front view of the cart.
function cartFrame({x,y}){
  const track=loop.find(p=>p.x===x&&p.y===y);
  const dir=Math.sign(track.dx);
  const foot=projectY(x,y);
  const point=(s,n,z=0)=>{
    const [u,v]=track.at(dir*n,z,dir*s);
    return [u-x,v-foot];
  };
  const contacts=[];
  for(const n of [-halfGauge,halfGauge]){
    const edge=loop.filter(p=>Math.abs(p.d-track.d)<55).map(p=>{
      const [u,v]=p.plan(dir*n);
      return {s:dir*((u-x)*track.dx+(v-y)*track.dy/pitch),x:u-x,y:projectY(u,v)-foot-railHeight};
    }).sort((a,b)=>a.s-b.s);
    for(const s of [-33,33]){
      const i=edge.findIndex(p=>p.s>=s);
      const a=edge[i-1],b=edge[i],t=(s-a.s)/(b.s-a.s);
      contacts.push({s,n,at:[a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t]});
    }
  }
  return {x,y,point,contacts};
}
export const cartFrames=fixtures.map(cartFrame);
