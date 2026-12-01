import {detailLine, pixel, polygon} from '../../engine/pixels.js';
import {bridgeOffset as offset} from './bridges.js';

function strip(ctx,stations,a,b,color,drop=0) {
  polygon(ctx,color,stations.map(point=>offset(point,a,0,drop))
    .concat(stations.slice().reverse().map(point=>offset(point,b,0,drop))));
}

function spanStations(along,first,last) {
  const count=Math.max(1,Math.ceil((last-first)/7));
  return Array.from({length:count+1},(_,i)=>along(first+(last-first)*i/count));
}

function floorJoint(ctx,along,first,last,half,startColor,endColor) {
  const a=along(first),b=along(last);
  const tint=ctx.createLinearGradient(a.x,a.y,b.x,b.y);
  tint.addColorStop(0,startColor);
  tint.addColorStop(1,endColor);
  strip(ctx,spanStations(along,first,last),-half,half,tint);
}

function abutment(ctx,point,width,stone,front) {
  const w=width/2+8;
  const outline=[[-w+7,-19],[w-7,-19],[w,-12],[w,12],
    [w-7,19],[-w+7,19],[-w,12],[-w,-12]];
  polygon(ctx,'#394e65',outline.map(([v,s])=>offset(point,v,s,13)));
  polygon(ctx,'#647b8a',outline.map(([v,s])=>offset(point,v,s,6)));
  polygon(ctx,stone,outline.map(([v,s])=>offset(point,v,s)));
  polygon(ctx,'#dce5db',outline.map(([v,s])=>offset(point,v*.89,s*.85)));
  polygon(ctx,'#a7babf',outline.map(([v,s])=>offset(point,v*.83,s*.76)));
  const lane=width/2-6;
  polygon(ctx,'#c2d1d5',[offset(point,-lane,-18),offset(point,lane,-18),
    offset(point,lane,18),offset(point,-lane,18)]);
  for(const s of [-16,-5,6,17]) {
    detailLine(ctx,...offset(point,-lane,s),...offset(point,lane,s),'#90a5ad');
    detailLine(ctx,...offset(point,-lane,s+1),...offset(point,lane,s+1),'#dfe6df');
  }
  for(const side of [-1,1]) {
    const v=w*side-5*side;
    const [x,y]=offset(point,v,front*17);
    pixel(ctx,x-4,y-5,9,7,'#718797');
    pixel(ctx,x-4,y-6,9,2,'#d2ded7');
  }
}

function drawArch(ctx,a,b,side,half,drop) {
  const edge=(point,depth)=>offset(point,side*half,0,depth);
  const topA=edge(a,0),topB=edge(b,0);
  const dx=topB[0]-topA[0],dy=topB[1]-topA[1];
  const arch=Array.from({length:15},(_,i)=>{
    const t=i/14;
    return [topA[0]+dx*t,topA[1]+dy*t+drop-17*Math.sin(t*Math.PI)];
  });
  polygon(ctx,'#546d83',[topA,topB,...arch.slice().reverse()]);
  polygon(ctx,'#78909f',arch.concat(arch.slice().reverse().map(([x,y])=>[x,y-4])));
  for(let i=1;i<arch.length-1;i+=2) {
    const [x,y]=arch[i];
    detailLine(ctx,x,y-1,x+(i<7?3:-3),y-7,'#4a6578');
  }
}

export function drawIslandBridge(ctx,bridge) {
  const {stations,along,length,width,docks,flush}=bridge;
  const half=width/2, forwardSide=docks[0].tx+docks[1].tx<0?-1:1;
  const start=flush?22:0,end=flush?length-30:length;
  const span=end-start,slices=Math.max(1,Math.ceil(span/86));

  for(let i=0;i<slices;i++) {
    const a=along(start+span*i/slices), b=along(start+span*(i+1)/slices);
    drawArch(ctx,a,b,forwardSide,half,29);
  }
  for(let i=1;i<slices;i++) {
    const point=along(start+span*i/slices);
    const [x,y]=offset(point,forwardSide*(half-2));
    polygon(ctx,'#546d80',[[x-8,y+1],[x+8,y+1],[x+7,y+36],[x+1,y+48],[x-8,y+36]]);
    polygon(ctx,'#7791a0',[[x-8,y+1],[x-1,y+7],[x+1,y+48],[x-8,y+36]]);
    pixel(ctx,x-8,y+10,16,3,'#95a7ab');
  }
  const exposed=flush?spanStations(along,start,end):stations;
  strip(ctx,exposed,-half,half,'#778d9d',5);
  strip(ctx,stations,-half,half,'#82969f');
  strip(ctx,stations,-half+5,half-5,'#c2d1d5');
  strip(ctx,stations,-half+10,half-10,'#b8cacc');
  strip(ctx,stations,-2,2,'#a7b8bb');
  for(let s=10,row=0;s<length-3;s+=12,row++) {
    const p=along(s);
    const [x1,y1]=offset(p,-half+6),[x2,y2]=offset(p,half-6);
    const [bx,by]=offset(p,-half+6,1),[ex,ey]=offset(p,half-6,1);
    detailLine(ctx,x1,y1,x2,y2,row%3?'#97aeb7':'#809ba8');
    detailLine(ctx,bx,by,ex,ey,'#dce9e5');
    const joint=(row%2?1:-1)*half*.27;
    detailLine(ctx,...offset(p,joint,2),...offset(along(Math.min(length,s+11)),joint),'#9fafb5');
  }

  if(flush) {
    floorJoint(ctx,along,0,30,half,'#b7bfba','#b7bfba00');
    floorJoint(ctx,along,length-44,length,half,'#abcbd000','#abcbd0');
  } else {
    for(let i=0;i<docks.length;i++) abutment(ctx,docks[i],width,'#8399a5',i===0?1:-1);
  }
  for(const side of [-1,1]) {
    const edge=side*(half-2);
    const first=flush?start+3:19,last=flush?end-2:length-19;
    const rail=spanStations(along,first,last);
    strip(ctx,rail,edge-2,edge+2,'#526b81',-5);
    strip(ctx,rail,edge-1,edge+1,'#d5e2e0',-8);
    const posts=Math.max(2,Math.round((last-first)/29));
    for(let i=0;i<=posts;i++) {
      const p=along(first+(last-first)*i/posts),[x,y]=offset(p,edge);
      pixel(ctx,x-2,y-10,5,13,'#657e90');
      pixel(ctx,x-2,y-11,5,2,'#d4ded9');
      pixel(ctx,x-2,y-8,1,7,'#abbebf');
    }
  }
}
