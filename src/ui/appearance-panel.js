import { heroinePreview, heroineSkins } from '../characters/heroine-previews.js';

export function bindAppearancePanel(panel, {setAppearance}) {
  const list = panel.querySelector('[data-appearance-options]');
  const template = panel.querySelector('[data-appearance-option]');
  const preview = panel.querySelector('.appearance-preview');
  const image = panel.querySelector('[data-appearance-image]');
  const name = panel.querySelector('[data-appearance-name]');
  const equip = panel.querySelector('[data-equip-skin]');
  const status = panel.querySelector('[data-appearance-status]');
  const choices = heroineSkins.map(skin => {
    const row = template.content.cloneNode(true);
    const button = row.querySelector('button');
    const worn = button.querySelector('[data-skin-state]');
    button.dataset.skin = skin.id;
    button.querySelector('.appearance-thumbnail').src = skin.portrait;
    button.querySelector('.appearance-name').textContent = skin.name;
    button.addEventListener('click', () => {
      selected = skin;
      status.textContent = '';
      refresh();
    });
    list.append(row);
    return {skin, button, worn};
  });
  let player, selected;
  let pending = false;

  function refresh() {
    const equipped = heroinePreview(player);
    for (const {skin, button, worn} of choices) {
      button.disabled = pending;
      button.setAttribute('aria-pressed', String(skin === selected));
      worn.hidden = skin !== equipped;
    }
    preview.dataset.previewSkin = selected.id;
    if (image.src !== selected.figure) image.src = selected.figure;
    image.alt = `Kiếm tu nữ mặc ${selected.name}`;
    name.textContent = selected.name;
    equip.disabled = pending || selected === equipped;
    equip.textContent = pending ? 'Đang mặc…' : selected === equipped ? 'Đang mặc' : 'Mặc trang phục';
  }

  equip.addEventListener('click', async () => {
    if (equip.disabled || !selected) return;
    pending = true;
    status.textContent = '';
    refresh();
    try {
      if (!await setAppearance(selected.id)) throw new Error('Chưa đổi được ngoại trang. Hãy thử lại.');
    } catch (error) {
      status.textContent = error.message || 'Chưa đổi được ngoại trang. Hãy thử lại.';
    } finally {
      pending = false;
      refresh();
      if (!panel.hidden) {
        const target = equip.disabled ? choices.find(({skin}) => skin === selected)?.button : equip;
        target?.focus();
      }
    }
  });

  return function showAppearance(hero) {
    player = hero.player;
    if (!pending) {
      selected = heroinePreview(player);
      status.textContent = '';
    }
    refresh();
  };
}
