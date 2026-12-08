import { setText } from './hud.js';
import { getSpiritRoot } from '../characters/spirit-roots.js';
import { spiritRootModifiers } from '../characters/spirit-root-passives.js';
import { spiritRootEffectText } from './spirit-root-text.js';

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

export function bindSkillHotbar(bar, remaining, primaryButton) {
  const slots = Array.from(bar.querySelectorAll('[data-hotbar-slot]'), cell => ({
    cell, slot:Number(cell.dataset.hotbarSlot), emptyKey:cell.querySelector(':scope > kbd'),
    comboButton:cell.querySelector('#strike'), skill:null, controls:null
  }));
  const primaryArt = primaryButton.querySelector('.hud-skill-art');
  const primaryLabel = primaryButton.querySelector('.hud-action-label');
  const primaryControls = {button:primaryButton, timer:primaryButton.querySelector('.hud-skill-timer')};
  const seconds = new Intl.NumberFormat('vi-VN', {maximumFractionDigits:1});

  return function showSkillHotbar(hero, book = hero.player.skillBook, {returnSkill, aimedSkill, powered = [], seals = 0} = {}) {
    const {player} = hero;
    for (const binding of slots) {
      const {cell, slot, emptyKey, comboButton} = binding;
      const skill = book.skillAt(slot);
      const isPrimary = slot === 1;
      if (binding.skill !== skill) {
        binding.skill = skill;
        binding.controls = skill && skill.action !== 'basic-attack' ? createSkillButton(slot, skill) : null;
        const button = binding.controls?.button ?? comboButton ?? emptyKey;
        cell.replaceChildren(button);
        if (skill) cell.removeAttribute('aria-label');
        else cell.setAttribute('aria-label', `Ô ${slot} trống`);
        if (isPrimary) {
          const label = skill?.action === 'basic-attack' ? 'Chém' : 'Ô 1';
          primaryButton.hidden = !skill;
          primaryButton.setAttribute('aria-label', skill ? `${label} · ${skill.name}` : label);
          primaryArt.dataset.skillIcon = skill?.icon ?? '';
          setText(primaryLabel, label);
        }
      }
      if (!binding.controls && !(isPrimary && skill)) continue;

      const time = remaining(player, skill.id);
      const cooling = time > 0 && skill !== returnSkill;
      const lowQi = skill !== returnSkill && hero.qi < (skill.qiCost ?? 0);
      const lowSeals = seals < (skill.minimumSeals ?? 0);
      const unavailable = String(cooling || lowQi || lowSeals);
      const title = skill === returnSkill ? 'Về điểm đặt phù' : lowSeals ? `${skill.name} · Cần ${skill.minimumSeals} Long Ấn` : lowQi ? `${skill.name} · Cần ${skill.qiCost} Chân khí` : skill.name;
      const controls = isPrimary ? [primaryControls, binding.controls] : [binding.controls];
      for (const control of controls) {
        if (!control) continue;
        const {button, timer} = control;
        button.toggleAttribute('data-skill-aiming', skill === aimedSkill);
        button.toggleAttribute('data-skill-return', skill === returnSkill);
        button.toggleAttribute('data-skill-powered', powered.includes(skill));
        timer.hidden = !cooling;
        if (cooling) setText(timer, `${seconds.format(Math.ceil(time * 10) / 10)}s`);
        if (button.getAttribute('aria-disabled') !== unavailable) button.setAttribute('aria-disabled', unavailable);
        if (button.title !== title) button.title = title;
      }
    }
  };
}

export function bindHotbarPassives(list) {
  let previousProfile;
  return profile => {
    if (previousProfile === profile) return;
    previousProfile = profile;
    const ids = profile?.awakened ? profile.rootIds : [];
    const primary = ids.includes(profile?.primaryId) ? profile.primaryId : ids[0];
    const ordered = primary ? [primary, ...ids.filter(id => id !== primary)] : [];
    const modifiers = spiritRootModifiers(profile);
    list.replaceChildren(...ordered.map(id => {
      const item = document.createElement('li');
      const root = getSpiritRoot(id);
      const isPrimary = id === primary;
      item.dataset.rootElement = id;
      item.dataset.rootRank = isPrimary ? 'primary' : 'secondary';
      item.setAttribute('aria-label', `${root.talent.name}, ${isPrimary ? 'Chủ căn' : 'Phụ căn'}. ${spiritRootEffectText(id,modifiers)}`);
      const glyph = document.createElement('span');
      glyph.className = 'spirit-root-glyph';
      glyph.setAttribute('aria-hidden','true');
      item.append(glyph);
      return item;
    }));
    list.hidden = ordered.length === 0;
  };
}
