import {detailLine, pixel, polygon} from '../../engine/pixels.js';
import {bridgeOffset as offset} from './bridges.js';

function ribbon(ctx,stations,left,right,color,drop=0) {
  polygon(ctx,color,stations.map(point=>offset(point,left,0,drop))
    .concat(stations.slice().reverse().map(point=>offset(point,right,0,drop))));
}

function sample(along,first,last,spacing=6) {
  const count=Math.max(1,Math.ceil((last-first)/spacing));
  return Array.from({length:count+1},(_,i)=>along(first+(last-first)*i/count));
}

export function drawBridgeStructure(ctx,{along,start,end,width}) {
  const length=end-start;
  if(length<1) return;
  const spans=Math.ceil(length/84);
  for(let i=0;i<spans;i++) {
    const first=start+length*i/spans, last=start+length*(i+1)/spans;
    const stations=sample(along,first,last);
    const side=along((first+last)/2).tx<0?-1:1;
    const edge=side*width/2;
    const arch=stations.map((point,j)=>offset(point,edge,0,
      29-19*Math.sin(Math.PI*j/(stations.length-1))));
    polygon(ctx,'#506779',stations.map(point=>offset(point,edge)).concat([...arch].reverse()));
    polygon(ctx,'#80939d',arch.concat([...arch].reverse().map(([x,y])=>[x,y-3])));
    for(let j=1;j<arch.length-1;j+=2) {
      const [x,y]=arch[j];
      detailLine(ctx,x,y-1,x+(j<arch.length/2?2:-2),y-5,'#3e586b');
    }
    if(i===spans-1) continue;
    const [x,y]=offset(along(last),edge);
    polygon(ctx,'#4c6274',[[x-7,y],[x+7,y],[x+6,y+41],[x,y+48],[x-6,y+41]]);
    polygon(ctx,'#7a919d',[[x-7,y],[x-1,y],[x,y+48],[x-6,y+41]]);
    pixel(ctx,x-7,y+14,14,3,'#9aabb0');
  }
}

export function drawBridgePaths(ctx,{along,length,width,start,end,entries},colors) {
  for(const [surface,first,last] of [[entries[0],0,start],[entries[1],end,length]]) {
    if(!surface || last-first<1) continue;
    const [edge,fill]=colors[surface];
    const points=sample(along,first,last);
    const lane=width/2-5;
    ribbon(ctx,points,-lane-1,lane+1,edge);
    ribbon(ctx,points,-lane+1,lane-1,fill);
  }
}

function drawRail(ctx,along,{lateral,first,last}) {
  if(last<=first) return;
  const points=sample(along,first,last);
  for(const [drop,width,color] of [[-5,2,'#526b81'],[-8,1,'#d5e2e0']]) {
    ribbon(ctx,points,lateral-width,lateral+width,color,drop);
  }
  const count=Math.max(1,Math.ceil((last-first)/25));
  for(let i=0;i<=count;i++) {
    const [x,y]=offset(along(first+(last-first)*i/count),lateral);
    const footing=i===0 || i===count;
    if(footing) pixel(ctx,x-4,y-2,9,5,'#5e737e');
    pixel(ctx,x-2,y-10,5,12,'#657e90');
    pixel(ctx,x-2,y-11,5,2,'#d4ded9');
    pixel(ctx,x-2,y-8,1,7,'#abbebf');
  }
}

export function drawIslandBridge(ctx,{along,width,start,end,rails}) {
  if(end<=start) return;
  const half=width/2;
  const exposed=sample(along,start,end);
  ribbon(ctx,exposed,-half,half,'#718897',5);
  ribbon(ctx,exposed,-half,half,'#879da7');
  ribbon(ctx,exposed,-half+4,half-4,'#b8cacc');

  for(let s=start+5,row=0;s<end;s+=10,row++) {
    const p=along(s),nearEnd=Math.min(end,s+9);
    detailLine(ctx,...offset(p,-half+4),...offset(p,half-4),'#91a7af');
    detailLine(ctx,...offset(p,-half+4,1),...offset(p,half-4,1),'#dce9e5');
    const joint=(row%2?1:-1)*half*.23;
    detailLine(ctx,...offset(p,joint,2),...offset(along(nearEnd),joint),'#9fafb5');
  }
  for(const rail of rails) drawRail(ctx,along,rail);
}
