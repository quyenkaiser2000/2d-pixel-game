import {activeAudio,audioBus} from '../engine/audio.js';
import {music} from '../engine/music.js';
import {loadBank,playCombatCue,unlockCombatAudio} from '../effects/combat-sound.js';

// Tuned bamboo knocks and breathy fifths. Pitch and interval distinguish
// attacks; all notes run on the audio clock rather than the frame rate.
const calls={
  coil:[196,130],lunge:[370,165],jet:[587,880],tide:[262,523],fist:[110,65],shard:[880,1320],halo:[523,988],charge:[165,330],
  rush:[196,392],bite:[370,165],spit:[587,880],venom:[659,440],
  quake:[110,55],claw:[196,146],leap:[247,494],rock:[196,98],
  root:[330,392],vine:[392,247],mend:[440,659],briar:[523,261],
  pack:[147,440],howl:[220,392],ram:[98,196],tremor:[82,55],
  snare:[277,185],veil:[784,587],rake:[880,330],gust:[740,988],
  frost:[988,1320],bond:[523,784],seed:[370,494],bloom:[262,523],
  haven:[659,1318],thicket:[494,185],sweep:[294,415],plank:[523,392],lure:[392,587],
  arc:[659,440],qi:[784,1175],ride:[880,440],rain:[1175,784],array:[587,880],cross:[880,587],
  stomp:[98,55],magma:[196,294],ember:[330,196],spin:[131,262],heat:[165,247],
  tail:[147,82],maul:[220,440],breath:[262,175],whirl:[196,294],orbs:[740,1109],bolt:[1319,165]
};
// Tiếng thật đi kèm nốt báo chiêu: loài nào ra đòn nào thì nghe đúng đòn đó.
const strikes={coil:'boss-slam',lunge:'boss-swipe',jet:'boss-water',tide:'boss-water',fist:'boss-slam',shard:'boss-ice',halo:'boss-ice',charge:'boss-slam',
  quake:'boss-slam',ram:'boss-slam',tremor:'boss-slam',leap:'boss-slam',rock:'boss-slam',root:'boss-slam',claw:'boss-swipe',bite:'boss-swipe',
  rake:'boss-swipe',rush:'boss-swipe',sweep:'boss-swipe',snare:'boss-slam',spit:'boss-poison',venom:'boss-poison',frost:'boss-ice',gust:'boss-water',veil:'boss-water',bloom:'boss-fire',
  arc:'boss-swipe',qi:'boss-swipe',ride:'boss-swipe',rain:'boss-swipe',array:'boss-swipe',cross:'boss-swipe',
  stomp:'boss-slam',magma:'boss-fire',ember:'boss-fire',spin:'boss-charge',heat:'boss-fire',
  tail:'boss-slam',maul:'boss-charge',breath:'boss-water',whirl:'boss-water',orbs:'boss-thunder',bolt:'boss-thunder'};

export function createTowerAudio() {
  let lastEvent=0,previousTime=0,audio;
  function start() {
    unlockCombatAudio();
    loadBank('quai');
    music.setTower(true);
  }
  function note(frequency,end,life,volume,at,shape='sine') {
    const source=audio.createOscillator(),level=audio.createGain();
    source.type=shape;
    source.frequency.setValueAtTime(frequency,at);
    source.frequency.exponentialRampToValueAtTime(end,at+life);
    level.gain.setValueAtTime(.0001,at);
    level.gain.exponentialRampToValueAtTime(volume,at+.017);
    level.gain.exponentialRampToValueAtTime(.0001,at+life);
    source.connect(level).connect(audioBus('effects'));
    source.start(at);
    source.stop(at+life);
  }
  let introduced=false;
  function opening() {
    audio=activeAudio();
    if(introduced || !audio) return;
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
    audio=activeAudio();
    if(!audio) return;
    const now=audio.currentTime;
    if(snapshot.elapsed<previousTime) lastEvent=0;
    previousTime=snapshot.elapsed;
    for(const event of snapshot.events) {
      if(event.id<=lastEvent) continue;
      lastEvent=event.id;
      const call=calls[event.skill];
      if(!call) continue;
      const [a,b]=call;
      if(event.type==='impact') playCombatCue(strikes[event.skill] ?? 'boss-swipe',{gain:.8});
      else if(event.skill==='pack' || event.skill==='howl') playCombatCue('roar-beast',{gain:.8});
      if(event.type==='phase' && event.skill==='bloom') {
        note(84,490,.96,.074,now,'triangle');
        note(155,34,1.05,.15,now+.89,'triangle');
        for(const pitch of [220,330,440]) note(pitch,65,.8,.043,now+1);
      } else if(event.type==='phase' && event.skill==='mend') {
        note(784,196,.25,.051,now,'triangle');
      } else if(event.type==='plank') {
        // Then gỗ bật ra: hai tiếng gõ khô.
        for(const [i,pitch] of [a,b].entries()) note(pitch,pitch*.5,.12,.06,now+i*.07,'triangle');
      } else if(event.type==='flood') {
        // Nước ào qua cửa lạch.
        playCombatCue(strikes.gust,{gain:.9});
        note(310,72,1.1,.07,now,'triangle');
      } else if(event.type==='phase' && event.skill==='lure') {
        for(const [i,pitch] of [a,b,b*1.5].entries()) note(pitch,pitch,.7,.045,now+i*.13);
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
    music.setTower(false);
    audio=undefined;
    lastEvent=previousTime=0;
  }
  return {start,opening,update,dispose};
}
