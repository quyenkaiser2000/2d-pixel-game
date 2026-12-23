import {rooms} from './layout.js';

export const iceBatName='Hàn Dực Băng Bức';
export const iceBatIds=['ice-bat-1','ice-bat-2','ice-bat-3'];
const {x,y,rx,ry}=rooms.bats;
export const iceBatCampEntrance={x:x-210,y};
export const iceScaleSite={x:x+450,y:y+190};

export function inIceBatCamp(px,py) {
  return ((px-x)/rx)**2+((py-y)/ry)**2<=1;
}
