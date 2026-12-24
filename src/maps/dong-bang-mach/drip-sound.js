import {audioBus} from '../../engine/audio.js';
import {clamp} from '../../engine/pixels.js';
import {impactAge} from './lake-drips.js';

const url=new URL('../../../assets/maps/dong-bang-mach/giot-nuoc.mp3',import.meta.url);
const slot=1.5,variants=3;
const radius=370;

// The map compresses the ground in the direction of the camera. Use the
// actor's feet for listening, not the centre of the camera's look-ahead.
export function dripMix(pool,hero){
  const dx=pool.x-hero.x,dy=(pool.y-hero.y)/.66;
  const range=clamp(Math.hypot(dx,dy)/radius,0,1);
  return {
    gain:.26*(1-range*range)**2/(1+range*range*4),
    pan:.85*dx/Math.hypot(dx,dy,102),
    cutoff:1350+5800*(1-range)**2
  };
}

// Use the same contact as the visible ripple. Don't replay missed drops after
// a stalled frame, a background tab, an audio unlock or an area transition.
export function nearestImpact(pools,hero,time,elapsed){
  if(!(elapsed>0&&elapsed<.25))return;
  let nearest,level=.006;
  for(const p of pools){
    if(Math.abs(p.x-hero.x)>radius||Math.abs(p.y-hero.y)>radius*.66)continue;
    // Compare the phase on each side of contact. Subtracting two rounded
    // ages can place an exact hit in two adjacent render frames.
    if(impactAge(p,time)<0||impactAge(p,time-elapsed)>=0)continue;
    const {gain}=dripMix(p,hero);
    if(gain>level){nearest=p;level=gain;}
  }
  return nearest;
}

export function createDripSound(pools){
  const active=new Set();
  let buffer,loading=false,disposed=false,retry=0,lastTime,previous=-1,lastHit=-Infinity;
  function stop(){
    for(const {voice,level} of active){
      voice.stop();level.disconnect();
    }
    active.clear();
    lastTime=undefined;
    lastHit=-Infinity;
  }
  function tick(ctx,{hero,boss},time){
    if(disposed)return;
    const now=ctx.currentTime;
    if(!buffer){
      if(loading||now<retry)return;
      loading=true;
      fetch(url).then(r=>{
        if(!r.ok)throw Error('Băng Mạch drip '+r.status);
        return r.arrayBuffer();
      }).then(bytes=>ctx.decodeAudioData(bytes)).then(decoded=>{
        if(!disposed)buffer=decoded;
      }).catch(()=>{retry=ctx.currentTime+45;}).finally(()=>{loading=false;});
      return;
    }
    const elapsed=time-lastTime;
    lastTime=time;
    const quiet=boss?.phase==='windup'&&hero.y<2250?.26:1;
    for(const {pool,level,pan,filter} of active){
      const mix=dripMix(pool,hero);
      level.gain.setTargetAtTime(mix.gain*quiet,now,.07);
      if(pan)pan.pan.setTargetAtTime(mix.pan,now,.065);
      filter.frequency.setTargetAtTime(mix.cutoff,now,.085);
    }
    if(now-lastHit<.38||active.size>=3)return;
    const pool=nearestImpact(pools,hero,time,elapsed);
    if(!pool)return;
    const mix=dripMix(pool,hero);
    const voice=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),level=ctx.createGain();
    const pan=ctx.createStereoPanner?.();
    // Three isolated recordings share one decode. Slight variations in the
    // water level give successive impacts different colour and pitch.
    const beat=Math.round(time*10)+pool.seed;
    let index=beat%variants;
    if(index===previous)index=(index+1)%variants;
    previous=index;
    voice.buffer=buffer;
    voice.playbackRate.value=.91+(beat%19)*.009;
    filter.type='lowpass';
    filter.Q.value=-3;
    filter.frequency.value=mix.cutoff;
    level.gain.value=mix.gain*quiet;
    voice.connect(filter);
    if(pan){pan.pan.value=mix.pan;filter.connect(pan).connect(level);}
    else filter.connect(level);
    level.connect(audioBus('effects') ?? ctx.destination);
    const sound={voice,filter,level,pan,pool};
    active.add(sound);
    voice.onended=()=>{level.disconnect();active.delete(sound);};
    voice.start(now,index*slot+.009,slot-.04);
    lastHit=now;
  }
  return {tick,stop,dispose(){disposed=true;stop();buffer=null;}};
}
