import {clamp} from './pixels.js';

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
  return {
    cx:follow(hero.x,width,minX,mapWidth,density),
    cy:follow(hero.y,height,minY,mapHeight,density)
  };
}
