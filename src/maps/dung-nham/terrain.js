import {polygon,randomFrom} from '../../engine/pixels.js';
import {outline,wash} from '../tong-mon/inlay-art.js';
import {drawBasalt} from '../xich-diem/basalt.js';
import {caldera,craterRocks,lavaBasin,landPolygons,mapWidth,mapHeight} from './expedition-layout.js';
import {bridge} from './layout.js';
import {bridgeFace} from './bridge-light.js';

const deck=bridge.map(([x,y])=>[x+caldera.x,y+caldera.y]);
const front=deck.slice(26).reverse();
const lip=front.map(([x,y],i)=>[x+3,y+27+Math.sin(i*5)*5]);

function path(points){
  const result=new Path2D();
  for(const point of points)result.lineTo(...point);
  result.closePath();
  return result;
}

// Clip drifting crust and bubbles against the same shoreline as the player.
export function createLakeClip(){
  const lake=path(lavaBasin);
  const obstacles=[...landPolygons.map(p=>p.polygon),...craterRocks,
    craterRocks[0].map(([x,y])=>[x,y+28]),[...front,...lip.toReversed()]];
  const masks=obstacles.filter(shape=>shape.some(([x,y])=>x>=640&&x<=1610&&y<=945))
    .map(shape=>{
      const mask=path(shape);
      mask.rect(0,0,mapWidth,mapHeight);
      return mask;
    });
  return g=>{
    g.clip(lake);
    for(const mask of masks)g.clip(mask,'evenodd');
  };
}

export function paintCrater(g){
  const rng=randomFrom(881);
  for(const [x,y,w,h] of [[951,333,225,173],[1267,333,222,160],[1049,727,347,174],
    [1371,673,191,141]])wash(g,x,y,w,h,'#ff561c55');
  for(const [x,y,width,size,variant] of [[1097,424,106,96,3],[1173,421,97,128,5],
    [1137,449,156,144,2],[1192,434,72,70,4]]){
    g.save();
    g.translate(x,y);
    drawBasalt(g,{width,size,variant},0);
    g.restore();
  }
  bridgeFace(g,front,lip,rng);
  polygon(g,'#493942',deck);
  g.save();
  g.clip(path(deck));
  for(let n=0;n<1700;n++){
    const x=776+rng()*678,y=420+rng()*178;
    g.fillStyle=n%3?'#27182683':'#f3b0787a';
    g.fillRect(x,y,.8+4*rng(),.45+rng());
  }
  g.restore();
  outline(g,deck.slice(1,24),'#ffb773',1.4,false);
  outline(g,front,'#e69a65',1.1,false);
}
