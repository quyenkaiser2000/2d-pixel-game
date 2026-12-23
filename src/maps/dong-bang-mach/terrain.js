import {canvas} from '../../engine/pixels.js';
import {createDungeonTiles} from '../dungeon-tiles.js';
import {iceVeinMapId} from './layout.js';
import {paintShelf} from './ground-shelf.js';
import {details} from './ground-road.js';
import {drawFront,drawSpan} from './ground-bridge.js';

const span=320;

export function paintTile(left,top,surface=canvas){
  const image=surface(span,span),g=image.getContext('2d');
  const visible=(x,y,pad)=>x+pad>=left&&x-pad<=left+span&&y+pad>=top&&y-pad<=top+span;
  paintShelf(g,left,top,span);
  g.translate(-left,-top);g.lineJoin='round';
  details(g,visible);
  drawSpan(g,visible);
  return image;
}

// Tiles are baked directly in projected space, so the adjoining two edges
// always meet on the same screen pixel, including on the steepest flight.
export function createTerrain(){
  const tiles=createDungeonTiles(iceVeinMapId,span,paintTile,120);
  function draw(g,{left,top,right,bottom}){
    const {a,d,e,f}=g.getTransform();
    const X=x=>(Math.round(x*a+e)-e)/a,Y=y=>(Math.round(y*d+f)-f)/d;
    tiles(g,left,top,right-left,bottom-top,(ctx,image,x,y)=>{
      const u=X(x),v=Y(y);
      ctx.drawImage(image,u,v,X(x+span)-u,Y(y+span)-v);
    });
  }
  return {draw,drawFront,dispose:tiles.dispose};
}
