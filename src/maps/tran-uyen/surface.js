import {canvas,randomFrom,ellipse,polygon} from '../../engine/pixels.js';
import {field} from '../tong-mon/terrain-field.js';
import {mapWidth,mapHeight,scale,west,north} from './layout.js';

// Coarse colour and relief use the same two-pixel spacing as Vạn Mộc.
// Fragments, broken lips and shadows are resolved in world pixels. Give
// each cached surface a gutter so adjacent tiles see the same particles.
const span=384,limit=48;
export function groundTiles(base,land){
  const cache=new Map();
  // Resolve narrow shale ledges in world pixels. Sample the preceding
  // row even on tile boundaries so the bevel never restarts at a seam.
  const rock=canvas(span,span),brush=rock.getContext('2d');
  const relief=brush.createImageData(span,span);
  function strata(g,x,y,width,height){
    const data=relief.data;
    data.fill(0);
    for(let j=0;j<height;j+=8)for(let i=0;i<width;i+=8){
      const a=west+(x+i+4)/scale,b=north+(y+j+4)/scale;
      if(land.marginAt(a,b)<6||land.rifts.at(a,b)>-4)continue;
      for(let u=x+i;u<x+i+8;u++){
        let last;
        for(let v=y+j-1;v<y+j+8;v++){
          const z=field((u+v*.37)/24,v/8,612);
          const level=Math.floor(z*6);
          if(last!==undefined){
            const k=((v-y)*span+u-x)*4,lit=level>last;
            data[k]=lit?198:11;
            data[k+1]=lit?188:9;
            data[k+2]=lit?211:27;
            data[k+3]=level===last?0:lit?22:49;
          }
          last=level;
        }
      }
    }
    brush.putImageData(relief,0,0);
    g.drawImage(rock,0,0);
  }
  function paint(x,y){
    const width=Math.min(span,mapWidth-x),height=Math.min(span,mapHeight-y);
    const image=canvas(width,height),g=image.getContext('2d');
    g.imageSmoothingEnabled=false;
    g.drawImage(base,x/scale,y/scale,width/scale,height/scale,0,0,width,height);
    strata(g,x,y,width,height);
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
      rock.width=0;
      base.width=0;
    }
  };
}

// Paint the original geometry at four samples per construction unit. Only
// nearby tiles are resident. The overview paints once at its own resolution.
export function masonryTiles(){
  const layers=[],cache=new Map(),size=256,density=4;
  function layer(x,y,w,h,paint){
    layers.push({x,y,right:x+w,bottom:y+h,paint});
  }
  function drawLayers(g,x,y,w,h){
    for(const p of layers){
      if(p.right<=x||p.bottom<=y||p.x>=x+w||p.y>=y+h)continue;
      g.save();
      g.beginPath();g.rect(p.x,p.y,p.right-p.x,p.bottom-p.y);g.clip();
      p.paint(g);
      g.restore();
    }
  }
  function draw(g,b){
    if(g.getTransform().a<=1){
      drawLayers(g,b.x,b.y,b.width,b.height);
      return;
    }
    const x0=Math.floor(b.x/size)*size,y0=Math.floor(b.y/size)*size;
    const right=b.x+b.width,bottom=b.y+b.height;
    for(let y=y0;y<bottom;y+=size)for(let x=x0;x<right;x+=size){
      const key=y*mapWidth+x;
      let image=cache.get(key);
      if(!image){
        if(!layers.some(p=>p.right>x&&p.bottom>y&&p.x<x+size&&p.y<y+size))continue;
        image=canvas(size*density,size*density);
        const ctx=image.getContext('2d');
        ctx.setTransform(density,0,0,density,-x*density,-y*density);
        ctx.imageSmoothingEnabled=false;
        drawLayers(ctx,x,y,size,size);
      }
      cache.delete(key);
      cache.set(key,image);
      g.drawImage(image,x,y,size,size);
    }
    const visible=Math.ceil((right-x0)/size)*Math.ceil((bottom-y0)/size);
    while(cache.size>Math.max(12,visible)){
      const first=cache.keys().next().value;
      cache.get(first).width=0;
      cache.delete(first);
    }
  }
  return {layer,draw,dispose(){
    for(const image of cache.values())image.width=0;
    cache.clear();
    layers.length=0;
  }};
}
