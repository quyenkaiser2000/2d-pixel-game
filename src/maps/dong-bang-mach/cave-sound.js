import {activeAudio,audioBus} from '../../engine/audio.js';
import {iceStageAt} from './layout.js';
import {createDripSound} from './drip-sound.js';

const source=new URL('../../../assets/maps/dong-bang-mach/bang-mach.mp3',import.meta.url);
export function createCaveSound(pools){
  const drops=createDripSound(pools);
  let loop,bus,buffer,listening=false,retry=0,opened=false,unsealed=false,arrived=false,known=false,disposed=false;
  function stop(){
    if(!listening)return;
    listening=false;
    document.removeEventListener('visibilitychange',stop);
    drops.stop();
    if(!loop)return;
    loop?.stop();
    bus?.disconnect();
    loop=bus=null;
  }
  function tick(env,clock){
    if(disposed)return;
    const {hero,progress,boss,entryAge}=env;
    const ctx=activeAudio();
    if(!ctx){stop();return;}
    if(!listening){
      document.addEventListener('visibilitychange',stop);
      listening=true;
    }
    drops.tick(ctx,env,clock);
    if(!buffer){
      if(ctx.currentTime<retry)return;
      retry=ctx.currentTime+45;
      fetch(source).then(r=>{
        if(!r.ok)throw Error('Băng Mạch audio '+r.status);
        return r.arrayBuffer();
      }).then(data=>ctx.decodeAudioData(data)).then(b=>{if(!disposed)buffer=b;})
        .catch(()=>{/* Keep playing without sound and retry later. */});
      return;
    }
    const now=ctx.currentTime;
    if(!loop){
      bus=ctx.createGain();bus.connect(audioBus('effects'));
      loop=ctx.createBufferSource();
      // Long crossfade in a copy of the ambience so the impact cue stays intact.
      const n=Math.round(buffer.sampleRate*.9);
      const bed=ctx.createBuffer(buffer.numberOfChannels,Math.round(buffer.sampleRate*17),buffer.sampleRate);
      for(let k=0;k<bed.numberOfChannels;k++){
        const a=buffer.getChannelData(k),out=bed.getChannelData(k);
        out.set(a.subarray(n,n+out.length));
        for(let i=0;i<n;i++)out[out.length-n+i]+=a[i];
      }
      loop.buffer=bed;loop.loop=true;loop.connect(bus);bus.gain.value=0;loop.start();
    }
    const stage=iceStageAt(hero.x,hero.y),quiet=boss?.hp===0;
    bus.gain.setTargetAtTime(quiet?.11:[0,.42,.21,.18,.24,.12,.54,.33][stage],now,.6);
    loop.playbackRate.setTargetAtTime([0,1,.94,.83,.76,.85,1.06,.77][stage],now,1.25);
    const atLake=entryAge>=0,release=progress.bats>=3;
    if(known&&((atLake&&!arrived&&!quiet&&entryAge<1)||(!opened&&progress.crystal)||(!unsealed&&release))){
      const impact=ctx.createBufferSource(),level=ctx.createGain();
      impact.buffer=buffer;
      impact.playbackRate.value=atLake?.96:release?1.18:1.5;
      const volume=atLake?1.33:.55;
      level.gain.value=volume;
      const length=atLake?6.6:2.4;
      level.gain.setTargetAtTime(0,now+length/impact.playbackRate.value-.56,.12);
      impact.connect(level).connect(bus);
      impact.start(now,18,length);
    }
    known=true;arrived=atLake;unsealed=release;opened=!!progress.crystal;
  }
  return {tick,dispose(){disposed=true;stop();drops.dispose();buffer=null;}};
}
