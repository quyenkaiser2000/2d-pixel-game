import {audioSettings,changeAudio,onAudioChange} from '../engine/audio.js';
import {playCombatCue,prepareSounds} from '../effects/combat-sound.js';

const rows=[['master','Âm lượng chung'],['music','Nhạc nền'],['effects','Tiếng chiêu và va chạm']];

/** Tab Âm thanh trong Cài đặt và nút loa tắt nhanh. Kéo tới đâu nghe tới đó, không cần bấm Áp dụng. */
export function bindSoundSettings(panel,quick) {
  const mute=panel.querySelector('[data-mute]'), fields=panel.querySelector('[data-levels]');
  const sliders=new Map();
  for (const [key,label] of rows) {
    const row=document.createElement('label'), name=document.createElement('span'), input=document.createElement('input'), value=document.createElement('output');
    row.className='sound-level';
    name.textContent=label;
    Object.assign(input,{type:'range',min:0,max:100,step:5});
    input.setAttribute('aria-label',label);
    input.addEventListener('input',()=>changeAudio({[key]:input.value/100,muted:false}));
    // Thả tay ra thì nghe thử một nhát để biết to nhỏ.
    if (key!=='music') input.addEventListener('change',()=>{ prepareSounds(); playCombatCue('sword-heavy'); });
    row.append(name,input,value);
    fields.append(row);
    sliders.set(key,{input,value});
  }
  mute.addEventListener('change',()=>changeAudio({muted:mute.checked}));
  quick.addEventListener('click',()=>{ changeAudio({muted:!audioSettings().muted}); quick.blur(); });
  function show(settings) {
    mute.checked=settings.muted;
    fields.toggleAttribute('data-muted',settings.muted);
    for (const [key,{input,value}] of sliders) {
      const percent=Math.round(settings[key]*100);
      if (Number(input.value)!==percent) input.value=percent;
      input.style.setProperty('--level',percent+'%');
      value.textContent=percent+'%';
    }
    const silent=settings.muted || !settings.master;
    quick.dataset.silent=String(silent);
    quick.setAttribute('aria-pressed',String(silent));
    quick.title=silent ? 'Bật tiếng' : 'Tắt tiếng';
    quick.setAttribute('aria-label',quick.title);
  }
  onAudioChange(show);
  show(audioSettings());
}

// Ô chiêu, nút nhảy, lướt đã có tiếng riêng của động tác.
const silentZones='.hud-skill-bar,.hud-skill,.hud-utility,.hud-artifact-skill,#mobile-joystick,[data-sound=off]';
/** Tiếng gõ nhẹ khi bấm nút, mở và đóng bảng. */
export function bindInterfaceSounds(root=document) {
  root.addEventListener('click',event=>{
    const button=event.target.closest?.('button,[role=button],summary,input[type=radio],input[type=checkbox]');
    if (!button || button.disabled || button.getAttribute('aria-haspopup')==='dialog' || button.closest(silentZones)) return;
    playCombatCue(button.classList.contains('hud-dialog-close') ? 'close' : 'tap');
  },true);
}
