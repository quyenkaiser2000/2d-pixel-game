import {createLand} from './layout.js';
import {createTerrainTileRenderer} from './terrain.js';

let renderTile;
let queue=[];
let running=false;

function renderNext() {
  const next=queue.shift();
  if(!next) {
    running=false;
    return;
  }
  const {x,y}=next;
  const bitmap=renderTile(x,y).transferToImageBitmap();
  self.postMessage({x,y,bitmap},[bitmap]);
  setTimeout(renderNext,20);
}

self.addEventListener('message',({data})=>{
  if('cliff' in data) {
    // Generating complex, offscreen terrain on the same GPU queue as the
    // game can stall visible frames. Rasterize on this worker, then transfer
    // completed bitmaps. The visible canvas keeps hardware acceleration.
    renderTile=createTerrainTileRenderer(createLand(data.raster),data.cliff,(w,h)=>{
      const surface=new OffscreenCanvas(w,h);
      surface.getContext('2d',{willReadFrequently:true});
      return surface;
    });
    self.postMessage({ready:true});
  } else if(data.tiles) {
    queue=data.tiles;
    if(!running) {
      running=true;
      renderNext();
    }
  }
});
