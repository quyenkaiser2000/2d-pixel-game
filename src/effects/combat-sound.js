let audio, rush;
let lastContact=-Infinity;
const cues={
  'rite-storm':[116,32,2.1,.09,'triangle'],
  'rite-gather':[220,660,.95,.032,'sine'],
  'rite-bell':[794,784,2.85,.068,'sine'],
  convergence:[92,31,.55,.15,'sawtooth'],
  fist:[118,48,.11,.052,'triangle'],
  elbow:[145,58,.13,.062,'triangle'],
  'dragon-palm':[128,38,.24,.078,'triangle'],
  horn:[96,32,.32,.105,'sawtooth'],
  'rush-stop':[91,44,.13,.033,'triangle'],
  guard:[210,72,.28,.055,'triangle'],
  slam:[96,31,.42,.11,'triangle'],
  'dragon-launch':[138,48,.30,.072,'triangle'],
  'dragon-hit':[112,44,.15,.058,'triangle'],
  'field-start':[84,37,.34,.067,'triangle'],
  ascend:[108,28,.54,.13,'triangle'],
  'form-start':[94,39,.48,.079,'sawtooth'],
  'sword-dash':[155,74,.14,.018,'triangle'],
  'sword-swish':[480,160,.10,.018,'triangle'],
  'sword-thrust':[620,105,.12,.024,'triangle'],
  'bao-thanh-lien':[495,990,.68,.045,'sine'],
  'bao-huyen-chung':[525,220,.89,.065,'triangle'],
  'bao-xich-ho-lo':[180,35,.42,.05,'sawtooth'],
  'bao-bang-kinh':[1460,610,.66,.045,'sine'],
  'bao-loi-an':[320,35,.42,.069,'sawtooth'],
  'bao-nhat-nguyet':[185,920,.88,.058,'triangle'],
  'sword-hit':[350,95,.11,.047,'sawtooth'],
  'sword-heavy':[195,46,.18,.072,'triangle'],
  'sword-guard':[920,375,.18,.047,'triangle'],
  'sword-sweep':[540,70,.26,.062,'sawtooth'],
  'myriad-swords':[145,780,.72,.037,'triangle'],
  'sword-wave':[960,208,.15,.03,'triangle'],
  'myriad-swords-hit':[152,28,.54,.105,'sawtooth'],
  'rift-slash':[1230,350,.155,.048,'sine'],
  'rift-slash-hit':[690,62,.27,.057,'sawtooth'],
  'star-vortex':[123,498,.56,.046,'sine'],
  'star-vortex-hit':[211,36,.39,.089,'triangle'],
  'heaven-blade-land':[138,41,.23,.051,'triangle'],
  'sword-dodge':[220,490,.12,.033,'triangle'],
  'sword-perfect':[360,1090,.19,.038,'sine'],
  'sword-critical':[1180,315,.135,.041,'triangle'],
  'lava-crackle':[720,180,.055,.012,'sawtooth'],
  'lava-burst':[305,76,.10,.026,'sawtooth']
};

export function unlockCombatAudio() {
  const Audio=globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!Audio) return;
  try {
    audio ??= new Audio();
    if (audio.state==='suspended') void audio.resume().catch(()=>{});
    // Generate once during the unlocking gesture, never during the swing.
    if (!rush) {
      const buffer=audio.createBuffer(1,Math.ceil(audio.sampleRate*.2),audio.sampleRate);
      const data=buffer.getChannelData(0);
      for (let i=0;i<data.length;i++) data[i]=Math.random()*2-1;
      rush=buffer;
    }
  } catch {
    // The game remains playable when the browser declines audio.
  }
}

// Map sounds share the context unlocked by the player's first gesture.
export function activeAudio() {
  return audio?.state==='running' && !document.hidden ? audio : null;
}

export function playCombatCue(kind) {
  const cue=cues[kind];
  if (!cue || !activeAudio()) return;
  const [start,end,life,volume,type]=cue, now=audio.currentTime;
  const contact=kind==='sword-hit' || kind==='sword-heavy' || kind==='sword-critical';
  if (contact) {
    // Area attacks can hit a whole group on one frame.
    if (now-lastContact<.055) return;
    lastContact=now;
  }
  const air=kind==='sword-dash' || kind==='sword-swish' || kind==='sword-thrust';
  if (rush && (contact || air)) {
    const noise=audio.createBufferSource(), band=audio.createBiquadFilter(), level=audio.createGain();
    const length=contact ? .047:life;
    noise.buffer=rush;
    band.type='bandpass';
    band.frequency.setValueAtTime(contact ? 4250 : start*6,now);
    band.frequency.exponentialRampToValueAtTime(contact ? 1050:360,now+length);
    level.gain.setValueAtTime(.001,now);
    level.gain.exponentialRampToValueAtTime(volume*2,now+(contact ? .002:.012));
    level.gain.exponentialRampToValueAtTime(.001,now+length);
    noise.connect(band).connect(level).connect(audio.destination);
    noise.start(now);
    noise.stop(now+length);
  }
  if (kind==='rite-bell') {
    // Slightly inharmonic upper partials and a low, longer ringing tone.
    for (const [hz,peak,tail] of [[392,.08,2.9],[1177,.03,1.7],[1968,.014,1.1]]) {
      const partial=audio.createOscillator(),level=audio.createGain();
      partial.frequency.value=hz;
      level.gain.setValueAtTime(.0001,now);
      level.gain.exponentialRampToValueAtTime(peak,now+.012);
      level.gain.exponentialRampToValueAtTime(.0001,now+tail);
      partial.connect(level).connect(audio.destination);
      partial.start(now);
      partial.stop(now+tail);
    }
  }
  const tone=audio.createOscillator(), filter=audio.createBiquadFilter(), gain=audio.createGain();
  tone.type=type;
  tone.frequency.setValueAtTime(start,now);
  tone.frequency.exponentialRampToValueAtTime(end,now+life*.83);
  filter.frequency.setValueAtTime(Math.max(start*2,type==='sawtooth'?650:1100),now);
  filter.frequency.exponentialRampToValueAtTime(95,now+life);
  gain.gain.setValueAtTime(.001,now);
  gain.gain.exponentialRampToValueAtTime(volume,now+(contact ? .004:.019));
  gain.gain.exponentialRampToValueAtTime(.001,now+life);
  tone.connect(filter).connect(gain).connect(audio.destination);
  tone.start(now);
  tone.stop(now+life);
}
