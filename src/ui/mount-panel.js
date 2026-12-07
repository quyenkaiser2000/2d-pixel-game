import {preloadConPair} from '../characters/con-pair-art.js';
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

  let heroView, loading = false;
  action.addEventListener('click', async () => {
    if (loading || !heroView) return;
    loading = true;
    action.disabled = true;
    if (!isMounted(heroView.mounted)) setText(status, 'Đang tải Côn…');
    try {
      const mounted = await toggleMount();
      setText(status, mounted ? '' : 'Chưa thể cưỡi Côn lúc này.');
    } finally {
      loading = false;
      action.disabled = heroView.hp <= 0;
    }
  });

  return hero => {
    heroView = hero;
    void preloadConPair(hero.player);
    if (!image.src) {
      image.src = conMount.portrait;
      image.alt = conMount.name;
    }
    const riding = isMounted(hero.mounted);
    active.hidden = !riding;
    setText(action, riding ? 'Xuống Côn' : 'Cưỡi');
    action.disabled = loading || hero.hp <= 0;
    if (!loading) setText(status, '');
  };
}
