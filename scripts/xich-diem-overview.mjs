// On a local static server, run the following in a blank page at the project root:
// (await import('/scripts/xich-diem-overview.mjs')).downloadOverview()
// Save as assets/maps/xich-diem/overview.webp. The lock and live pins are overlaid.
import {canvas} from '../src/engine/pixels.js';
import {graphics,profiles} from '../src/engine/graphics.js';
import {landscape,mapWidth,mapHeight,cell,cols,rows,courts,ROAD,ASH,LAVA,DECK} from '../src/maps/xich-diem/layout.js';
import {paintPlanTile,span} from '../src/maps/xich-diem/terrain.js';
import {paintCourt,courtPad,drawBridges,frontRails} from '../src/maps/xich-diem/masonry.js';
import {drawMagma} from '../src/maps/xich-diem/magma.js';
import {scenery} from '../src/maps/xich-diem/scenery.js';

function accent(g,grid){
  const mask=canvas(cols,rows),ctx=mask.getContext('2d'),data=ctx.createImageData(cols,rows);
  const route=[255,215,145,96],soil=[142,104,111,19],magma=[251,54,20,23],deep=[14,11,29,90];
  for(let i=0;i<grid.length;i++){
    const k=grid[i];
    data.data.set(k===ROAD||k===DECK?route:k===LAVA?magma:k===ASH?soil:deep,i*4);
  }
  ctx.putImageData(data,0,0);
  g.drawImage(mask,-cell/2,-cell/2,mapWidth,mapHeight);
}

// Always paint in unprojected plan space. Elevating this image a second time
// would separate the destination marker from the route to the throne.
export async function buildOverview(){
  const {grid,props,at}=landscape(),paint=scenery();
  const scale=3/cell,bounds={x:0,y:0,width:mapWidth,height:mapHeight},flat=()=>0;
  const image=canvas(mapWidth*scale,mapHeight*scale),g=image.getContext('2d');
  const previous={...graphics};
  try{
    Object.assign(graphics,profiles.high);
    g.scale(scale,scale);
    g.imageSmoothingQuality='high';
    for(let y=0;y<mapHeight;y+=span)for(let x=0;x<mapWidth;x+=span){
      const tile=paintPlanTile(x,y);
      g.drawImage(tile,x,y,span,span);
      tile.width=0;
    }
    drawMagma(g,bounds,0,true,at,flat);
    accent(g,grid);
    for(const [x,y,w,h] of courts)
      g.drawImage(paintCourt(x,y,w,h),x-w-courtPad,y-h-courtPad,2*(w+courtPad),2*(h+courtPad));
    drawBridges(g,bounds,0,true,flat);
    for(const p of props){
      if(p.kind==='sign')continue;
      paint(g,p,0,true,Infinity);
    }
    frontRails(g,null,bounds,0,true,flat);
    return image;
  }finally{
    Object.assign(graphics,previous);
  }
}

export async function downloadOverview(){
  const image=await buildOverview(),link=document.createElement('a');
  link.href=image.toDataURL('image/webp',.8);
  link.download='overview.webp';
  link.click();
}
