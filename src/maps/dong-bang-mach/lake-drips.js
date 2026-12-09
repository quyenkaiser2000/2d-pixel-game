import {canvas, detailLine, pixel, polygon, randomFrom} from '../../engine/pixels.js';
import {cell, isBossRoom, rooms} from './layout.js';

const sites=[
  {offset:-634, width:30, height:29, period:2.2, phase:.53},
  {offset:-463, width:35, height:26, period:2.7, phase:.21},
  {offset:-208, width:27, height:21, period:2.5, phase:.72},
  {offset:197, width:30, height:25, period:3.1, phase:.46},
  {offset:447, width:33, height:33, period:2.3, phase:.11},
  {offset:625, width:29, height:24, period:2.8, phase:.85}
];

function paintPuddle(width,seed) {
  const art=canvas(80,26), g=art.getContext('2d');
  const random=randomFrom(seed);
  const edge=[];
  for(let i=0;i<17;i++) {
    const angle=i*Math.PI*2/17, roughness=.80+random()*.26;
    edge.push([
      Math.round(40+Math.cos(angle)*width*roughness),
      Math.round(12+Math.sin(angle)*9*roughness)
    ]);
  }
  polygon(g,'#234e68a8',edge);
  polygon(g,'#17425fba',edge.map(([x,y])=>[40+(x-40)*.94,11+(y-12)*.79]));
  polygon(g,'#39809b88',[[12,14],[21,10],[39,13],[53,10],[65,13],[45,17],[29,16]]);
  for(let i=1;i<edge.length;i++) {
    const [x,y]=edge[i];
    if (i<7 || i>10 && i%2===0) {
      const [nx,ny]=edge[i-1];
      detailLine(g,nx,ny,x,y,i%3===0?'#97c3d277':'#78afc166');
    }
  }
  pixel(g,31,15,7,1,'#9cdbdf7c');
  pixel(g,43,15,4,1,'#9cdbdf67');
  pixel(g,51,11,8,1,'#6eb5cd90');
  return art;
}

function paintIcicles(height) {
  const art=canvas(48,46), g=art.getContext('2d');
  const draw=(x,y,w,h)=>{
    const tip=[x+1,y+h];
    polygon(g,'#42738ea8',[[x-w,y+1],[x-w*.4,y-2],[x+w,y+1],[x+w*.5,y+h*.46],tip]);
    polygon(g,'#76acc0c7',[[x-w,y+1],[x-w*.4,y-2],[x+1,y+3],tip]);
    polygon(g,'#bcdeebc4',[[x-w*.50,y+2],[x,y+3],[x+.3,y+h*.63]]);
    pixel(g,x-w*.53,y,2,1,'#a2cde3b2');
  };
  draw(17,6,4,height*.61);
  draw(32,2,4,height*.71);
  draw(24,5,5,height);
  return art;
}

function drawImpact(g,x,y,age) {
  const ring=age/.66;
  if (ring>=1) return;
  g.globalAlpha=(1-ring)**1.5*.72;
  g.beginPath();
  g.ellipse(x,y,2+ring*15,1+ring*4,-.04,.15,Math.PI*1.86);
  g.strokeStyle='#b8e7f0';
  g.lineWidth=1.2;
  g.stroke();
  if (age>.19) return;
  const rise=4*Math.sin(age/.19*Math.PI);
  pixel(g,x-age*25,y-rise,2,1,'#d1f7fa');
  pixel(g,x+age*21,y-rise*.72,1,1,'#a1dfe9');
}

export function createLakeDrips() {
  const lake=rooms.lake;
  const drips=sites.map(({offset,width,height,period,phase})=>{
    const x=lake.x+offset;
    let wall=lake.y-lake.ry;
    while (wall<lake.y && !isBossRoom(x,wall)) wall+=cell/2;
    return {x,y:wall+34,sourceY:wall-36,height,period,phase,
      puddle:paintPuddle(width,x), icicles:paintIcicles(height)};
  });
  return function drawLakeDrips(g,time,{left,top,right,bottom}) {
    g.save();
    for(const {x,y,sourceY,height,period,phase,puddle,icicles} of drips) {
      if(x+40<left || x-40>right || y+13<top || sourceY>bottom) continue;
      g.globalAlpha=1;
      g.drawImage(puddle,x-40,y-12);
      g.drawImage(icicles,x-24,sourceY);
      const tip=sourceY+5+height;
      const dropTime=.43;
      const age=(time+period*phase)%period;
      if (age<dropTime) {
        const t=age/dropTime;
        const drop=tip+(y-tip)*t*t;
        g.globalAlpha=.6+t*.32;
        pixel(g,x,drop,2,2+t*4,'#b3e6f0');
        pixel(g,x+1,drop+2,1,1,'#eefcff');
      } else {
        drawImpact(g,x,y,age-dropTime);
      }
    }
    g.restore();
  };
}
