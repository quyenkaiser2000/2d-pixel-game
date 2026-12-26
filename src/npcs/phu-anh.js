import {directionFromVector} from '../characters/directions.js';

// Clockwise from south. Each row is drawn separately, including the back views.
const rows=[2,-4,-1,-3,-2,4,1,3];
const glide=[0,1,0,2];
const cell=224;

export function phuAnhFrame(hunt,now,move,reduced) {
  const row=rows.indexOf(directionFromVector(hunt.dx,hunt.dy)||2);
  let col=0;
  if(hunt.phase==='chase' && !reduced) col=glide[Math.floor(now/130)%4];
  if(hunt.phase==='windup') col=3;
  if(hunt.phase==='recovery' && hunt.attack && move) {
    const age=(hunt.attack.duration??move.recovery)-hunt.attack.remaining;
    if(age<160) col=4;
    else if(age<280 && !reduced) col=1;
  }
  return [row,col];
}

export function drawPhuAnh(ctx,image,hunt,now,move,reduced,size) {
  const [row,col]=phuAnhFrame(hunt,now,move,reduced);
  // Transparent padding surrounds the 118px body. All poses share one pivot.
  const side=2*Math.round(size*cell/236);
  const lift=!reduced && hunt.phase==='chase'?Math.round(1.5*Math.sin(now*Math.PI/260)):0;
  ctx.drawImage(image,col*cell,row*cell,cell,cell,-side/2,lift-Math.round(side*176/cell),side,side);
}
