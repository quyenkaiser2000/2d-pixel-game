import { talismanSkills } from '../skills/talisman.js';
import { createBodyCultivatorPreview } from './body-cultivator-preview.js';

export function bindTalismanPanel(panel, {practicePath, setPracticePath}) {
  const switcher = document.createElement('nav');
  switcher.className = 'skill-paths';
  switcher.setAttribute('aria-label', 'Bộ kỹ năng');
  switcher.innerHTML = `
    <button type="button" data-skill-path="sword">Kiếm Tu</button>
    <button type="button" data-skill-path="talisman">Phù Tu <small>Thử nghiệm</small></button>
    <button type="button" data-skill-path="body">Thể Tu</button>
  `;
  const sword = panel.querySelector('.skills-layout');
  const talisman = document.createElement('section');
  talisman.className = 'talisman-panel skills-frame';
  talisman.hidden = true;
  talisman.innerHTML = `
    <div class="talisman-library">
      <h3>Phù thuật</h3>
      <ol>${talismanSkills.map((skill, index) => `
        <li><button type="button" data-talisman-slot="${index + 1}">
          <span class="skills-art" data-skill-icon="${skill.icon}" aria-hidden="true"></span>
          <strong>${skill.name}</strong><kbd>${index + 1}</kbd>
        </button></li>
      `).join('')}</ol>
    </div>
    <div class="talisman-detail">
      <div class="talisman-card">
        <span class="skills-art" data-talisman-art aria-hidden="true"></span>
        <div><p data-talisman-control></p><h3 data-talisman-name></h3></div>
      </div>
      <p data-talisman-description></p>
      <dl class="skills-meta">
        <div><dt>Chân khí</dt><dd data-talisman-qi></dd></div>
        <div><dt>Hồi chiêu</dt><dd data-talisman-cooldown></dd></div>
      </dl>
      <button type="button" class="skills-primary" data-talisman-toggle></button>
      <small class="talisman-note">Dùng thử trên cọc tập và Tuyết Lang.</small>
    </div>
  `;
  const body = createBodyCultivatorPreview();
  panel.prepend(switcher);
  panel.append(talisman, body.section);
  panel.closest('dialog')?.addEventListener('close', () => body.setActive(false));

  const paths = [...switcher.querySelectorAll('button')];
  const slots = [...talisman.querySelectorAll('[data-talisman-slot]')];
  const toggle = talisman.querySelector('[data-talisman-toggle]');
  const fields = Object.fromEntries(['art', 'name', 'control', 'description', 'qi', 'cooldown'].map(key =>
    [key, talisman.querySelector(`[data-talisman-${key}]`)]));
  let selected = 0;
  let path = 'sword', player;
  const number = new Intl.NumberFormat('vi-VN', {maximumFractionDigits:2});

  function render() {
    for (const button of paths) button.setAttribute('aria-pressed', String(button.dataset.skillPath === path));
    sword.hidden = path !== 'sword';
    talisman.hidden = path !== 'talisman';
    body.setActive(path === 'body');
    if (path === 'body') body.setPractice(practicePath()==='body',player?.appearance==='male',
      () => setPracticePath(practicePath()==='body'?'sword':'body'));
    if (talisman.hidden) return;
    const skill = talismanSkills[selected];
    fields.art.dataset.skillIcon = skill.icon;
    fields.name.textContent = skill.name;
    fields.control.textContent = skill.control;
    fields.description.textContent = skill.description;
    fields.qi.textContent = number.format(skill.qiCost);
    fields.cooldown.textContent = `${number.format(skill.cooldown)} giây`;
    toggle.textContent = practicePath()==='talisman' ? 'Quay về bộ Kiếm Tu' : 'Dùng thử bộ Phù Tu';
    for (const [index, button] of slots.entries()) button.setAttribute('aria-pressed', String(index === selected));
  }

  for (const button of paths) button.addEventListener('click', () => {
    path = button.dataset.skillPath;
    render();
  });
  for (const [index, button] of slots.entries()) button.addEventListener('click', () => {
    selected = index;
    render();
  });
  toggle.addEventListener('click', () => setPracticePath(practicePath()==='talisman'?'sword':'talisman'));

  return hero => {
    player=hero.player;
    path=practicePath();
    render();
  };
}
