import { characterSkins, wardrobePreview } from '../characters/heroine-previews.js';

import {huntCosmetics,huntLookKey,drawHuntSword} from '../characters/hunt-cosmetics.js';
import {lootExchanges} from '../characters/loot-catalog.js';
import {describeItem} from './item-detail.js';
import {materialIcon} from './loot-icons.js';

export function bindAppearancePanel(panel, {setAppearance, onTrainingAction, submitLoot, online, openLootExchange}) {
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
  let player, selected, chosenLook;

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
    const stock=player.equipment.materials;
    const heading=document.createElement('h3');
    heading.textContent='Ngoại trang sưu tầm';
    const options=document.createElement('div');
    options.className='hunt-look-options';
    for (const look of huntCosmetics) {
      const button=document.createElement('button');
      button.type='button';
      button.className='item-workspace-row';
      const label=document.createElement('span');
      const name=document.createElement('strong');
      name.textContent=look.name;
      const state=document.createElement('small');
      state.textContent=stock[huntLookKey(look.id)]?'Đang mặc':stock[look.id]?'Đã sở hữu':'Chưa mở';
      label.append(name,state);
      button.append(materialIcon(look.id),label);
      button.setAttribute('aria-pressed',String(look===chosenLook));
      button.addEventListener('click',()=>{
        chosenLook=look;
        renderHuntLooks();
        trophies.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
      });
      options.append(button);
    }
    const look=chosenLook;
    const detail=document.createElement('section');
    detail.className='hunt-look-detail';
    if (look) {
      const {id,name,slot,color}=look;
      const info=describeItem(id,player);
      const preview=document.createElement('div');
      preview.className='hunt-look-preview';
      preview.dataset.slot=slot;
      preview.style.setProperty('--look-color',color);
      const figure=document.createElement('img');
      figure.src=wardrobePreview(player).figure;
      figure.alt='';
      preview.append(figure);
      const sample=document.createElement('span');
      if (slot==='title') sample.textContent=name;
      else if (slot==='sword') {
        const blade=document.createElement('canvas');
        blade.width=112;
        blade.height=50;
        const ctx=blade.getContext('2d');
        ctx.translate(18,34);
        ctx.scale(2.25,2.25);
        ctx.rotate(-.45);
        drawHuntSword(ctx,look);
        sample.append(blade);
      } else sample.append(materialIcon(id));
      preview.append(sample);
      const title=document.createElement('h4');
      title.textContent=name;
      const source=document.createElement('p');
      source.textContent=[...info.sources,...info.exchanges].join(' · ');
      const note=document.createElement('p');
      note.textContent=slot==='mountWake'||slot==='mountFin'?'Hiện khi cưỡi Côn.':
        slot==='forge'?'Hiện tại lò rèn.':info.kind;
      detail.append(preview,title,note,source);
      const exchange=lootExchanges.find(option=>option.gift.id===id);
      if (exchange && !stock[id]) {
        const progress=document.createElement('p');
        progress.textContent=`${stock[exchange.cost.id]??0} / ${exchange.cost.count} ${exchange.cost.name}`;
        const open=document.createElement('button');
        open.type='button';
        open.textContent='Mở món này ở quầy đổi';
        open.addEventListener('click',()=>openLootExchange(exchange));
        detail.append(progress,open);
      }
      const equip=document.createElement('button');
      equip.type='button';
      equip.textContent=stock[huntLookKey(id)]?'Gỡ':'Trang bị';
      equip.disabled=!online() || !stock[id] || pending;
      equip.addEventListener('click',async ()=>{
        if (pending) return;
        pending=true;
        equip.disabled=true;
        try {
          if (!await submitLoot({action:'appearance',id})) throw new Error('Chưa thể đổi ngoại trang. Hãy thử lại.');
          status.textContent='';
        } catch (error) {
          status.textContent=error.message;
        } finally {
          pending=false;
          renderHuntLooks();
        }
      });
      if (stock[id]) detail.append(equip);
    }
    trophies.replaceChildren(heading,options,detail);
  }

  return function showAppearance(hero, highlight) {
    if (player?.appearance !== hero.player.appearance) buildChoices(hero.player.appearance);
    player = hero.player;
    chosenLook=huntCosmetics.find(look=>look.id===highlight) ?? chosenLook ?? huntCosmetics.find(({id})=>player.equipment.materials[id]) ?? huntCosmetics[0];
    if (!pending) {
      selected = wardrobePreview(player);
      status.textContent = '';
    }
    refresh();
    renderHuntLooks();
  };
}
