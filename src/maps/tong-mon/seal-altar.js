import {clamp} from '../../engine/pixels.js';
import {sealPlaza} from './island-layout.js';
import {runeLocations} from './layout.js';
import {drawSealFlame} from './seal-flame.js';
import {drawAltarStone,drawRuneStone,fireY} from './seal-stone-art.js';

const {x:cx,y:cy}=sealPlaza;
export const sealAltar={type:'seal-altar',x:cx,y:cy,w:106,h:130,overhang:26};
const igniteTime=.85, rippleStart=.67, rippleDuration=1.16;

export function createSealMotion() {
  const active=runeLocations.map(()=>false), arrivals=runeLocations.map(()=>-Infinity);
  let lastTouch=0, initialized=false, sealAt=-Infinity,frameTime=0,frame;
  return {
    active,arrivals,
    get sealAt() { return sealAt; },
    // The floor, fire and gate share one sample, only when visible.
    lighting(reduced) {
      if(!frame || frame.reduced!==reduced) frame=sealArrayState(this,frameTime,reduced);
      return frame;
    },
    update(time,hits,touchCount=0) {
      frameTime=time;
      frame=undefined;
      for(let i=0;i<active.length;i++) {
        const next=Boolean(hits?.has(i));
        if(!next) arrivals[i]=-Infinity;
        else if(initialized && !active[i]) arrivals[i]=time;
        active[i]=next;
      }
      if(touchCount>lastTouch) sealAt=time;
      else if(touchCount<lastTouch) sealAt=-Infinity;
      lastTouch=touchCount;
      initialized=true;
    }
  };
}

// The floor and the flame use the same arrival, peak and release times.
export function sealArrayState(motion,time,reduced) {
  const flame=sealFlameState(motion,time,reduced);
  const leads=motion.active.map((active,i)=>active ?
    (reduced ? 1 : clamp((time-motion.arrivals[i])/igniteTime,0,1)) : 0);
  return {...flame,leads};
}

// The posts resonate just after the flame peaks, when the floor wave begins.
export function sealRuneState(motion,index,time,reduced,recoil=0) {
  const active=motion.active[index];
  const age=time-motion.sealAt;
  const echo=active && !reduced?Math.max(0,1-Math.abs(age-rippleStart)/.48):0;
  return {active,impact:reduced?0:clamp(recoil/.29,0,1),echo};
}

export function drawSealRune(ctx,item,hero,motion,time,reduced) {
  const depth=item.y-hero.y;
  const cover=depth>0 ? clamp((30-Math.abs(item.x-hero.x))/16,0,1)*clamp((item.h-depth)/25,0,1) : 0;
  const state=sealRuneState(motion,item.runeIndex,time,reduced,item.recoil);
  drawRuneStone(ctx,item,state,time,reduced,1-.8*cover);
}

// A restored rune is already lit. A newly struck one must reach the bowl first.
export function sealFlameState(motion,time,reduced) {
  const runes=motion.active.map((active,i)=>{
    if(!active) return 0;
    const age=time-motion.arrivals[i]-igniteTime;
    return reduced?1:clamp(age/.62,0,1);
  });
  const pulses=runes.map(t=>t===1?0:Math.sin(t*Math.PI));
  const charge=runes.reduce((sum,t)=>sum+Math.min(1,2*t),0)/runes.length;
  const age=time-motion.sealAt;
  const flare=reduced?0:clamp(age/.32,0,1)*(1-clamp((age-.37)/1.58,0,1));
  const ripple=(age-rippleStart)/rippleDuration;
  const release=!reduced && ripple>0 && ripple<1 ? ripple : 0;
  return {runes,charge,pulses,arrival:Math.max(...pulses),flare,release,reduced};
}

export function drawSealAltar(ctx,hero,flame,time,extinguished=false) {
  ctx.save();
  ctx.translate(cx,cy);
  const dx=hero.x-cx,dy=hero.y-cy;
  const cover=dy<0 ? clamp((54-Math.abs(dx))/21,0,1)*clamp((dy+59)/25,0,1) : 0;
  ctx.globalAlpha*=1-.65*cover;
  drawAltarStone(ctx,flame,time);
  if(dy<0) {
    const overlap=clamp((36-Math.abs(dx))/24,0,1)*clamp((dy+95+flame.flare*22)/30,0,1);
    ctx.globalAlpha*=1-.82*overlap;
  }
  if(!extinguished)drawSealFlame(ctx,fireY,time,flame);
  ctx.restore();
}
