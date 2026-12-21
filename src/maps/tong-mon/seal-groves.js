import {canvas,ellipse,pixel,randomFrom} from '../../engine/pixels.js';
import {outline} from './inlay-art.js';
import {sealTreeSprite} from './seal-trees.js';
import {canGrowWildPlant} from './planting-layout.js';

// The wind bends the crowns away from the two approaches. Keep the bases on
// solid ground and the low ferns in the lee of a rock or root.
export const sealPlanting=[
  [2515,1264,'pine',0.77,-1],
  [2480,1386,'maple',0.91,-1],
  [2520,1437,'mist',0.53,1],
  [2556,1548,'pine',0.93,-1],
  [2607,1599,'maple',0.53,-1],
  [2944,1129,'mist',0.49,1],
  [3021,1170,'pine',0.63,1],
  [3148,1180,'maple',0.69,1],
  [3040,1614,'mist',0.72,1],
  [3115,1627,'pine',0.65,1],
  [2528,1310,'fern',0.88],
  [2465,1403,'fern',0.91],
  [2543,1518,'fern',0.91],
  [2571,1557,'fern',0.8],
  [2630,1203,'fern',0.82],
  [2694,1192,'fern',0.86],
  [2906,1110,'fern',0.81],
  [3010,1153,'fern',0.9],
  [3180,1191,'fern',0.96],
  [3030,1577,'fern',0.91],
  [3076,1615,'fern',0.68],
  [3156,1591,'fern',0.76]
].map(([x,y,kind,size,lean=1])=>({
  x,y,kind,size,lean,seed:x*97+y*41,type:kind==='fern'?'shrub':'tree',
  footprint:{rx:10*size,ry:6*size}
}));

const fernTones=['#192439','#233743','#324955','#4b706e','#6f9593','#95b2a7','#c4cbb9'];
const line=(g,p,c,w)=>outline(g,p,c,w,false);

function fern(g,rng) {
  ellipse(g,'#17172a81',0,0,13,4);
  for(let n=0;n<9;n++) {
    const side=n%2===0?-1:1;
    const width=side*(4+rng()*11),h=3+rng()*7;
    const points=[];
    for(let i=0;i<=7;i++) {
      const t=i/7;
      points.push([width*t,-h*Math.sin(t*2.34)]);
    }
    line(g,points,'#192639',2);
    line(g,points,'#608681',.8);
    for(let k=1;k<7;k++) {
      const [x,y]=points[k];
      pixel(g,x-2.2,y,4,1.6,fernTones[k>4?4:2]);
      pixel(g,x+side-1,y-1,2,1,fernTones[k>4?6:3]);
    }
  }
}

const fernCache=new WeakMap();
function fernSprite(site) {
  if(fernCache.has(site)) return fernCache.get(site);
  const width=38,height=22,anchor=5;
  const image=canvas(width*2,height*2),g=image.getContext('2d');
  g.setTransform(2,0,0,2,width,2*(height-anchor));
  fern(g,randomFrom(site.seed));
  const sprite={image,w:width*site.size,h:height*site.size,anchor:anchor*site.size};
  fernCache.set(site,sprite);
  return sprite;
}

export function sealGroves(land,sites=sealPlanting) {
  const objects=[];
  for(const site of sites) {
    if(sites===sealPlanting && !canGrowWildPlant(land,site.x,site.y,14)) continue;
    const sprite=site.type==='shrub'?fernSprite(site):sealTreeSprite(site);
    objects.push({...site,...sprite,age:site.size<.6?'young':'mature'});
  }
  return objects;
}
