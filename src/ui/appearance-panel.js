import { characterSkins, wardrobePreview } from '../characters/heroine-previews.js';

import {huntCosmetics,huntLookKey} from '../characters/hunt-cosmetics.js';
import {describeItem} from './item-detail.js';
import {materialIcon} from './loot-icons.js';

export function bindAppearancePanel(panel, {setAppearance, onTrainingAction, submitLoot, online}) {
  const list = panel.querySelector('[data-appearance-options]');
  const template = panel.querySelector('[data-appearance-option]');
  const preview = panel.querySelector('.appearance-preview');
  const image = panel.querySelector('[data-appearance-image]');
  const name = panel.querySelector('[data-appearance-name]');
  const equip = panel.querySelector('[data-equip-skin]');
  const status = panel.querySelector('[data-appearance-status]');
  const trophies = document.createElement('section');
  trophies.className = 'hunt-appearances';
  panel.append(trophies);
  let choices = [];
  let player, selected;

  function buildChoices(appearance) {
    list.replaceChildren();
    choices = characterSkins[appearance].map(skin => {
      const row = template.content.cloneNode(true);
      const button = row.querySelector('button');
      const worn = button.querySelector('[data-skin-state]');
      button.dataset.skin = skin.id;
      button.querySelector('.appearance-thumbnail').src = skin.portrait;
      button.querySelector('.appearance-name').textContent = skin.name;
      button.addEventListener('click', () => {
        selected = skin;
        onTrainingAction?.('lesson-appearance');
        status.textContent = '';
        refresh();
      });
      list.append(row);
      return {skin, button, worn};
    });
  }
  let pending = false;

  function refresh() {
    const equipped = wardrobePreview(player);
    for (const {skin, button, worn} of choices) {
      button.disabled = pending;
      button.setAttribute('aria-pressed', String(skin === selected));
      worn.hidden = skin !== equipped;
    }
    preview.dataset.previewSkin = selected.id;
    if (image.src !== selected.figure) image.src = selected.figure;
    image.alt = `Kiếm tu mặc ${selected.name}`;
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

  function renderHuntLooks() {
    const stock = player.equipment.materials;
    const heading = document.createElement('h3');
    heading.textContent = 'Ngoại trang sưu tầm';
    const rows = huntCosmetics.filter(({id})=>stock[id]).map(({id,name})=>{
      const row = document.createElement('div');
      row.className = 'item-workspace-row';
      const copy = document.createElement('span');
      const label = document.createElement('strong');
      label.textContent = name;
      const slot = document.createElement('small');
      slot.textContent = describeItem(id).kind;
      copy.append(label,slot);
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = stock[huntLookKey(id)] ? 'Gỡ' : 'Trang bị';
      button.disabled = !online();
      button.addEventListener('click',async ()=>{
        if (pending) return;
        pending = true;
        button.disabled = true;
        try {
          if (!await submitLoot({action:'appearance',id})) throw new Error('Chưa thể đổi ngoại trang. Hãy thử lại.');
          status.textContent = '';
        } catch (error) {
          status.textContent = error.message;
        } finally {
          pending = false;
          renderHuntLooks();
        }
      });
      row.append(materialIcon(id),copy,button);
      return row;
    });
    const empty = document.createElement('p');
    empty.textContent = 'Chưa có ngoại trang từ săn quái và đổi thưởng.';
    trophies.replaceChildren(heading,...(rows.length?rows:[empty]));
  }

  return function showAppearance(hero) {
    if (player?.appearance !== hero.player.appearance) buildChoices(hero.player.appearance);
    player = hero.player;
    if (!pending) {
      selected = wardrobePreview(player);
      status.textContent = '';
    }
    refresh();
    renderHuntLooks();
  };
}
