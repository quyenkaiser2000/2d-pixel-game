import {canvas,randomFrom,ellipse,polygon} from '../../engine/pixels.js';
import {field} from '../tong-mon/terrain-field.js';
import {mapWidth,mapHeight,scale,west,north} from './layout.js';

// Coarse colour and relief use the same two-pixel spacing as Vạn Mộc.
// Fragments, broken lips and shadows are resolved in world pixels. Give
// each cached surface a gutter so adjacent tiles see the same particles.
const span=384,limit=48;
export function groundTiles(base,land){
  const cache=new Map();
  function paint(x,y){
    const width=Math.min(span,mapWidth-x),height=Math.min(span,mapHeight-y);
    const image=canvas(width,height),g=image.getContext('2d');
    g.imageSmoothingEnabled=false;
    g.drawImage(base,x/scale,y/scale,width/scale,height/scale,0,0,width,height);
    for(let v=y-12;v<=y+height+12;v+=12)for(let u=x-12;u<=x+width+12;u+=12){
      const a=west+u/scale,b=north+v/scale;
      const edge=land.marginAt(a,b);
      if(edge<5||land.rifts.at(a,b)>-3)continue;
      const cover=field(a/32,b/17,390);
      const rng=randomFrom((u+13)*4517+(v+71)*1337);
      if(rng()>cover*.94)continue;
      // Cluster fine flakes on the fault lines rather than scattering
      // uniform noise over water, the void or the combat markings.
      const px=u-x+Math.floor(rng()*11),py=v-y+Math.floor(rng()*11);
      const wide=rng()**3*5+1.4;
      ellipse(g,'#110c2469',px+1,py+1,wide+1,1.5);
      polygon(g,b>520?'#718b8994':'#97889e84',[[px-wide,py],[px-1,py-1.5],[px+wide,py-.8],[px+wide*.6,py+.6],[px-wide*.65,py+.6]]);
      g.fillStyle='#eecdb466';
      g.fillRect(px-2,py-1,2,1);
    }
    return image;
  }
  return {
    draw(g,b){
      const density=g.getTransform().a;
      // Minimap and full-world views use the existing relief samples.
      if(density<=1/scale){
        g.drawImage(base,0,0,mapWidth,mapHeight);
        return;
      }
      const snap=p=>Math.round(p*density)/density;
      const x0=Math.max(0,Math.floor(b.x/span)*span),y0=Math.max(0,Math.floor(b.y/span)*span);
      const right=Math.min(mapWidth,b.x+b.width),bottom=Math.min(mapHeight,b.y+b.height);
      for(let y=y0;y<bottom;y+=span)for(let x=x0;x<right;x+=span){
        const key=y*mapWidth+x;
        const image=cache.get(key)??paint(x,y);
        cache.delete(key);
        cache.set(key,image);
        const left=snap(x),top=snap(y);
        g.drawImage(image,left,top,snap(x+image.width)-left,snap(y+image.height)-top);
      }
      // A very wide display may need more than the normal cache budget.
      const visible=Math.ceil((right-x0)/span)*Math.ceil((bottom-y0)/span);
      while(cache.size>Math.max(limit,visible)){
        const first=cache.keys().next().value;
        cache.get(first).width=0;
        cache.delete(first);
      }
    },
    dispose(){
      for(const tile of cache.values())tile.width=0;
      cache.clear();
      base.width=0;
    }
  };
}
