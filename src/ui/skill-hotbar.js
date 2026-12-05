import { setText } from './hud.js';

function createSkillButton(slot, skill) {
  const button = document.createElement('button');
  const art = document.createElement('span');
  const timer = document.createElement('small');
  const key = document.createElement('kbd');
  button.type = 'button';
  button.className = 'hud-skill';
  button.dataset.castSlot = String(slot);
  button.setAttribute('aria-keyshortcuts', slot === 1 ? '1 J' : String(slot));
  button.setAttribute('aria-label', `Ô ${slot}, ${skill.name}`);
  art.className = 'hud-skill-art';
  art.dataset.skillIcon = skill.icon ?? '';
  art.setAttribute('aria-hidden', 'true');
  timer.className = 'hud-skill-timer';
  timer.setAttribute('aria-hidden', 'true');
  timer.hidden = true;
  key.textContent = String(slot);
  key.setAttribute('aria-hidden', 'true');
  button.append(art, timer, key);
  return {button, timer};
}

export function bindSkillHotbar(bar, remaining) {
  const slots = Array.from(bar.querySelectorAll('[data-hotbar-slot]'), cell => ({
    cell, slot:Number(cell.dataset.hotbarSlot), emptyKey:cell.querySelector(':scope > kbd'),
    comboButton:cell.querySelector('#strike'), skill:null, controls:null
  }));
  const seconds = new Intl.NumberFormat('vi-VN', {maximumFractionDigits:1});

  return function showSkillHotbar(hero, book = hero.player.skillBook, {returnSkill, aimedSkill, powered = [], seals = 0} = {}) {
    const {player} = hero;
    for (const binding of slots) {
      const {cell, slot, emptyKey, comboButton} = binding;
      const skill = book.skillAt(slot);
      if (binding.skill !== skill) {
        binding.skill = skill;
        binding.controls = skill && skill.action !== 'basic-attack' ? createSkillButton(slot, skill) : null;
        const button = binding.controls?.button ?? comboButton ?? emptyKey;
        cell.replaceChildren(button);
        if (skill) cell.removeAttribute('aria-label');
        else cell.setAttribute('aria-label', `Ô ${slot} trống`);
      }
      if (!binding.controls) continue;

      const {button, timer} = binding.controls;
      button.toggleAttribute('data-skill-aiming', skill === aimedSkill);
      button.toggleAttribute('data-skill-return', skill === returnSkill);
      button.toggleAttribute('data-skill-powered', powered.includes(skill));
      const time = remaining(player, skill.id);
      const cooling = time > 0 && skill !== returnSkill;
      const lowQi = skill !== returnSkill && hero.qi < (skill.qiCost ?? 0);
      timer.hidden = !cooling;
      if (cooling) setText(timer, `${seconds.format(Math.ceil(time * 10) / 10)}s`);
      const lowSeals = seals < (skill.minimumSeals ?? 0);
      const unavailable = String(cooling || lowQi || lowSeals);
      if (button.getAttribute('aria-disabled') !== unavailable) button.setAttribute('aria-disabled', unavailable);
      const title = skill === returnSkill ? 'Về điểm đặt phù' : lowSeals ? `${skill.name} · Cần ${skill.minimumSeals} Long Ấn` : lowQi ? `${skill.name} · Cần ${skill.qiCost} Chân khí` : skill.name;
      if (button.title !== title) button.title = title;
    }
  };
}
