import {practiceAdvancePlan} from '../characters/intro-cultivation.js';
import {canStartAlchemyTraining} from '../quests/chapter-one.js';
import {alchemyMaterials, pillCount, pillRecipes} from '../characters/alchemy.js';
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

export function bindAlchemyPanel(panel, {brew, gather}) {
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

  const recipes = pillRecipes.map((recipe,index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'forge-choice';
    button.dataset.alchemyRecipe = recipe.id;
    button.style.setProperty('--pill-accent',pillColors[index]);
    const image = new Image(40,40);
    image.alt = '';
    image.src = pillImage(recipe.id);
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
    return {recipe, button, availability, color:pillColors[index]};
  });
  list.replaceChildren(...recipes.map(({button})=>button));

  function render() {
    const {learned, alchemy:{materials}} = player.cultivation.initiation;
    const available = learned && canStartAlchemyTraining(player);
    const hasIngredients = ({costs}) => Object.entries(costs).every(([material,required]) => materials[material] >= required);
    for (const {recipe,button,availability,color} of recipes) {
      const ready = hasIngredients(recipe);
      const active = selected === recipe;
      button.setAttribute('aria-pressed',String(active));
      button.dataset.ready = String(ready);
      button.disabled = busy;
      setText(availability,ready ? 'Đủ nguyên liệu' : 'Thiếu nguyên liệu');
      if (active) preview.style.setProperty('--pill-accent',color);
    }
    product.src = pillImage(selected.id);
    setText(title,selected.name);
    setText(owned,`Đan đang có · ${pillCount(player,selected.id)}`);
    ingredients.replaceChildren(...Object.entries(selected.costs).map(([material,required]) => {
      const row = document.createElement('li');
      row.dataset.enough = String(materials[material] >= required);
      const icon = new Image(32,32);
      icon.alt = '';
      icon.className = 'forge-material-icon';
      icon.src = materialImages[material];
      const info = document.createElement('span');
      const source = document.createElement('small');
      source.textContent = material === 'herb' ? 'Linh Dược Các' : 'Tuyết Lang · Rừng Tuyết';
      info.append(alchemyMaterials[material],source);
      const amount = document.createElement('strong');
      amount.textContent = `${materials[material]} / ${required}`;
      row.append(icon,info,amount);
      return row;
    }));
    brewButton.disabled = busy || !available || !hasIngredients(selected);
    gatherButton.disabled = busy || !available;
  }

  for (const [button,action] of [[brewButton,()=>brew(selected.id)],[gatherButton,gather]]) {
    button.addEventListener('click', async () => {
      if (busy) return;
      busy = true;
      setText(status,'');
      render();
      try {
        setText(status,(await action()) ?? 'Chưa nhận được phản hồi. Hãy thử lại.');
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
