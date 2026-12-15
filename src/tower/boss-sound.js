// Tuned bamboo knocks and breathy fifths. Pitch and interval distinguish
// attacks; all notes run on the audio clock rather than the frame rate.
const calls={
  rush:[196,392],bite:[370,165],spit:[587,880],venom:[659,440],
  quake:[110,55],claw:[196,146],leap:[247,494],rock:[196,98],
  root:[330,392],vine:[392,247],mend:[440,659],briar:[523,261],
  pack:[147,440],howl:[220,392],ram:[98,196],tremor:[82,55],
  snare:[277,185],veil:[784,587],rake:[880,330],gust:[740,988],
  frost:[988,1320],bond:[523,784],seed:[370,494],bloom:[262,523],
  haven:[659,1318],thicket:[494,185]
};
const melody=[293.66,0,440,493.88,587.33,0,493.88,440,329.63,0,293.66,0,220,0,0,0,
  246.94,0,293.66,329.63,440,0,587.33,659.26,493.88,0,440,0,293.66,0,0,0];

export function createTowerAudio() {
  let audio,beat=0,nextBeat=0,lastEvent=0,previousTime=0;
  function start() {
    const Audio=globalThis.AudioContext??globalThis.webkitAudioContext;
    if(!Audio) return;
    try {
      audio??=new Audio();
      if(audio.state==='suspended') void audio.resume().catch(()=>{});
    } catch {
      // Some browsers deny sound in embedded or background views.
    }
  }
  function note(frequency,end,life,volume,at,shape='sine') {
    const source=audio.createOscillator(),level=audio.createGain();
    source.type=shape;
    source.frequency.setValueAtTime(frequency,at);
    source.frequency.exponentialRampToValueAtTime(end,at+life);
    level.gain.setValueAtTime(.0001,at);
    level.gain.exponentialRampToValueAtTime(volume,at+.017);
    level.gain.exponentialRampToValueAtTime(.0001,at+life);
    source.connect(level).connect(audio.destination);
    source.start(at);
    source.stop(at+life);
  }
  let introduced=false;
  function opening() {
    if(introduced || audio?.state!=='running' || document.hidden) return;
    introduced=true;
    const now=audio.currentTime;
    note(110,49,2.8,.1,now,'triangle');
    for(const [i,pitch] of [293.66,440,587.33,880].entries()) {
      note(pitch,pitch*.997,1.7,.035,now+.48+i*.135);
      note(pitch*2,pitch*2,.6,.012,now+.48+i*.135);
    }
    note(125,36,.95,.14,now+3.24,'triangle');
  }
  function update(snapshot) {
    if(audio?.state!=='running' || document.hidden) return;
    const now=audio.currentTime;
    if(snapshot.elapsed<previousTime) lastEvent=0;
    previousTime=snapshot.elapsed;
    if(nextBeat<now) nextBeat=now;
    while(nextBeat<now+.16) {
      const pitch=melody[beat];
      if(pitch) {
        note(pitch*1.007,pitch,.95,.021,nextBeat);
        note(pitch*2,pitch*2,.32,.006,nextBeat+.04);
      }
      if(beat%8===0) note(beat%16===0?146.83:110,110,3,.024,nextBeat);
      nextBeat+=.41;
      beat=(beat+1)%melody.length;
    }
    for(const event of snapshot.events) {
      if(event.id<=lastEvent) continue;
      lastEvent=event.id;
      const call=calls[event.skill];
      if(!call) continue;
      const [a,b]=call;
      if(event.type==='phase' && event.skill==='bloom') {
        note(84,490,.96,.074,now,'triangle');
        note(155,34,1.05,.15,now+.89,'triangle');
        for(const pitch of [220,330,440]) note(pitch,65,.8,.043,now+1);
      } else if(event.type==='phase' && event.skill==='mend') {
        note(784,196,.25,.051,now,'triangle');
      } else if(event.type==='warning' || event.type==='phase') {
        if(event.skill==='pack' || event.skill==='howl') {
          note(a*.8,b,.78,.046,now,'triangle');
          note(b,b*.73,.45,.033,now+.55);
        }
        note(a,a*.94,.38,.062,now,'triangle');
        note(b,b*.94,.42,.05,now+.115);
      } else if(event.type==='impact') {
        if(event.skill==='veil' || event.skill==='gust') {
          note(186,790,.19,.035,now,'triangle');
          note(922,133,.18,.045,now+.13);
        } else if(event.skill==='rake') {
          for(const offset of [0,.07]) note(1500,126,.13,.04,now+offset,'triangle');
        } else if(event.skill==='frost') {
          for(const [i,pitch] of [1318,1760,2349].entries()) note(pitch,pitch*.98,.42,.03,now+i*.047);
        } else if(event.skill==='ram' || event.skill==='tremor') {
          note(115,31,.42,.085,now,'triangle');
          note(203,64,.24,.05,now+.075,'triangle');
        } else if(event.skill==='leap' || event.skill==='rock') {
          note(148,43,.46,.085,now,'triangle');
          note(event.skill==='rock'?530:860,165,.18,.032,now+.04);
        } else if(event.skill==='mend' || event.skill==='bond') {
          for(const [i,pitch] of [523,659,784].entries()) note(pitch,pitch,.55,.035,now+i*.08);
        } else note(a*.6,b*.26,.26,.057,now,'triangle');
      }
    }
  }
  function dispose() {
    if(audio) void audio.close().catch(()=>{});
    audio=undefined;
    beat=nextBeat=lastEvent=previousTime=0;
  }
  return {start,opening,update,dispose};
}
