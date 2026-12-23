// Serve the repository locally and run downloadOverview() from a blank page.
import {canvas} from '../src/engine/pixels.js';
import {graphics,profiles} from '../src/engine/graphics.js';
import {createMap} from '../src/maps/thien-loi/map.js';
import {mapWidth,mapHeight,cell,landscape,VOID,ROAD,DECK} from '../src/maps/thien-loi/layout.js';
import {surfaceHeightAt} from '../src/maps/thien-loi/elevation.js';

export function buildOverview(){
  const scale=3/cell,top=864,w=mapWidth*scale,h=mapHeight*scale;
  const scene=canvas(w,h+top*scale),g=scene.getContext('2d');
  const previous={...graphics};
  const world=createMap(g,{},{explore:true});
  try{
    Object.assign(graphics,profiles.high);
    g.setTransform(scale,0,0,scale,0,top*scale);
    g.imageSmoothingQuality='high';
    world.drawLandscape(g,{x:0,y:-top,width:mapWidth,height:mapHeight+top},0,null,null,true);
    // Sample projected terrain back onto the same XY grid used by click
    // destinations, live patrols and the seal overlay. Include bridge decks.
    const source=g.getImageData(0,0,w,scene.height).data;
    const {at,bank}=landscape();
    const out=canvas(w,h),ctx=out.getContext('2d'),pixels=ctx.createImageData(w,h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const u=(x+.5)/scale,v=(y+.5)/scale,lift=surfaceHeightAt(u,v);
      const kind=at(u,v),depth=kind===VOID?Math.min(1,Math.max(0,-bank(u,v)/90)):0;
      const gain=kind===ROAD||kind===DECK?1.45:1.17-.78*depth;
      const row=y+(top-lift)*scale,k=Math.floor(row),f=row-k;
      const a=(k*w+x)*4,b=(y*w+x)*4;
      for(let c=0;c<3;c++)pixels.data[b+c]=(source[a+c]*(1-f)+source[a+4*w+c]*f)*gain+depth*(6+c*6);
      pixels.data[b+3]=255;
    }
    ctx.putImageData(pixels,0,0);
    return out;
  }finally{
    world.dispose();
    Object.assign(graphics,previous);
  }
}
export function downloadOverview(){
  const link=document.createElement('a');
  link.href=buildOverview().toDataURL('image/webp',.93);
  link.download='overview.webp';
  link.click();
}
