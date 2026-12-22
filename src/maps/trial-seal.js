import {ellipse} from '../engine/pixels.js';
import {arc,diamond,outline,TAU} from './tong-mon/inlay-art.js';

// The room sends progress every 66 ms. Advance continuously between packets
// and don't replay a completed opening on a reconnect or a graphics change.
export function createSealClock(duration){
  let start;
  return (data,reduced,now)=>{
    if(!data?.open){start=undefined;return 0;}
    if(reduced || !Number.isFinite(data.openedAge) || data.openedAge>=duration){
      start=-Infinity;
      return Infinity;
    }
    start??=now-Math.max(0,data.openedAge);
    return now-start;
  };
}

// The minimap is always a plan view; size the lock in screen pixels.
export function drawSealLocks(g,left,top,scale,whole,thresholds,color='#78ecc1'){
  for(const {x,y,w,h} of thresholds){
    const u=left+x*scale,v=top+y*scale,dx=w*scale/2,dy=h*scale/2;
    if(u+dx<-14||v+dy<-14||u-dx>g.canvas.width+14||v-dy>g.canvas.height+14)continue;
    g.save();
    g.translate(Math.round(u),Math.round(v));
    g.lineCap='round';
    const ends=[[-dx,-dy],[dx,dy]];
    outline(g,ends,'#0a1621',whole?5:7,false);
    outline(g,ends,color,whole?2:3,false);
    for(const [a,b] of ends)diamond(g,a,b,2.5,3,'#ffe09a');
    if(!whole)g.scale(1.35,1.35);
    ellipse(g,'#112932',0,0,9,9);
    arc(g,0,0,8,8,0,TAU,color,1.2);
    arc(g,0,-1,3,4,Math.PI,TAU,'#ffde95',1.8);
    g.fillStyle='#ffde95';g.fillRect(-4,-1,8,6);
    g.fillStyle='#183032';g.fillRect(-1,.5,2,3);
    g.restore();
  }
}
