import {directionFromVector} from '../characters/directions.js';

// Source rows run from facing the camera to swimming away.
const rows={2:0,3:1,1:2,4:3,'-2':4,'-4':1,'-1':2,'-3':3};
const stroke=[0,1,2,1];
const cell=192;
export function fishFrame(hunt,now,attack,reduced) {
  const dir=directionFromVector(hunt.dx,hunt.dy)||2;
  const flip=dir<0 && dir!==-2;
  const moving=hunt.phase==='chase';
  let col=reduced||!hunt.hp ? 1 : stroke[Math.floor(now/(moving?110:210))%4];
  let offset=0;
  if(hunt.attack && attack && hunt.phase==='windup'){
    const t=1-hunt.attack.remaining/attack.windup;
    col=t<.35?1:0;
    const burst=Math.max(0,1-hunt.attack.remaining/160);
    offset=-5*t+40*burst**2;
    if(burst>0) col=1;
  }
  if(hunt.attack && attack && hunt.phase==='recovery'){
    const age=(hunt.attack.duration??attack.recovery)-hunt.attack.remaining;
    if(age<200) col=3;
    else if(age<330) col=1;
    offset=35*Math.max(0,1-Math.max(0,age-65)/380)**2;
  }
  return {row:rows[dir],col,flip,offset:reduced?0:offset};
}

export function drawLakeFish(ctx,image,hunt,now,attack,reduced,size) {
  const {row,col,flip,offset}=fishFrame(hunt,now,attack,reduced);
  ctx.translate(Math.round(offset*hunt.dx),Math.round(offset*hunt.dy));
  if(flip) ctx.scale(-1,1);
  const side=Math.round(size*cell/128);
  ctx.drawImage(image,col*cell,row*cell,cell,cell,-side/2,-side/2-6,side,side);
}
