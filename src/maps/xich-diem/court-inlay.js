import {diamond,outline} from '../tong-mon/inlay-art.js';
import {landscape} from './layout.js';
import {sealOffset,sealPitch} from './court-plan.js';

// Trace each inlay once from the edge of the inclined medallion to a
// physical socket. The cached stone and the running spark use the same path.
const runs=new Map();
export function channels(d){
  if(runs.has(d))return runs.get(d);
  const lines=[],center=d.y+sealOffset(d);
  const {props}=landscape();
  function link(x,y,source){
    const a=Math.atan2(y/sealPitch,x),u=Math.cos(a)*d.r,v=Math.sin(a)*d.r*sealPitch;
    const s=Math.sign(x);
    const bend=Math.min(Math.abs(y-v)*.5,Math.abs(x-u)*.25);
    const direction=Math.sign(y-v);
    const path=[[u,v],[u+2*bend*s,v+bend*direction],[x-2*bend*s,y-bend*direction],[x,y]];
    const points=[path[0]],lengths=[0];
    let length=0;
    for(const p of path.slice(1)){
      const [i,j]=points.at(-1),l=Math.hypot(p[0]-i,(p[1]-j)/sealPitch);
      if(l<.05)continue;
      points.push(p);lengths.push(length+=l);
    }
    if(length>1)lines.push({points,lengths,length,side:s,source});
  }
  for(const p of props){
    const x=p.x-d.x,y=p.y-center;
    if(Math.abs(x)>d.w||Math.abs(p.y-d.y)>d.h)continue;
    if(p.kind==='brazier')link(x,y,'brazier');
    if(p.kind==='gate'&&d.seal==='key')
      for(const s of [-1,1])link(s*p.size*.28,y,'gate');
    if(p.kind==='idol'||p.kind==='jail'||p.kind==='forge')
      for(const s of [-1,1])link(s*p.size*.185,y,p.kind);
  }
  runs.set(d,lines);
  return lines;
}

export function paintChannels(g,d){
  g.save();g.translate(0,sealOffset(d));
  for(const {points} of channels(d)){
    outline(g,points.map(([x,y])=>[x,y+1]),'#d0956059',7,false);
    for(const [w,c] of [[7,'#211624'],[4.7,'#a4643c'],[3.1,'#392033']])
      outline(g,points,c,w,false);
    const [u,v]=points[1];
    diamond(g,u,v,8,4.5,'#261220');diamond(g,u,v,6.5,3.4,'#d28b4b');
    diamond(g,u,v,4.4,2.3,'#902d21');
  }
  g.restore();
}
