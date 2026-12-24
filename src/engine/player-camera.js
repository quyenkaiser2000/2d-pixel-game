import {clamp} from './pixels.js';
import {cameraKick} from '../effects/camera-kick.js';

// Follow the player's ground contact in world coordinates. Snap only the final
// translation to backing pixels, so zoom and terrain sampling share one origin.
function follow(position, span, low, high, density) {
  const end=high-span;
  const first=Math.ceil(low*density), last=Math.floor(end*density);
  if(last<first) return (low+end)/2;
  const pixel=Math.round((position-span/2)*density);
  return clamp(pixel,first,last)/density;
}

// Bounds are world coordinates. A few maps have scenery above their origin.
export function centeredView(hero,width,height,mapWidth,mapHeight,density=1,minY=0,minX=0) {
  // Chạm mép bản đồ thì khung nhìn vẫn bị chặn như thường, rung không lộ ra ngoài mép.
  const kick=cameraKick();
  return {
    cx:follow(hero.x+kick.x,width,minX,mapWidth,density),
    cy:follow(hero.y+kick.y,height,minY,mapHeight,density)
  };
}
