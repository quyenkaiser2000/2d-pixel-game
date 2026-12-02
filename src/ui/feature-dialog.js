import { techniques } from '../skills/sword-combo.js';
import { setText } from './hud.js';

const pageNames = {character: 'Nhân vật', equipment: 'Trang bị', cultivation: 'Tu vi'};
const percent = new Intl.NumberFormat('vi-VN', {style:'percent', maximumFractionDigits:1});

export function bindFeatureDialog(dialog) {
  const title = dialog.querySelector('#feature-heading');
  const icon = dialog.querySelector('#feature-icon');
  const views = Array.from(dialog.querySelectorAll('[data-hud-panel]'));
  const meter = dialog.querySelector('#sheet-cultivation-progress');

  return function showFeature(page, hero, combatPower) {
    const {name, realm, hp, maxHp, qi, maxQi, stamina, maxStamina, cultivation} = hero;
    const values = {
      name, realm, path:hero.cultivationPath, power:String(combatPower),
      health:`${hp} / ${maxHp}`, qi:`${qi} / ${maxQi}`,
      stamina:`${Math.floor(stamina)} / ${maxStamina}`,
      weapon:hero.equipment.weapon, techniques:techniques.map(technique=>technique.name).join(' · '),
      cultivation:percent.format(cultivation.progress), breakthroughs:String(cultivation.breakthroughCount)
    };

    setText(title, pageNames[page]);
    icon.dataset.hudPage = page;
    for (const view of views) {
      view.hidden = view.dataset.hudPanel !== page;
      if (view.hidden) continue;
      for (const field of view.querySelectorAll('[data-value]')) {
        setText(field, values[field.dataset.value]);
      }
    }
    meter.value = cultivation.progress;
    meter.setAttribute('aria-valuetext', values.cultivation);
  };
}
