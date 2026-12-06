import {defaultMount, mountCatalog} from '../characters/mounts.js';
import {setText} from './hud.js';

const percent = new Intl.NumberFormat('vi-VN', {style:'percent', signDisplay:'always'});

export function bindMountPanel(panel, toggleMount) {
  const list = panel.querySelector('[data-mount-list]');
  const template = panel.querySelector('[data-mount-option]');
  const action = panel.querySelector('[data-mount-toggle]');
  const status = panel.querySelector('[data-mount-status]');
  const name = panel.querySelector('[data-mount-name]');
  const description = panel.querySelector('[data-mount-description]');
  const speed = panel.querySelector('[data-mount-speed]');
  const image = panel.querySelector('[data-mount-image]');
  let selected = defaultMount, hero;

  const entries = mountCatalog.map(mount => {
    const entry = template.content.cloneNode(true);
    const button = entry.querySelector('button');
    const thumb = entry.querySelector('img');
    const worn = entry.querySelector('[data-mount-worn]');
    thumb.src = mount.portrait;
    setText(entry.querySelector('.appearance-name'), mount.name);
    button.addEventListener('click', () => {
      selected = mount;
      render();
    });
    list.append(entry);
    return {mount, button, worn};
  });

  action.addEventListener('click', () => {
    if (toggleMount(selected.id)) render();
    else setText(status, 'Chưa thể cưỡi lúc này.');
  });

  function render() {
    for (const {mount, button, worn} of entries) {
      button.setAttribute('aria-pressed', String(mount === selected));
      worn.hidden = hero.mounted !== mount.id;
    }
    setText(name, selected.name);
    setText(description, selected.description);
    setText(speed, percent.format(selected.speedMultiplier - 1));
    if (image.src !== selected.portrait) image.src = selected.portrait;
    image.alt = selected.name;
    setText(action, hero.mounted === selected.id ? 'Xuống thú' : 'Cưỡi');
    action.disabled = hero.hp <= 0;
    setText(status, '');
  }

  return nextHero => {
    hero = nextHero;
    render();
  };
}
