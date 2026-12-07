import {conMount, isMounted} from '../characters/mounts.js';
import {setText} from './hud.js';

export function bindMountPanel(panel, toggleMount) {
  const action = panel.querySelector('[data-mount-toggle]');
  const status = panel.querySelector('[data-mount-status]');
  const active = panel.querySelector('[data-mount-riding]');
  const image = panel.querySelector('[data-mount-image]');
  const speed = new Intl.NumberFormat('vi-VN', {style:'percent', signDisplay:'always'});
  setText(panel.querySelector('[data-mount-name]'), conMount.name);
  setText(panel.querySelector('[data-mount-speed]'), speed.format(conMount.speedMultiplier - 1));

  action.addEventListener('click', () => {
    if (!toggleMount()) setText(status, 'Chưa thể cưỡi Côn lúc này.');
  });

  return hero => {
    if (!image.src) {
      image.src = conMount.portrait;
      image.alt = conMount.name;
    }
    const riding = isMounted(hero.mounted);
    active.hidden = !riding;
    setText(action, riding ? 'Xuống Côn' : 'Cưỡi');
    action.disabled = hero.hp <= 0;
    setText(status, '');
  };
}
