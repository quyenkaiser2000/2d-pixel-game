import { setText } from './hud.js';

function createSkillButton(slot, skill) {
  const button = document.createElement('button');
  const art = document.createElement('span');
  const timer = document.createElement('small');
  const key = document.createElement('kbd');
  button.type = 'button';
  button.className = 'hud-skill';
  button.dataset.castSlot = String(slot);
  button.setAttribute('aria-keyshortcuts', String(slot));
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
    cell, slot:Number(cell.dataset.hotbarSlot), emptyKey:cell.querySelector('kbd'), skill:null, controls:null
  }));
  const seconds = new Intl.NumberFormat('vi-VN', {maximumFractionDigits:1});

  return function showSkillHotbar(hero) {
    const {player} = hero;
    for (const binding of slots) {
      const {cell, slot, emptyKey} = binding;
      const skill = player.skillBook.skillAt(slot);
      if (binding.skill !== skill) {
        binding.skill = skill;
        binding.controls = skill ? createSkillButton(slot, skill) : null;
        cell.replaceChildren(binding.controls?.button ?? emptyKey);
        if (skill) cell.removeAttribute('aria-label');
        else cell.setAttribute('aria-label', `Ô ${slot} trống`);
      }
      if (!skill) continue;

      const {button, timer} = binding.controls;
      const time = remaining(player, skill.id);
      const cooling = time > 0;
      const lowQi = hero.qi < (skill.qiCost ?? 0);
      timer.hidden = !cooling;
      if (cooling) setText(timer, `${seconds.format(Math.ceil(time * 10) / 10)}s`);
      const unavailable = String(cooling || lowQi);
      if (button.getAttribute('aria-disabled') !== unavailable) button.setAttribute('aria-disabled', unavailable);
      const title = lowQi ? `${skill.name} · Cần ${skill.qiCost} Chân khí` : skill.name;
      if (button.title !== title) button.title = title;
    }
  };
}
