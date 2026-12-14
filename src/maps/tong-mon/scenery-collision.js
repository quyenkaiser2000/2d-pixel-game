import {sealGateFootprint} from './island-layout.js';
import {greatGatePosts} from './plaza-layout.js';

const cellSize=96;

function pairedFootings(site,offset,halfWidth,depth) {
  return [-1,1].map(side=>({
    x:site.x+side*offset,y:site.y-depth/2+2,rx:halfWidth,ry:depth/2+2
  }));
}

export function gateFootings(site) {
  const {type,style,width}=site;
  if(type==='seal') {
    const {offset,halfWidth,back,front}=sealGateFootprint;
    return [-1,1].map(side=>({x:site.x+side*offset,y:site.y+(back+front)/2,rx:halfWidth,ry:(front-back)/2}));
  }
  if(type!=='gate') return [];
  if(style==='small') return pairedFootings(site,width*.325,width*.085,29);
  return greatGatePosts.flatMap(({offset,halfWidth,back,front})=>[-1,1].map(side=>({
    x:site.x+side*offset,y:site.y+(back+front)/2,rx:halfWidth,ry:(front-back)/2
  })));
}

export function createSceneryCollision(objects) {
  const cells=new Map();
  function add(footing,round=false) {
    const {x,y,rx,ry}=footing;
    const shape={x,y,rx,ry,round};
    for(let row=Math.floor((y-ry)/cellSize);row<=Math.floor((y+ry)/cellSize);row++){
      for(let col=Math.floor((x-rx)/cellSize);col<=Math.floor((x+rx)/cellSize);col++){
        const key=`${col},${row}`;
        const cell=cells.get(key);
        if(cell) cell.push(shape);
        else cells.set(key,[shape]);
      }
    }
  }

  for(const item of objects){
    for(const footing of gateFootings(item)) add(footing);
    if(item.type==='tree') {
      const {rx,ry,dy=0}=item.planter??item.footprint??{rx:5*item.size+1.5,ry:4*item.size+1.5};
      add({x:item.x,y:item.y+dy,rx,ry},true);
    } else if(item.type==='rock' || item.type==='seal-ward') {
      const {rx,ry,dy=0}=item.footprint??{rx:item.w*.29,ry:7*item.size+1,dy:-2*item.size};
      add({x:item.x,y:item.y+dy,rx,ry},true);
    }
  }

  return function solidAt(x,y) {
    const cell=cells.get(`${Math.floor(x/cellSize)},${Math.floor(y/cellSize)}`);
    return cell?.some(shape=>{
      const dx=Math.abs(x-shape.x)/shape.rx,dy=Math.abs(y-shape.y)/shape.ry;
      return shape.round?dx*dx+dy*dy<=1:dx<=1 && dy<=1;
    }) ?? false;
  };
}
