import { bindGraphics } from './graphics.js';
import {keyBindings} from '../engine/key-bindings.js';
const storageKey = 'luyen-kiem-settings';
const strikeKeys = () => { const key=keyBindings.label('slot1'); return keyBindings.actionFor('KeyJ')==='slot1' && key!=='J' ? `${key} / J` : key; };
const controlHints = {
  keyboard: () => `<kbd>WASD / ↑←↓→</kbd> Di chuyển · <kbd>${strikeKeys()}</kbd> Nhấn 3 lần để nối đòn · <kbd>Space</kbd> Nhảy · <kbd>Shift</kbd> Lướt`,
  mouse: () => `<kbd>Chuột phải</kbd> Chạy tới · <kbd>Chuột trái</kbd> Khoá mục tiêu · <kbd>${strikeKeys()}</kbd> Chém · <kbd>Space</kbd> Nhảy · <kbd>Shift</kbd> Lướt`
};

function load() {
  try { return JSON.parse(localStorage.getItem(storageKey)) ?? {}; } catch { return {}; }
}

export function bindSettings(button, dialog, openDialog, hint, resize) {
  const graphics = bindGraphics(dialog, resize);
  const settings = {controlMode:'keyboard', ...load()};
  const choices = dialog.querySelectorAll('input[name="control-mode"]');

  function apply() {
    keyBindings.setMode(settings.controlMode);
    for (const choice of choices) choice.checked = choice.value === settings.controlMode;
    document.body.classList.toggle('mouse-controls', settings.controlMode === 'mouse');
    if (hint) hint.innerHTML = controlHints[settings.controlMode]();
  }

  for (const choice of choices) {
    choice.addEventListener('change', () => {
      if (!choice.checked) return;
      settings.controlMode = choice.value;
      try { localStorage.setItem(storageKey, JSON.stringify(settings)); } catch { /* chế độ riêng tư: chỉ áp dụng trong lần chơi này */ }
      apply();
    });
  }
  button.addEventListener('click', () => { graphics.open(); openDialog(dialog); button.blur(); });
  dialog.querySelector('.hud-dialog-close').addEventListener('click', () => dialog.close());
  apply();
  keyBindings.onChange(apply);
  return {controlMode:() => settings.controlMode, updateMeter:graphics.updateMeter};
}
