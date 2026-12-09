import {pixel, randomFrom} from '../../engine/pixels.js';
import {rooms} from './layout.js';

const tau=Math.PI*2;
const breezeAt=time=>3*Math.sin(time*.48)+1.2*Math.sin(time*.96+.8);

export function createLakeSnow() {
  const {x,y,rx,ry}=rooms.lake;
  const random=randomFrom(365217);
  const flakes=Array.from({length:11},(_,i)=>{
    const angle=random()*tau, radius=Math.sqrt(random())*.90;
    const depth=i<2?2:i<6?1:0;
    return {x:x+Math.cos(angle)*rx*radius,y:y+Math.sin(angle)*ry*radius,
      height:38+depth*17+random()*21,wind:8+random()*11,period:9+random()*6,
      phase:random(),depth,rock:random()*tau};
  });

  return function drawLakeSnow(g,time,{left,top,right,bottom}) {
    if(left>x+rx || right<x-rx || top>y+ry || bottom<y-ry-130) return;
    g.save();
    for(const flake of flakes) {
      const age=(time/flake.period+flake.phase)%1;
      const air=.73;
      if(age>.89) continue;
      const fall=Math.min(age/air,1);
      const remaining=1-fall;
      // Anchor drift at the landing point so it never slides once on the ice.
      const flutter=Math.sin(fall*10+flake.rock)*(1+flake.depth*2);
      const drift=breezeAt(time)-breezeAt(time+flake.period*(air-age));
      const px=flake.x+remaining*(flutter+drift-flake.wind), py=flake.y-flake.height*remaining;
      if(px<left-3 || px>right+3 || py<top-3 || py>bottom+3) continue;
      if(age>=air) {
        g.globalAlpha=(.89-age)/(.89-air)*.25;
        pixel(g,px,py,1,1,'#c0e2ed');
        continue;
      }
      const visibility=Math.min(1,age*10);
      g.globalAlpha=visibility*(.30+flake.depth*.12);
      pixel(g,px,py,1,1,'#e3f5ff');
      if(flake.depth!==2) continue;
      g.globalAlpha=visibility*.28;
      if(Math.sin(time*1.6+flake.rock)>0) {
        pixel(g,px-1,py,3,1,'#b7d9ee');
        pixel(g,px,py-1,1,3,'#b7d9ee');
      } else {
        pixel(g,px-1,py-1,1,1,'#b7d9ee');
        pixel(g,px+1,py+1,1,1,'#b7d9ee');
      }
    }
    g.restore();
  };
}
