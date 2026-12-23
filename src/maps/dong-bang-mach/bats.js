import {mapWidth, rooms,projectY} from './layout.js';

const frames=7, tile=88;
const tau=Math.PI*2;

// The groups travel above the cave floor and leave the map between passes.
// Each lane is centered on a different part of the cave.
const roosts=[
  {y:rooms.mine.y-38, arc:-86, duration:21, gap:4, start:17, count:3, size:1},
  {y:rooms.camp.y+43, arc:48, duration:21, gap:6, start:10.5, count:2, size:.86},
  {y:rooms.lake.y-133, arc:-55, duration:26, gap:8, start:13, count:2, size:.78},
  {y:rooms.garden.y-158, arc:46, duration:24, gap:5, start:5.5, count:3, size:.85}
];
const centerX=mapWidth/2;
const span=centerX+72; // Covers the sprite radius and lateral drift past both map edges.

export function createCaveBats(sheet) {
  if (!sheet) return () => {};
  return function drawBats(g,{left,top,right,bottom},time) {
    for(const {y:ground,arc,duration,gap,start,count,size} of roosts) {
      const y=projectY(centerX,ground);
      if(y+Math.max(arc,0)+70<top || y+Math.min(arc,0)-70>bottom) continue;
      const cycle=duration+gap, elapsed=time+start;
      const pass=Math.floor(elapsed/cycle);
      const forward=pass%2===0?1:-1;
      const clock=elapsed%cycle;
      for(let i=0;i<count;i++) {
        const t=(clock-i*.49)/duration;
        if(t<0 || t>1) continue;
        const wingRate=2.5+i*.23;
        const wingAge=time*wingRate+i*.273;
        const flutter=wingAge%1;
        const drift=t*tau+i;
        const curve=t*tau*2+i;
        const x=centerX+forward*(2*t-1)*span+Math.sin(drift)*19;
        const yy=y+Math.sin(t*Math.PI)*arc+Math.sin(curve)*13+
          Math.sin(flutter*tau)*2.5+(i%2===0?1:-1)*i*13;
        if(x+32<left || x-32>right || yy+32<top || yy-32>bottom) continue;
        const scale=size*(1-i*.09)*(.89+.15*Math.sin(t*Math.PI));
        // Aim along the flight path, ignoring the up-and-down motion of each wingbeat.
        const dx=forward*2*span+Math.cos(drift)*19*tau;
        const dy=Math.cos(t*Math.PI)*arc*Math.PI+Math.cos(curve)*26*tau;
        const facing=Math.sign(dx);
        g.save();
        g.imageSmoothingEnabled=false;
        g.globalAlpha=.92;
        g.translate(Math.round(x),Math.round(yy));
        g.rotate(Math.atan2(dy*facing,Math.abs(dx)));
        g.scale(facing*scale,scale);
        g.drawImage(sheet,Math.floor(flutter*frames)*tile,0,tile,tile,-27,-27,54,54);
        g.restore();
      }
    }
  };
}
