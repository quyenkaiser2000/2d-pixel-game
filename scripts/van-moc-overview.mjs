// Bake after changing the forest layout or artwork. Use a local static server
// serving the repo root including scripts/ with JavaScript MIME for .mjs.
// (await import('/scripts/van-moc-overview.mjs')).downloadOverview()
// Save as assets/maps/van-moc/overview.webp. Markers and seals stay live.
import {maps} from '../src/maps/index.js';
import {canvas} from '../src/engine/pixels.js';
import {loadAtlases} from '../src/engine/assets.js';
import {graphics,profiles} from '../src/engine/graphics.js';
import {mapWidth,mapHeight,landscape,cols,rows,cell,PATH,GRASS,WATER} from '../src/maps/van-moc/layout.js';
import {paintPlanTile,span} from '../src/maps/van-moc/terrain.js';
import {drawCourts,drawFixture} from '../src/maps/van-moc/courts.js';
import {createGorge} from '../src/maps/van-moc/gorge.js';
import {drawBridges,frontRails} from '../src/maps/van-moc/bridges.js';
import {drawWater} from '../src/maps/van-moc/water-art.js';
import {prepareScenery,contact} from '../src/maps/van-moc/trees.js';
import {drawBamboo} from '../src/maps/van-moc/bamboo.js';
import {sanctuaries} from '../src/maps/van-moc/guardian.js';

// Make the passable ground and bank legible at the 640 px overview scale.
// Use the navigation cells so a trail cannot jump across a bend or a pool.
function relief(ctx,grid){
  const mask=canvas(cols,rows),g=mask.getContext('2d');
  const data=g.createImageData(cols,rows);
  const path=[255,216,135,99],meadow=[155,208,114,25],pool=[31,192,188,54],deep=[4,24,40,47];
  for(let i=0;i<grid.length;i++){
    const k=grid[i];
    data.data.set(k===PATH?path:k===WATER?pool:k===GRASS?meadow:deep,i*4);
  }
  g.putImageData(data,0,0);
  ctx.drawImage(mask,-cell/2,-cell/2,mapWidth,mapHeight);
}

export async function buildOverview(){
  const {vanMocOverview,...files}=maps.get('van-moc').assets;
  const art=await loadAtlases(files),{at,grid,props}=landscape();
  const scenery=prepareScenery(props,art);
  const {drawGorge,drawFalls}=createGorge();
  const bounds={x:0,y:0,width:mapWidth,height:mapHeight};
  const outside={x:-1000,y:-1000};
  // Three texels per navigation cell match the HUD sample (192 px / 520 units).
  const scale=3/cell;
  const image=canvas(mapWidth*scale,mapHeight*scale),g=image.getContext('2d');
  g.scale(scale,scale);
  g.imageSmoothingQuality='high';
  for(let y=0;y<mapHeight;y+=span){
    for(let x=0;x<mapWidth;x+=span){
      const tile=paintPlanTile(x,y);
      g.drawImage(tile,x,y,span,span);
      tile.width=0;
    }
    await new Promise(done=>setTimeout(done,0));
  }
  const previous={...graphics};
  try{
    Object.assign(graphics,profiles.high);
    relief(g,grid);
    drawWater(g,bounds,0,true,at);
    drawGorge(g,bounds,0);
    drawBridges(g,bounds,0,true);
    drawCourts(g,bounds,0,true);
    for(const p of scenery)contact(g,p);
    sanctuaries(g,bounds,0,true,Infinity);
    for(const p of scenery){
      const {kind,x,y,image,w,h,anchor}=p;
      if(kind==='sign')continue;
      if(kind==='grove')p.drawGrove(g,outside,[],0,true);
      else if(kind==='bamboo')drawBamboo(g,p,outside,0,false);
      else if(image)g.drawImage(image,x-w/2,y-h+anchor,w,h);
      else drawFixture(g,p,0,true,Infinity);
    }
    frontRails(g,outside,bounds,0,true);
    drawFalls(g,0,true,bounds);
    return image;
  }finally{
    Object.assign(graphics,previous);
  }
}

export async function downloadOverview(){
  const image=await buildOverview();
  const link=document.createElement('a');
  link.href=image.toDataURL('image/webp',.8);
  link.download='overview.webp';
  link.click();
}
