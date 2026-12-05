import {wardrobePreview} from '../characters/heroine-previews.js';

const rarityNames = {
  common:'Phổ thông', rare:'Hiếm', epic:'Sử thi', legendary:'Truyền thuyết',
  mythic:'Huyền thoại', limited:'Giới hạn'
};

export function bindAchievementPanel(panel, {loadAchievements, equipAchievement}) {
  const list = panel.querySelector('[data-achievement-list]');
  const frame = panel.querySelector('[data-preview-frame]');
  const figure = panel.querySelector('[data-preview-figure]');
  const rarity = panel.querySelector('[data-preview-rarity]');
  const equip = panel.querySelector('[data-achievement-equip]');
  const status = panel.querySelector('[data-achievement-status]');
  let choices = [];
  let equipped, selected, pending, view = 0, loading;

  function fitTitles() {
    for (const title of panel.querySelectorAll('.achievement-frame b')) {
      const available = title.parentElement.clientWidth * .46 - 4;
      const width = title.offsetWidth;
      if (available > 0 && width > 0) title.style.setProperty('--title-scale', Math.min(1, available / width));
    }
  }

  const titleObserver = new ResizeObserver(fitTitles);
  titleObserver.observe(list);
  titleObserver.observe(frame);
  void document.fonts.ready.then(fitTitles);

  function refresh() {
    for (const {item, button, worn} of choices) {
      button.setAttribute('aria-pressed', String(item.id === selected?.id));
      button.disabled = Boolean(pending);
      worn.hidden = item.id !== equipped?.id;
    }
    frame.hidden = !selected;
    frame.dataset.rarity = selected?.rarity ?? '';
    frame.firstElementChild.textContent = selected?.name ?? '';
    rarity.textContent = rarityNames[selected?.rarity] ?? '';
    equip.disabled = !selected || loading || Boolean(pending);
    equip.textContent = pending ? 'Đang lưu…' : selected && selected.id === equipped?.id ? 'Bỏ trưng bày' : 'Trưng bày';
    fitTitles();
  }

  function buildChoices(items) {
    choices = items.map(item => {
      const row = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'appearance-option achievement-choice';
      button.dataset.achievementId = item.id;
      const sample = document.createElement('span');
      sample.className = 'achievement-frame';
      sample.dataset.rarity = item.rarity;
      const name = document.createElement('b');
      name.textContent = item.name;
      sample.append(name);
      const worn = document.createElement('small');
      worn.className = 'appearance-worn';
      worn.textContent = 'Đang trưng bày';
      button.append(sample, worn);
      button.addEventListener('click', () => {
        selected = item;
        status.textContent = '';
        refresh();
      });
      row.append(button);
      return {item, row, button, worn};
    });
    list.replaceChildren(...choices.map(({row}) => row));
  }

  equip.addEventListener('click', async () => {
    if (equip.disabled) return;
    const current = view;
    status.textContent = '';
    pending = equipAchievement(selected.id === equipped?.id ? null : selected.id);
    refresh();
    try {
      ({equipped} = await pending);
    } catch (error) {
      if (current === view) status.textContent = error.message;
    } finally {
      pending = undefined;
      if (current === view) {
        refresh();
        if (!panel.hidden) equip.focus();
      }
    }
  });

  return async function showAchievements({player}) {
    const current = ++view;
    loading = true;
    buildChoices([]);
    selected = equipped = undefined;
    panel.querySelector('[data-preview-name]').textContent = player.name;
    panel.querySelector('[data-preview-realm]').textContent = player.tier.label;
    figure.src = wardrobePreview(player).figure;
    status.textContent = 'Đang tải thành tựu…';
    refresh();
    try {
      if (pending) await pending.catch(() => {});
      const data = await loadAchievements();
      if (current !== view) return;
      if (!data) {
        status.textContent = 'Đăng nhập để dùng thành tựu.';
        return;
      }
      equipped = data.equipped;
      selected = data.equipped ?? data.items[0];
      buildChoices(data.items);
      status.textContent = data.items.length ? '' : 'Chưa có thành tựu.';
    } catch (error) {
      if (current === view) status.textContent = error.message;
    } finally {
      if (current === view) {
        loading = false;
        refresh();
      }
    }
  };
}
