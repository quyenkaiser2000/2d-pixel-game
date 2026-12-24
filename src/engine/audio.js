/* Bộ trộn chung cho mọi âm thanh: nhạc nền và hiệu ứng đi hai kênh riêng, qua một bộ hãm để nhiều chiêu nổ cùng lúc không vỡ tiếng. */
const storageKey='luyen-kiem-am-thanh';
const defaults=Object.freeze({muted:false,master:.8,music:.55,effects:.85});
const level=value=>Number.isFinite(value) ? Math.max(0,Math.min(1,value)) : undefined;

export function readAudioSettings(saved) {
  const clean={...defaults,muted:saved?.muted===true};
  for (const key of ['master','music','effects']) clean[key]=level(saved?.[key]) ?? defaults[key];
  return clean;
}
function load() {
  try { return readAudioSettings(JSON.parse(localStorage.getItem(storageKey))); } catch { return readAudioSettings(); }
}

let settings=load(), context, buses;
const listeners=new Set();
export const audioSettings=()=>settings;
export function onAudioChange(listener) { listeners.add(listener); return ()=>listeners.delete(listener); }
export const wantsMusic=()=>!settings.muted && settings.master>0 && settings.music>0;
export const wantsEffects=()=>!settings.muted && settings.master>0 && settings.effects>0;

// Tai người nghe theo bậc, nên mức kéo bình phương lên mới thấy to nhỏ đều tay.
function applyLevels() {
  if (!buses) return;
  const now=context.currentTime;
  buses.master.gain.setTargetAtTime(settings.muted ? 0 : settings.master**2,now,.03);
  buses.music.gain.setTargetAtTime(settings.music**2,now,.03);
  buses.effects.gain.setTargetAtTime(settings.effects**2*1.25,now,.03);
}

export function changeAudio(patch) {
  settings=readAudioSettings({...settings,...patch});
  try { localStorage.setItem(storageKey,JSON.stringify(settings)); } catch { /* chế độ riêng tư: chỉ giữ trong lần chơi này */ }
  applyLevels();
  for (const listener of listeners) listener(settings);
}

function build() {
  const master=context.createGain(), music=context.createGain(), duck=context.createGain(), effects=context.createGain();
  const limiter=context.createDynamicsCompressor();
  limiter.threshold.value=-9;
  limiter.knee.value=6;
  limiter.ratio.value=9;
  limiter.attack.value=.003;
  limiter.release.value=.14;
  music.connect(duck).connect(master);
  effects.connect(limiter).connect(master);
  master.connect(context.destination);
  buses={master,music,duck,effects};
  master.gain.value=music.gain.value=effects.gain.value=0;
  applyLevels();
}

// Trình duyệt chỉ cho phát tiếng sau một lần chạm. iPhone còn tự ngắt khi có cuộc gọi nên mỗi lần chạm đều thử mở lại.
export function unlockAudio() {
  if (context?.state==='running') return;
  const Audio=globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!Audio) return;
  try {
    if (!context) {
      context=new Audio({latencyHint:'interactive'});
      build();
      context.addEventListener('statechange',()=>{ for (const listener of listeners) listener(settings); });
    }
    if (context.state!=='running' && !document.hidden) void context.resume().catch(()=>{});
  } catch {
    // Không có âm thanh thì vẫn chơi được.
  }
}

export const activeAudio=()=>context?.state==='running' && !document.hidden ? context : null;
export const audioBus=kind=>buses?.[kind];

// Đòn nặng ép nhạc nhỏ xuống một nhịp để tiếng nổ nổi lên.
export function duckMusic(depth=.5,seconds=.35) {
  if (!buses || !activeAudio()) return;
  const {gain}=buses.duck, now=context.currentTime;
  gain.cancelScheduledValues(now);
  gain.setTargetAtTime(1-depth,now,.012);
  gain.setTargetAtTime(1,now+seconds,.22);
}

if (globalThis.document?.addEventListener) document.addEventListener('visibilitychange',()=>{
  if (!context) return;
  if (document.hidden) void context.suspend().catch(()=>{});
  else void context.resume().catch(()=>{});
});
