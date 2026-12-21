import {canvas,ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {arc,beveled,diamond,outline,TAU,wash} from '../tong-mon/inlay-art.js';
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

// Cache two interlocking orientations on an arc-length sampled sag curve.
function iron(g,rx,ry){
  for(const [w,c,y] of [[5.6,'#100d1b',1],[4.5,'#342534',0],[3,'#755057',0],[1.6,'#bf885e',-.65]]){
    arc(g,0,y,rx,ry,0,TAU,c,w);
  }
  arc(g,0,-.8,rx,ry,3.55,5.32,'#ffdfa2',1);
  arc(g,0,.6,rx,ry,.2,2.35,'#512f37',1);
}

function anchor(g,x,y){
  g.save();g.translate(x,y);
  const rim=beveled(0,0,11,12,6);
  polygon(g,ink,rim);outline(g,rim,'#a67653',1.3);
  for(const s of [-1,1])diamond(g,0,s*9,2,2,'#ffd49b');
  iron(g,7,6);
  g.restore();
}

function forge(end){
  const image=canvas((end+20)*2,240),g=image.getContext('2d');
  g.scale(2,2);g.translate(0,60);
  const links=[],start=76;
  let length=0;
  for(let x=start;x<=end;x++){
    const t=(x-start)/(end-start),y=-43+59*t+166*t*(1-t);
    const angle=Math.atan((225-332*t)/(end-start));
    links.push({x,y,angle,length});
    length+=1/Math.cos(angle);
  }
  const count=Math.round(length/12);
  for(let i=0;i<=count;i++){
    const {x,y,angle}=links.find(p=>p.length>=i*length/count)??links.at(-1);
    g.save();g.translate(x,y);g.rotate(angle);
    iron(g,8,i%2?1.5:5);
    if(i%2)outline(g,[[-7,-1],[5,-1]],'#ffe2a0',1,false);
    g.restore();
  }
  anchor(g,start,-43);anchor(g,end,16);
  for(const [x,y,a] of [[start+6,-37,.78],[end-7,19,-.4]]){
    g.save();g.translate(x,y);g.rotate(a);iron(g,8,1.6);g.restore();
  }
  return image;
}

export function makeChains(portals){
  const cache=new Map();
  return portals.map(p=>{
    const end=p.anchor-10;
    if(!cache.has(end))cache.set(end,forge(end));
    return {type:'chains',x:p.x,y:p.y+77,image:cache.get(end),w:end+20,h:120};
  });
}
export function drawChains(g,p,viewer){
  g.save();g.translate(p.x,p.y-77);
  const dx=Math.abs(viewer.x-p.x);
  if(dx>65&&dx<p.w&&viewer.y<p.y&&viewer.y>p.y-125)g.globalAlpha=.48;
  for(const s of [-1,1]){
    g.save();g.scale(s,1);g.drawImage(p.image,0,-60,p.w,120);g.restore();
  }
  g.restore();
}
