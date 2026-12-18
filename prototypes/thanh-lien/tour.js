import {directions} from './locomotion.js';

// Two circuits of walkable paving. First with a pause at each heading,
// then a continuous run. Times are simulation ticks at 120 Hz.
export const tourStart={x:1656,y:1340};
export const tour=[];
let tick=102;
for(const pause of [68,0]){
  for(let i=0;i<8;i++){
    const [,,dx,dy]=directions[(8-i)%8];
    tour.push([tick/120,[dx,dy]]);
    tick+=pause?78:69;
    if(pause)tour.push([tick/120,[0,0]]);
    tick+=pause;
  }
}
tour.push([tick/120,[0,0]],[(tick+90)/120,'end']);
