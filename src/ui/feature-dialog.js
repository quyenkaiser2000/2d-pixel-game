import { calculateDamageReduction, calculateSwordComboDamage } from '../skills/combat-stats.js';
import { bindEquipmentPanel } from './equipment-panel.js';
import { bindForgePanel } from './forge-panel.js';
import { formatMeterValue, formatNumber, setText } from './hud.js';

const pageNames = {character: 'Nhân vật', equipment: 'Trang bị', forge: 'Rèn đồ', cultivation: 'Tu vi'};
const percent = new Intl.NumberFormat('vi-VN', {style:'percent', maximumFractionDigits:1});

export function bindFeatureDialog(dialog, equipmentActions) {
  const title = dialog.querySelector('#feature-heading');
  const icon = dialog.querySelector('#feature-icon');
  const views = Array.from(dialog.querySelectorAll('[data-hud-panel]'));
  const meter = dialog.querySelector('#sheet-cultivation-progress');
  const showEquipment = bindEquipmentPanel(dialog.querySelector('[data-hud-panel="equipment"]'), equipmentActions);
  const showForge = bindForgePanel(dialog.querySelector('[data-hud-panel="forge"]'), equipmentActions);

  return function showFeature(page, hero, combatPower) {
    const {hp, qi, stamina, player} = hero;
    const {name, tier, stats, cultivation} = player;
    const {maxHp, maxQi, maxStamina, attack, defense} = stats;
    const values = {
      name, realm:tier.label, path:player.cultivationPath, power:formatNumber(combatPower),
      health:formatMeterValue(hp, maxHp), qi:formatMeterValue(qi, maxQi),
      stamina:formatMeterValue(Math.floor(stamina), maxStamina),
      attack:formatNumber(attack), defense:formatNumber(defense), comboDamage:formatNumber(calculateSwordComboDamage(stats)),
      damageReduction:`Giảm ${percent.format(calculateDamageReduction(defense))}`,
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
    if (page === 'equipment') showEquipment(hero);
    if (page === 'forge') showForge(hero);
    meter.value = cultivation.progress;
    meter.setAttribute('aria-valuetext', values.cultivation);
  };
}
