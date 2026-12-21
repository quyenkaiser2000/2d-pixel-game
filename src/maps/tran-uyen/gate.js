import {canvas,ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {beveled,outline,wash} from '../tong-mon/inlay-art.js';
import {wall,stair,pier,gem} from '../tong-mon/tran-uyen-art.js';

export const gateFlight={x:0,top:70,bottom:111,width:108,run:7,painted:true};
const ink='#160f24';

export function gateFooting(g){
  const rng=randomFrom(817);
  for(const s of [-1,1]){
    g.save();g.scale(s,1);
    wall(g,[55,94],[147,94],24,rng);
    wall(g,[147,94],[183,58],24,rng);
    pier(g,148,95,30,9,true);
    pier(g,182,59,27,8);
    pier(g,58,94,24,8);
    // The gate's feet sit on separate courses above a shared landing.
    wash(g,69,4,66,24,'#090719ef');
    polygon(g,'#100b21a8',[[38,-18],[85,-18],[108,14],[49,14]]);
    for(const [rise,span] of [[12,31],[7,29],[2,26]]){
      const rim=beveled(62,rise-11,span,14,7);
      polygon(g,ink,rim.map(([x,y])=>[x,y+5]));
      polygon(g,'#4e485f',rim.map(([x,y])=>[x,y+3]));
      polygon(g,'#77708a',rim);outline(g,rim,ink,1.4);
      outline(g,rim.slice(3,7),'#cab1a5',1,false);
    }
    ellipse(g,'#110c22e8',62,-5,24,9);
    gem(g,62,12,5,3);
    g.restore();
  }
  stair(g,gateFlight);
}

// Sample at equal distances so the steep ends don't pull the links apart.
function cable(end){
  const samples=[];
  let distance=0;
  for(let x=73;x<=end;x++){
    const t=(x-73)/(end-73),slope=(202-308*t)/(end-73);
    samples.push({x,y:-42+48*t+154*t*(1-t),angle:Math.atan(slope),distance});
    distance+=Math.hypot(1,slope);
  }
  const length=samples.at(-1).distance,count=Math.round(length/8.7);
  return Array.from({length:count+1},(_,i)=>samples.find(p=>p.distance>=length*(i/count)));
}

function link(g,p,index,rng){
  g.save();g.translate(p.x,p.y);g.rotate(p.angle);
  const h=index%2?1.05:3.2+rng()*.55;
  const warm=p.x<139,blue=p.x<98;
  const glint=blue?'#79c6df':warm?'#cb9878':'#9e99b7';
  g.beginPath();g.roundRect(-6.3,-h,12.6,2*h,h);
  g.lineWidth=4.1;g.strokeStyle='#100e20';g.stroke();
  g.lineWidth=2.5;g.strokeStyle=index%2?'#494158':'#57536e';g.stroke();
  outline(g,[[-5,-h+1],[-3,-h-.5],[2,-h-.5],[4,-h]],glint,1,false);
  if(index%2===0){
    outline(g,[[4,h-1],[2,h],[-2,h]],warm?'#b77350':'#73607b',.9,false);
    // Thread the previous narrow link through the near face.
    outline(g,[[-7,0],[-3,0]],'#262138',2.8,false);
    outline(g,[[-7,-1],[-3,-1]],glint,.85,false);
  }
  g.restore();
}

function forge(end){
  const image=canvas(end+12,145),g=image.getContext('2d');
  g.translate(0,54);g.lineCap='round';g.lineJoin='round';
  const points=cable(end),rng=randomFrom(1240+end);
  // Shadows move away from the hanging iron towards the lower ground.
  const shade=points.map(({x},i)=>{
    const t=i/(points.length-1);
    const drop=18*Math.min(1,Math.max(0,(x-165)/20));
    return [x+2,5+49*t+47*t*(1-t)+drop];
  });
  outline(g,shade,'#0d071c29',7,false);
  outline(g,shade,'#0a071852',3,false);
  for(const [i,p] of points.entries())link(g,p,i,rng);
  return image;
}

export function makeChains(portals){
  const cache=new Map();
  return portals.map(p=>{
    // The column and the foreground basalt both cover the buried end links.
    const end=p.anchor-16;
    if(!cache.has(end))cache.set(end,forge(end));
    return {type:'chains',x:p.x,y:p.y-1,image:cache.get(end),w:2*(end+12),h:145};
  });
}
export function drawChains(g,p,viewer){
  g.save();g.translate(p.x,p.y+1);
  const dx=Math.abs(viewer.x-p.x);
  if(dx>65&&dx<p.w/2&&viewer.y<p.y&&viewer.y>p.y-50)g.globalAlpha=.48;
  for(const s of [-1,1]){
    g.save();g.scale(s,1);g.drawImage(p.image,0,-54);g.restore();
  }
  g.restore();
}
