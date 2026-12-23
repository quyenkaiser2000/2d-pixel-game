import {clamp} from '../../engine/pixels.js';
import {bridgeOffset} from '../tong-mon/bridges.js';
import {arena} from './arena-plan.js';

// Measure masonry on the horizontal plane, then apply the slope once,
// together with the ground tile. The roundels share the courts' pitch.
export const pitch=.62;
// The axial flights sit between two existing palace staircases.
export const apronLength=b=>b.width>120?(b.stations.at(-1).y===arena.y?44:50):76;
export const forks=[[1760,4440,108],[1280,2960,103],[6856,2976,90]];
const smooth=v=>{const t=clamp(v,0,1);return t*t*(3-2*t);};

// All three lake paths meet on dry stone west of the original marker.
// Settle back onto the surveyed track well before the bridge sills.
export function pathPoint({x,y}){
  const bend=smooth((415-Math.abs(x-6904))/255)*smooth((442-Math.abs(y-2976))/233);
  return [x-48*bend,y];
}

function section(b,d){
  const [x,y]=pathPoint(b.along(d));
  const [u,v]=pathPoint(b.along(d-2)),[a,c]=pathPoint(b.along(d+2));
  const dx=a-u,dy=(c-v)/pitch,len=Math.hypot(dx,dy);
  // A short widening of the paving eases the narrow lane into the bridge.
  const approach=Math.min(Math.abs(b.start-d),Math.abs(d-b.end));
  const width=(b.width>120?58:47)+smooth((apronLength(b)+96-approach)/96)*9;
  return {x,y,nx:-dy/len*width,ny:dx/len*width*pitch};
}

export function across(row,f){
  return [row.x+row.nx*f,row.y+row.ny*f];
}

// The bridge rails use the collision plane's normal. Ease it into the
// projected road normal, keeping both corners of the last row coincident.
export function sillPoint(b,anchor,dir,t,f){
  const d=anchor+dir*t*apronLength(b);
  const [u,v]=bridgeOffset(b.along(d),f*(b.width/2+3));
  const [x,y]=across(section(b,d),f),a=smooth(t);
  return [u+(x-u)*a,v+(y-v)*a];
}

function arm(b,dir,seed){
  const apron=apronLength(b);
  const start=dir<0?b.start-apron:b.end+apron;
  const end=dir<0?0:b.length;
  const [x,y]=pathPoint(b.along(end));
  const fork=forks.find(([cx,cy])=>x===cx&&y===cy);
  const marks=[{d:start,length:0}];
  let last=section(b,start),length=0;
  // Accumulate physical length through the bend. End beneath the next
  // roundel or the court, so no contrasting end seam can show through.
  const stop=fork?fork[2]*.61:0;
  for(let d=start;d!==end;){
    d+=dir*Math.min(7,Math.abs(end-d));
    const p=section(b,d);
    length+=Math.hypot(p.x-last.x,(p.y-last.y)/pitch);
    marks.push({d,length});last=p;
    if(Math.hypot(x-p.x,(y-p.y)/pitch)<=stop)break;
  }
  const main=b.width>120,count=Math.max(1,Math.round(length/(main?31:27)));
  const rows=[];
  let j=1;
  for(let i=0;i<=count;i++){
    const dist=length*i/count;
    while(j<marks.length-1&&marks[j].length<dist)j++;
    const a=marks[j-1],z=marks[j];
    const row=section(b,a.d+(z.d-a.d)*(dist-a.length)/(z.length-a.length));
    // Lateral coordinates always run left to right in the direction of travel.
    row.nx*=dir;row.ny*=dir;
    rows.push(row);
  }
  return {rows,main,seed};
}

export function surveyWays(bridges){
  return bridges.flatMap((b,i)=>[arm(b,-1,751+i*173),arm(b,1,2371+i*179)]);
}

// Rasterise distance to each segment, not to the nearest paving stone.
// Sample beyond tile edges for the shaded banks and creeping plants.
export function wayField(ways,left,top,size){
  const pad=24,stride=(size+pad*2)/2;
  const dist=new Float32Array(stride*stride).fill(Infinity);
  const x0=left-pad,y0=top-pad;
  const courses=[];
  function mark(a,b,extra){
    const r=104+extra,u=a.x-x0,v=(a.y-y0)/pitch;
    const dx=b.x-a.x,dy=(b.y-a.y)/pitch,len=dx*dx+dy*dy||1;
    const first=Math.max(0,Math.floor((Math.min(u,u+dx)-r)/2));
    const last=Math.min(stride,Math.ceil((Math.max(u,u+dx)+r)/2));
    const low=Math.max(0,Math.floor((Math.min(v,v+dy)-r)*pitch/2));
    const high=Math.min(stride,Math.ceil((Math.max(v,v+dy)+r)*pitch/2));
    for(let j=low;j<high;j++){
      const y=j*2/pitch-v;
      for(let i=first;i<last;i++){
        const x=i*2-u,t=clamp((x*dx+y*dy)/len,0,1);
        const k=j*stride+i,d=Math.sqrt((x-t*dx)**2+(y-t*dy)**2)-extra;
        if(d<dist[k])dist[k]=d;
      }
    }
  }
  for(const {rows,seed,main} of ways)for(let i=1;i<rows.length;i++){
    const a=rows[i-1],b=rows[i];
    if(a.x<left-165||a.x>left+size+165||a.y<top-122||a.y>top+size+122)continue;
    mark(a,b,0);
    if(a.x>=left-125&&a.x<=left+size+125&&a.y>=top-90&&a.y<=top+size+90)
      courses.push({a,b,main,index:i,seed:seed+i*7187});
  }
  for(const [x,y,r] of forks)mark({x,y},{x,y},r-47);
  return {courses,distance:(x,y)=>dist[Math.round((y-y0)/2)*stride+Math.round((x-x0)/2)]};
}
