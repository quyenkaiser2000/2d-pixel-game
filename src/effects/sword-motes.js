import {detailLine,pixel} from '../engine/pixels.js';
import {directions} from '../characters/directions.js';
import {spareEffect} from './pool.js';

export function createSwordMotes(ctx,fxRandom,reducedEffects,surfaceHeightAt) {
  const motes=Array.from({length:96},()=>({age:1,life:0}));
  const contacts=Array.from({length:12},()=>({age:1,life:0}));

  function burst(x, y, height, direction, count, ice, heavy=false) {
    const axis=directions[direction];
    if (!axis || count<=0) return;
    y-=surfaceHeightAt?.(x,y) ?? 0;
    // An elevated hit is distinct from foot dust and the cold motes
    // emitted on every swing. Rapid damage pulses keep their tiny sparks.
    if (height>0 && (heavy || (!ice && count>4))) {
      const hit=spareEffect(contacts);
      hit.x=x; hit.y=y-height; hit.axis=axis; hit.heavy=heavy;
      hit.age=0; hit.life=heavy ? .12:.08;
    }
    if (reducedEffects?.matches) count=Math.min(count,2);
    let emitted = 0;
    for (const mote of motes) {
      if (emitted >= count) break;
      if (mote.age < mote.life) continue;
      mote.x = x; mote.y = y; mote.z = height;
      const speed=13+fxRandom()*73, sideways=(fxRandom()-.5)*63;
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
    const alpha=ctx.globalAlpha;
    for (const hit of contacts) {
      if (hit.age>=hit.life) continue;
      const fade=1-hit.age/hit.life;
      const {x,y,axis,heavy}=hit;
      ctx.globalAlpha=alpha*fade;
      if (!reducedEffects?.matches) {
        const reach=(heavy ? 17:11)*(.5+.5*fade);
        const dx=axis.x*reach, dy=axis.y*reach;
        detailLine(ctx,x-dx*.6,y-dy*.6,x+dx,y+dy,'#ffa94d',2);
        detailLine(ctx,x+dy*.63,y-dx*.63,x-dy*.63,y+dx*.63,'#ffe09b');
        detailLine(ctx,x-dx*.35,y-dy*.35,x+dx*.84,y+dy*.84,'#fffbe3');
      }
      pixel(ctx,x-2,y-1,5,3,'#fff7ce');
      pixel(ctx,x-1,y-2,3,5,'#ffffff');
    }
    for (const mote of motes) {
      if (mote.age >= mote.life) continue;
      const t=mote.age;
      const x=mote.x+mote.vx*t;
      const y=mote.y+mote.vy*t-Math.max(0,mote.z+mote.vz*t-157*t*t);
      ctx.globalAlpha=alpha*(1-t/mote.life);
      if (mote.z>0 && !reducedEffects?.matches) {
        // Point along the actual displacement, including the arc's fall.
        const tail=Math.min(t,.055)*(1-t/mote.life);
        detailLine(ctx,x,y,x-mote.vx*tail,y-(mote.vy-mote.vz+314*t)*tail,mote.color);
        pixel(ctx,x,y,2,1,'#fff8dd');
      } else pixel(ctx,x,y,2,2,mote.color);
    }
    ctx.globalAlpha=alpha;
  }
  function updateMotes(dt) {
    for (const mote of motes) mote.age+=dt;
    for (const hit of contacts) hit.age+=dt;
  }

  return {burst,drawCombatMotes,updateMotes};
}
