import {clamp} from '../../engine/pixels.js';
import {bridgeInfo,gardenBridges,project,road,rooms} from './layout.js';

const pitch=.64;
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=x=>{const u=clamp(x,0,1);return u*u*(3-2*u);};
const {ax,ay,bx,by,halfWidth}=bridgeInfo;
const length=Math.hypot(bx-ax,by-ay);
const ford=gardenBridges.find(b=>b.y===rooms.garden.y);
const stop=road.findIndex(([x,y])=>x===ax&&y===ay);

// Relax the inside corners a little without moving the walking route.
// Keep the deck level all the way to each sill, including the side facing
// the grove, where the original track already curves away from the water.
function align([x,y],index){
  const camp=smooth((310-Math.hypot(x-rooms.camp.x,y-rooms.camp.y))/171);
  const bend=smooth((269-Math.hypot(x-2640,y-8780))/198);
  const garden=smooth((262-Math.hypot(x-593,y-7910))/146);
  const radius=camp>0?6:4;
  let u=0,v=0,total=0;
  for(let j=-radius;j<=radius;j++){
    const [a,b]=road[clamp(index+j,0,stop)];
    const w=radius+1-Math.abs(j);
    u+=a*w;v+=b*w;total+=w;
  }
  const weight=Math.max(camp,bend*.91,garden,Math.min(index,stop-index,1)*.23);
  const sill=smooth((ford.w/2+173-Math.abs(x-ford.x))/116)*smooth((150-Math.abs(y-ford.y))/91);
  return [mix(x,u/total,weight),mix(mix(y,v/total,weight),ford.y,sill)];
}

// Measure the actual run on the ground plane, not the screen. Changing
// direction no longer makes a single paving stone stretch up the slope.
function stations(){
  const route=road.slice(0,stop+1).map(align);
  const marks=[0];
  for(let j=1;j<route.length;j++){
    const [x,y]=route[j], [u,v]=route[j-1];
    marks.push(marks[j-1]+Math.hypot(x-u,(y-v)/pitch));
  }
  const total=marks.at(-1),count=Math.round(total/35);
  const samples=[];
  for(let j=0,k=1;j<=count;j++){
    const d=total*(j/count);
    while(k<marks.length-1&&marks[k]<d)k++;
    const t=(d-marks[k-1])/(marks[k]-marks[k-1]);
    const [x,y]=route[k-1].map((v,i)=>mix(v,route[k][i],t));
    samples.push({x,y,remaining:total-d});
  }
  return samples;
}

// The bridge normals are measured in gameplay units. Resolve the skew on
// the last few land courses so both ends coincide with the rail posts.
function section({x,y,remaining},i,marks){
  const a=marks[i-1]??marks[i],b=marks[i+1]??marks[i];
  const dx=b.x-a.x,dy=(b.y-a.y)/pitch,len=Math.hypot(dx,dy);
  const near=(u,v,r)=>smooth(1-Math.hypot(x-u,(y-v)/pitch)/r);
  const flare=smooth((311-remaining)/311);
  const fordEdge=smooth((ford.w/2+172-Math.abs(x-ford.x))/115)*smooth(1-Math.abs(y-ford.y)/185);
  const normal=95-12*near(1440,8900,1250)-19*near(2620,8750,179)
    -27*near(593,7910,239)-32*near(1430,4098,218);
  const radius=mix(normal,ford.h*.5/pitch,fordEdge);
  const nx=mix(-dy/len*radius,-(by-ay)*halfWidth/length,flare);
  const ny=mix(dx/len*radius*pitch,(bx-ax)*halfWidth/length,flare);
  const [u,v]=project(x,y);
  const side=s=>project(x+nx*s,y+ny*s);
  return {x:u,y:v,planY:y,left:side(-1),right:side(1),flare,fordEdge};
}

export const paving=stations().map(section);

export function interpolate(a,b){
  const midX=(a.right[0]+a.left[0])*.5,midY=(a.right[1]+a.left[1])*.5;
  const endX=(b.right[0]+b.left[0])*.5,endY=(b.right[1]+b.left[1])*.5;
  // At a change of grade, the projected centres are not quite halfway
  // between the projected corners. Keep both wheel tracks on the ground.
  return (t,s)=>[
    mix(midX+(a.right[0]-midX)*s,endX+(b.right[0]-endX)*s,t),
    mix(midY+(a.right[1]-midY)*s,endY+(b.right[1]-endY)*s,t)+mix(a.y-midY,b.y-endY,t)*(1-s*s)
  ];
}
