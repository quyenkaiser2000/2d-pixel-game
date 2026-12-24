import {iceCrystal} from './layout.js';

// World coordinates, shared by the server, renderer and map navigation.
// The raised altar sits north of the road. The sockets fan out towards it
// in the camera's ground plane, leaving room for the characters' nameplates.
export const chargeMs=10000;
export const padRadiusX=42,padRadiusY=25;
const socket=(x,y)=>({x:iceCrystal.x+x,y:iceCrystal.y+y});
const center=socket(0,128);
const slots=[
  [],
  [center],
  [socket(-121,99),socket(121,99)],
  [socket(-166,66),center,socket(166,66)]
];
export const crystalPads=count=>slots[count]??slots[0];
export function padAt(x,y,count){
  return crystalPads(count).findIndex(p=>
    ((x-p.x)/padRadiusX)**2+((y-p.y)/padRadiusY)**2<=1);
}
