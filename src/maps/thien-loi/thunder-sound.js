import {activeAudio,audioBus} from '../../engine/audio.js';
import {clamp} from '../../engine/pixels.js';
import {fieldNode} from '../tong-mon/terrain-field.js';

const range=800;
const pan=x=>clamp(x/625,-.74,.74);

// The decoded recording contains a crossfaded ridge loop with handles,
// three thunderclaps, a reversed swell and four short arc textures.
const file=new URL('../../../assets/maps/thien-loi/audio/van-loi.mp3',import.meta.url);
const windStart=.25,windLength=17;
const thunder=[17.6,23.4,29.2];
let loading,samples,retryAt=0;

export function loadStormSamples(ctx){
  if(!loading){
    const request=fetch(file).then(response=>{
      if(!response.ok)throw Error('Vạn Lôi Đài audio '+response.status);
      return response.arrayBuffer();
    }).then(data=>ctx.decodeAudioData(data)).then(buffer=>{
      // The map may have been disposed while the browser decoded the MP3.
      if(loading===request)samples=buffer;
      return buffer;
    }).catch(()=>{
      // A missing asset or an unsupported codec must not block the map.
      if(loading!==request)return;
      loading=null;
      retryAt=performance.now()+30000;
    });
    loading=request;
  }
  return loading;
}

function createVoices(ctx,buffer){
  const bus=ctx.createGain();
  bus.gain.value=0;
  bus.connect(audioBus('effects'));
  const air=ctx.createBufferSource(),wind=ctx.createGain();
  air.buffer=buffer;
  air.loop=true;
  air.loopStart=windStart;
  air.loopEnd=windStart+windLength;
  wind.gain.value=.091;
  air.connect(wind).connect(bus);
  air.start(ctx.currentTime,windStart+ctx.currentTime%windLength);

  function play(offset,duration,rate,gain,start,from,to=from,span=0){
    const src=ctx.createBufferSource(),volume=ctx.createGain(),position=ctx.createStereoPanner();
    src.buffer=buffer;
    src.playbackRate.value=rate;
    volume.gain.value=gain;
    position.pan.setValueAtTime(pan(from),start);
    if(span)position.pan.linearRampToValueAtTime(pan(to),start+span);
    src.connect(volume).connect(position).connect(bus);
    src.start(start,offset,duration);
  }

  let last=-1;
  function strike(dx,distance,seed){
    // Alternate the source recording as well as the pitch. Let the dry
    // impact precede the reflected rumble and briefly mask the ridge wind.
    const index=last<0?0:(last+1+Math.floor(fieldNode(seed,1,4)*2))%3;
    last=index;
    const start=ctx.currentTime+distance/2100;
    const rate=.93+.12*fieldNode(seed,2,8);
    play(thunder[index],5.65,rate,[.45,.55,.50][index],start,dx*.78);
    wind.gain.setTargetAtTime(.033,start,.055);
    wind.gain.setTargetAtTime(.091,start+.65,.68);
  }

  function spire(dx,target,distance,event){
    const {seed,span}=event;
    const near=clamp(1-distance/750,0,1);
    // Only the nearest filaments break through the wind. The other returns
    // are masked by the main strike, instead of tracing out a regular beat.
    if(!near||fieldNode(seed,7,14)>.35+.6*near)return;
    const variant=Math.floor(fieldNode(seed,2,71)*4);
    const speed=.68+.36*fieldNode(seed,11,21);
    const volume=(.028+.11*near**2)*(.7+.5*fieldNode(seed,17,94));
    play(38+variant*.75,.748,speed,volume,ctx.currentTime,dx,target,span);
  }

  return {strike,spire,
    gather(dx,age){
      // The crest of the intake lies 2.55 seconds into the recording.
      play(35,2.9,2.55/-age,.21,ctx.currentTime,dx*.6);
    },
    level(value){bus.gain.setTargetAtTime(value,ctx.currentTime,.09);},
    stop(){
      bus.gain.setTargetAtTime(0,ctx.currentTime,.035);
      air.stop(ctx.currentTime+.24);
      air.onended=()=>bus.disconnect();
    }
  };
}

export function createAltarSound(center,spires){
  let voices,previous,level=0;
  function silence(){
    if(!voices)return;
    voices.stop();
    document.removeEventListener('visibilitychange',silence);
    voices=previous=undefined;
    level=0;
  }
  function listener(hero){
    if(!hero)return;
    const dx=center.x-hero.x,distance=Math.hypot(dx,center.planY-hero.y);
    if(distance>=range)return;
    const ctx=activeAudio();
    if(!ctx)return;
    if(!samples){
      if(!loading&&performance.now()>=retryAt)loadStormSamples(ctx);
      return;
    }
    return {ctx,dx,distance,hero};
  }
  function update(listener,pulse){
    if(!listener||!pulse){silence();return;}
    const {ctx,dx,distance,hero}=listener;
    const {age,events}=pulse;
    if(!voices){
      voices=createVoices(ctx,samples);
      document.addEventListener('visibilitychange',silence);
    }
    const volume=(1-(distance/range)**2)**2*(pulse.volume??1);
    if(Math.abs(volume-level)>.005){
      level=volume;
      voices.level(level);
    }
    const prev=previous;
    previous=age;
    if(prev===undefined||age<=prev||age-prev>.24)return;
    if(prev< -2.55&&age>=-2.55)voices.gather(dx,age);
    for(const event of events){
      if(event.slot<0){
        if(prev<0&&age>=0)voices.strike(dx,distance,event.seed);
      }else if(event.onset<-.36&&prev<event.onset&&age>=event.onset){
        const p=spires[event.slot],x=p.x-hero.x;
        voices.spire(x,dx,Math.hypot(x,p.planY-hero.y),event);
      }
    }
  }
  return {listener,update,dispose(){
    silence();
    // Retain the compressed asset in the browser cache, not the decoded
    // stereo PCM, when the player leaves this dungeon.
    samples=loading=null;
  }};
}
