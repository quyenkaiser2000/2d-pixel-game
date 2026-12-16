// From the game page, run (await import('/scripts/herb-terrain.mjs')).downloadHerbTerrain()
// after changing the underlying terrain, paths or cliffs of Dược Đảo.
// Water, garden beds, plants, light and all interactables remain live layers.
import {canvas} from '../src/engine/pixels.js';
import {createLand} from '../src/maps/tong-mon/layout.js';
import {createTerrainTileRenderer,herbTerrain,tileSize} from '../src/maps/tong-mon/terrain.js';

export function buildHerbTerrain() {
  const render=createTerrainTileRenderer(createLand());
  const {column,row,cols,rows}=herbTerrain;
  const image=canvas(tileSize*cols,tileSize*rows);
  const ctx=image.getContext('2d');
  for(let y=0;y<rows;y++) for(let x=0;x<cols;x++)
    ctx.drawImage(render(column+x,row+y),x*tileSize,y*tileSize);
  return image;
}

export function downloadHerbTerrain() {
  const link=document.createElement('a');
  link.href=buildHerbTerrain().toDataURL('image/png');
  link.download='duoc-dao-terrain.png';
  link.click();
}
