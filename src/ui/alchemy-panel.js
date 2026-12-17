import {realmAllows} from '../characters/realm.js';
import {practiceAdvancePlan} from '../characters/intro-cultivation.js';
import {canStartAlchemyTraining} from '../quests/chapter-one.js';
import {herbCapacity, alchemyMaterials, pillCount, pillRecipes} from '../characters/alchemy.js';
import {fieldSupplies} from '../characters/field-supplies.js';
import {itemName} from './item-detail.js';
import {materialIconUrl} from './loot-icons.js';
import {setText} from './hud.js';

const pillColors = ['#b9ecc5','#b4e6fa','#e3bef8','#ffbe99','#ffe19a'];
const materialImages = {
  herb: new URL('../../assets/ui/alchemy/herb.png',import.meta.url).href,
  core: new URL('../../assets/ui/alchemy/core.png',import.meta.url).href,
  frost: new URL('../../assets/ui/forge/frost.png',import.meta.url).href
};

function pillImage(id) {
  return new URL(`../../assets/ui/alchemy/${id}.png`,import.meta.url).href;
}

export function bindAlchemyPanel(panel, {brew, gather, submitLoot, online}) {
  const list = panel.querySelector('[data-alchemy-recipes]');
  const preview = panel.querySelector('[data-alchemy-preview]');
  const product = panel.querySelector('[data-alchemy-product]');
  const title = panel.querySelector('[data-alchemy-name]');
  const ingredients = panel.querySelector('[data-alchemy-ingredients]');
  const owned = panel.querySelector('[data-alchemy-owned]');
  const status = panel.querySelector('[data-alchemy-status]');
  const brewButton = panel.querySelector('[data-alchemy-brew]');
  const gatherButton = panel.querySelector('[data-alchemy-gather]');
  let player, selected, busy = false;

  const supplyRecipes = fieldSupplies.map(recipe=>({...recipe,field:true}));
  const imageFor = recipe => recipe.field ? materialIconUrl(recipe.id) : pillImage(recipe.id);
  const recipes = [...pillRecipes,...supplyRecipes].map((recipe,index) => {
    const color = pillColors[index % pillColors.length];
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'forge-choice';
    button.dataset.alchemyRecipe = recipe.id;
    button.style.setProperty('--pill-accent',color);
    const image = new Image(40,40);
    image.alt = '';
    image.src = imageFor(recipe);
    const details = document.createElement('span');
    const name = document.createElement('strong');
    name.textContent = recipe.name;
    const availability = document.createElement('small');
    details.append(name,availability);
    button.append(image,details);
    button.addEventListener('click', () => {
      if (busy || selected === recipe) return;
      selected = recipe;
      setText(status,'');
      render();
    });
    return {recipe, button, availability, color};
  });
  list.replaceChildren(...recipes.map(({button})=>button));

  function render() {
    const {learned, alchemy:{materials}} = player.cultivation.initiation;
    const available = learned && canStartAlchemyTraining(player);
    const count = (recipe,material) => (recipe.field && material!=='herb' ?
      player.equipment.materials[material] : materials[material]) ?? 0;
    const hasIngredients = recipe => Object.entries(recipe.costs).every(([material,required]) => count(recipe,material) >= required);
    for (const {recipe,button,availability,color} of recipes) {
      const ready = hasIngredients(recipe);
      const active = selected === recipe;
      button.setAttribute('aria-pressed',String(active));
      button.dataset.ready = String(ready);
      button.disabled = busy;
      setText(availability,ready ? 'Đủ nguyên liệu' : 'Thiếu nguyên liệu');
      if (active) preview.style.setProperty('--pill-accent',color);
    }
    product.src = imageFor(selected);
    setText(title,selected.name);
    setText(owned,`Đang có · ${selected.field ? player.equipment.materials[selected.id]??0 : pillCount(player,selected.id)}`);
    setText(panel.querySelector('[data-alchemy-description]'),selected.description??'');
    ingredients.replaceChildren(...Object.entries(selected.costs).map(([material,required]) => {
      const row = document.createElement('li');
      row.dataset.enough = String(count(selected,material) >= required);
      const icon = new Image(32,32);
      icon.alt = '';
      icon.className = 'forge-material-icon';
      icon.src = selected.field && material!=='herb' ? materialIconUrl(material) : materialImages[material] ?? materialIconUrl(material);
      const info = document.createElement('span');
      const source = document.createElement('small');
      source.textContent = material === 'herb' ? `Linh Dược Các · từ LK1 tích ${herbCapacity} cây` : selected.field ? '' : 'Tuyết Lang · Rừng Tuyết';
      info.append(selected.field && material!=='herb' ? itemName(material) : alchemyMaterials[material],source);
      const amount = document.createElement('strong');
      amount.textContent = `${count(selected,material)} / ${required}`;
      row.append(icon,info,amount);
      return row;
    }));
    const locked=selected.id==='truc-co' && !realmAllows(player,'foundation-pill');
    if (locked) setText(panel.querySelector('[data-alchemy-description]'),'Mở luyện Trúc Cơ Đan từ Luyện Khí 9.');
    brewButton.disabled = locked || busy || (selected.field ? !learned || !online() : !available) || !hasIngredients(selected);
    gatherButton.disabled = busy || !available;
  }

  for (const [button,action] of [[brewButton,async ()=>{
    if (!selected.field) return brew(selected.id);
    const result=await submitLoot({action:'brew',id:selected.id});
    return result ? `Đã luyện ${selected.name}.` : undefined;
  }],[gatherButton,gather]]) {
    button.addEventListener('click', async () => {
      if (busy) return;
      busy = true;
      setText(status,'');
      render();
      try {
        setText(status,(await action()) ?? 'Chưa nhận được phản hồi. Hãy thử lại.');
      } catch (error) {
        setText(status,error.message);
      } finally {
        busy = false;
        render();
      }
    });
  }

  return current => {
    player = current;
    selected = practiceAdvancePlan(player)?.pill ?? pillRecipes.at(-1);
    if (!busy) setText(status,player.cultivation.initiation.learned ? '' : 'Học Pháp quyết vận công để mở luyện đan.');
    render();
    requestAnimationFrame(() => {
      const active = list.querySelector('[aria-pressed="true"]');
      if (list.clientWidth && active && active.offsetLeft + active.offsetWidth > list.scrollLeft + list.clientWidth) {
        list.scrollLeft = active.offsetLeft - list.offsetLeft;
      }
    });
  };
}
