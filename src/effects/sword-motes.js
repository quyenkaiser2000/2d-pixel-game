import {detailLine,pixel} from '../engine/pixels.js';
import {directions} from '../characters/directions.js';

export function createSwordMotes(ctx,fxRandom) {
  const motes=Array.from({length:96},()=>({age:1,life:0}));

  function burst(x, y, height, direction, count, ice) {
    let emitted = 0;
    for (const mote of motes) {
      if (emitted >= count) break;
      if (mote.age < mote.life) continue;
      mote.x = x; mote.y = y; mote.z = height;
      const axis=directions[direction], speed=13+fxRandom()*73, sideways=(fxRandom()-.5)*63;
      mote.vx=axis.x*speed+axis.lx*sideways;
      mote.vy=axis.y*speed+axis.ly*sideways;
      mote.vz = 10+fxRandom()*53;
      mote.life = .22+fxRandom()*.20;
      mote.age = 0;
      mote.color = ice ? '#d8f7fb' : fxRandom()<.5 ? '#fff0bb' : '#ffc56f';
      emitted++;
    }
  }

  function drawCombatMotes() {
    for (const mote of motes) {
      if (mote.age >= mote.life) continue;
      const t=mote.age;
      const x=mote.x+mote.vx*t;
      const y=mote.y+mote.vy*t-Math.max(0,mote.z+mote.vz*t-157*t*t);
      ctx.globalAlpha=1-t/mote.life;
      if (mote.z>0) {
        const streak=1+(1-t/mote.life)*5;
        detailLine(ctx,x,y,x-Math.sign(mote.vx)*streak,y+streak*.36,mote.color);
        pixel(ctx,x,y,2,1,'#fff8dd');
      } else pixel(ctx,x,y,2,2,mote.color);
    }
    ctx.globalAlpha=1;
  }
  function updateMotes(dt) {
    for (const mote of motes) mote.age+=dt;
  }

  return {burst,drawCombatMotes,updateMotes};
}
