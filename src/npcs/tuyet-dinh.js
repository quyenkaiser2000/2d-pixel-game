import {directionFromVector} from '../characters/directions.js';

// South, southeast, east, northeast, north. Westward views share the same shell.
const views=[2,3,1,4,-2];
const cell=192;
export function beetleFrame(hunt,now,attack,reduced) {
  const dir=directionFromVector(hunt.dx,hunt.dy)||2;
  const flip=dir<0 && dir!==-2;
  const row=views.indexOf(flip ? (dir===-4?3:dir===-3?4:1) : dir);
  let col=0, thrust=0;
  if(hunt.phase==='chase' && !reduced) col=Math.floor(now/115)%2;
  if(hunt.phase==='windup') {
    col=2;
    if(!reduced) thrust=-3;
  }
  if(hunt.phase==='recovery' && hunt.attack && attack) {
    const age=(hunt.attack.duration??attack.recovery)-hunt.attack.remaining;
    if(age<200) {
      col=3;
      if(!reduced) thrust=8*(1-age/200);
    } else if(age<310 && !reduced) col=1;
  }
  return {row,col,flip,thrust};
}

export function drawBeetle(ctx,image,hunt,now,attack,reduced,size) {
  const {row,col,flip,thrust}=beetleFrame(hunt,now,attack,reduced);
  ctx.translate(Math.round(thrust*hunt.dx),Math.round(thrust*hunt.dy));
  if(flip) ctx.scale(-1,1);
  if(!hunt.hp) ctx.rotate(.18+hunt.downAge/600);
  const side=Math.round(size*cell/128);
  ctx.drawImage(image,col*cell,row*cell,cell,cell,-side/2,-side/2-21,side,side);
}
