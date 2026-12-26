import {directionFromVector} from '../characters/directions.js';

// Front, front diagonal, side, rear diagonal and back.
const rows={2:0,3:1,1:2,4:3,'-2':4,'-4':1,'-1':2,'-3':3};
const crawl=[0,1,2,1];
const cell=192;

export function caterpillarFrame(hunt,now,attack,reduced) {
  const dir=directionFromVector(hunt.dx,hunt.dy)||2;
  const flip=dir<0 && dir!==-2;
  let col=1;
  if(hunt.phase==='chase' && !reduced) col=crawl[Math.floor(now/120)%crawl.length];
  if(hunt.phase==='windup') col=2;
  if(hunt.phase==='recovery' && hunt.attack && attack){
    const age=(hunt.attack.duration??attack.recovery)-hunt.attack.remaining;
    // The server has already moved the creature by the charge distance.
    if(age<180) col=3;
    else if(age<320 && !reduced) col=0;
  }
  return {row:rows[dir],col,flip};
}

export function drawCaterpillar(ctx,image,hunt,now,attack,reduced,size) {
  const {row,col,flip}=caterpillarFrame(hunt,now,attack,reduced);
  if(flip) ctx.scale(-1,1);
  if(!hunt.hp) ctx.rotate(.18+hunt.downAge/600);
  const side=2*Math.round(size*cell/256);
  ctx.drawImage(image,col*cell,row*cell,cell,cell,-side/2,-side/2-14,side,side);
}
