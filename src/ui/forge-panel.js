import { equipmentLadder, equipmentMaterials, equipmentRecipes, equipmentSlots } from '../characters/equipment.js';
import { canCraftEquipment } from '../characters/equipment-crafting.js';
import { formatEquipmentBonuses, showItemImage } from './equipment-panel.js';
import { formatNumber, setText } from './hud.js';

function materialIcon(id) {
  return new URL(`../../assets/ui/forge/${id}.png`, import.meta.url).href;
}

export function bindForgePanel(panel, {craftEquipment}) {
  panel.classList.add('forge-panel');
  panel.innerHTML = `
    <div class="forge-hearth">
      <div class="forge-hearth-copy">
        <h3>Lò rèn Tông Môn</h3>
      </div>
    </div>
    <div class="forge-ranks" role="group" aria-label="Cấp trang bị">
      ${equipmentLadder.map(({id, label}) => `<button type="button" data-forge-rank="${id}" aria-pressed="false">${label}</button>`).join('')}
    </div>
    <div class="forge-workspace">
      <section class="forge-recipes" aria-labelledby="forge-recipe-heading">
        <h3 id="forge-recipe-heading"></h3>
        <div class="forge-grade-filters" role="group" aria-label="Lọc phẩm trang bị"></div>
        <div class="forge-recipe-toolbar">
          <select data-forge-slot aria-label="Lọc theo ô trang bị">
            <option value="all">Tất cả ô</option>
            ${equipmentSlots.map(({id, label}) => `<option value="${id}">${label}</option>`).join('')}
          </select>
          <p class="forge-muted" data-forge-count aria-live="polite"></p>
          <button type="button" data-forge-ready aria-pressed="false">
            Rèn được <span data-forge-ready-count></span>
          </button>
        </div>
        <div class="forge-list" role="group" aria-label="Danh sách công thức" data-forge-list></div>
        <p class="forge-muted" data-forge-empty hidden></p>
      </section>
      <section class="forge-plan" aria-labelledby="forge-item-name" data-forge-detail hidden>
        <div class="forge-item-identity">
          <span class="equipment-icon-frame" aria-hidden="true">
            <img class="equipment-item-image" alt="" decoding="async" data-forge-item-image>
          </span>
          <div>
            <h3 id="forge-item-name" data-forge-item-name></h3>
            <p class="forge-item-quality" data-forge-item-quality></p>
            <p data-forge-item-stats></p>
          </div>
        </div>
        <div class="forge-required">
          <h4>Nguyên liệu cần</h4>
          <ul data-forge-required></ul>
        </div>
        <div class="forge-action">
          <p class="forge-muted" data-forge-state></p>
          <button type="button" disabled data-equipment-recipe>Rèn trang bị</button>
        </div>
      </section>
    </div>
    <p class="forge-feedback" data-forge-feedback role="status"></p>
    <section class="forge-materials" aria-labelledby="forge-material-heading">
      <h3 id="forge-material-heading">Kho nguyên liệu</h3>
      <dl>
        ${equipmentMaterials.map(({id, label, source, available}) => `<div>
          <dt><img class="forge-material-icon" alt="" src="${materialIcon(id)}" width="32" height="32">${label}</dt>
          <dd data-equipment-material="${id}">0</dd>
          <dd class="forge-material-source">${source}${available ? '' : ' · Sắp có'}</dd>
        </div>`).join('')}
      </dl>
    </section>
  `;

  const ranks = panel.querySelector('.forge-ranks');
  const recipeHeading = panel.querySelector('#forge-recipe-heading');
  const filters = panel.querySelector('.forge-grade-filters');
  const slotFilter = panel.querySelector('[data-forge-slot]');
  const readyFilter = panel.querySelector('[data-forge-ready]');
  const readyCount = readyFilter.querySelector('[data-forge-ready-count]');
  const recipeCount = panel.querySelector('[data-forge-count]');
  const list = panel.querySelector('[data-forge-list]');
  const empty = panel.querySelector('[data-forge-empty]');
  const detail = panel.querySelector('[data-forge-detail]');
  const itemImage = detail.querySelector('[data-forge-item-image]');
  const name = detail.querySelector('[data-forge-item-name]');
  const quality = detail.querySelector('[data-forge-item-quality]');
  const itemStats = detail.querySelector('[data-forge-item-stats]');
  const required = detail.querySelector('[data-forge-required]');
  const state = detail.querySelector('[data-forge-state]');
  const forge = detail.querySelector('[data-equipment-recipe]');
  const feedback = panel.querySelector('[data-forge-feedback]');
  const materialCounts = Array.from(panel.querySelectorAll('[data-equipment-material]'));
  let player;
  let selectedRank = equipmentLadder[0];
  let selectedGrade = 'all';
  let onlyReady = false;
  let selectedItem;

  function renderRankFilters() {
    for (const rank of ranks.querySelectorAll('button')) {
      rank.setAttribute('aria-pressed', String(rank.dataset.forgeRank === selectedRank.id));
    }
    filters.innerHTML = `
      <button type="button" data-forge-grade="all" aria-pressed="true">Mọi phẩm</button>
      ${selectedRank.grades.map(({id, label}) => `<button type="button" data-forge-grade="${id}" data-grade="${id}" aria-pressed="false">${label}</button>`).join('')}
    `;
    setText(recipeHeading, `Công thức ${selectedRank.label} cấp`);
  }

  function createRecipeChoice(item, ready) {
    const button = document.createElement('button');
    const frame = document.createElement('span');
    const image = document.createElement('img');
    const copy = document.createElement('span');
    const label = document.createElement('strong');
    const status = document.createElement('small');
    const owned = player.equipment.inventory.includes(item.id);

    button.className = 'forge-choice';
    button.type = 'button';
    button.dataset.forgeSelect = item.id;
    button.dataset.grade = item.gradeId;
    button.dataset.owned = String(owned);
    button.dataset.ready = String(ready);
    button.setAttribute('aria-pressed', String(item.id === selectedItem?.id));
    frame.className = 'equipment-icon-frame';
    frame.setAttribute('aria-hidden', 'true');
    image.className = 'equipment-item-image';
    image.alt = '';
    image.decoding = 'async';
    showItemImage(image, item);
    frame.append(image);
    label.textContent = item.name;
    status.textContent = owned ? 'Đã sở hữu' : ready ? 'Có thể rèn' : 'Thiếu nguyên liệu';
    copy.append(label, status);
    button.append(frame, copy);
    return button;
  }

  function renderDetail() {
    detail.hidden = !selectedItem;
    if (!selectedItem) {
      delete forge.dataset.equipmentRecipe;
      forge.disabled = true;
      return;
    }

    const {inventory, materials} = player.equipment;
    const owned = inventory.includes(selectedItem.id);
    const ready = canCraftEquipment(player, selectedItem);
    detail.dataset.grade = selectedItem.gradeId;
    showItemImage(itemImage, selectedItem);
    setText(name, selectedItem.name);
    setText(quality, selectedItem.qualityLabel);
    setText(itemStats, formatEquipmentBonuses(selectedItem.stats));
    const ingredients = equipmentMaterials.filter(({id}) => selectedItem.recipe[id]).map(material => {
      const row = document.createElement('li');
      const icon = document.createElement('img');
      const label = document.createElement('span');
      const origin = document.createElement('small');
      const count = document.createElement('strong');
      const amount = selectedItem.recipe[material.id];
      const stock = materials[material.id] ?? 0;
      row.dataset.enough = String(stock >= amount);
      icon.className = 'forge-material-icon';
      icon.alt = '';
      icon.src = materialIcon(material.id);
      setText(label, material.label);
      setText(origin, material.source + (material.available ? '' : ' · Sắp có'));
      setText(count, `${formatNumber(stock)} / ${formatNumber(amount)}`);
      count.setAttribute('aria-label', `Có ${stock}, cần ${amount}`);
      row.append(icon, label, count, origin);
      return row;
    });
    required.replaceChildren(...ingredients);
    forge.dataset.equipmentRecipe = selectedItem.id;
    forge.disabled = !ready;
    setText(state, owned ? 'Đã sở hữu trang bị này.' : ready ? 'Đủ nguyên liệu.' : 'Thu thập đủ nguyên liệu để rèn.');
  }

  function render() {
    for (const count of materialCounts) {
      setText(count, formatNumber(player.equipment.materials[count.dataset.equipmentMaterial] ?? 0));
    }
    const ranked = equipmentRecipes.filter(item => item.rankId === selectedRank.id);
    const selectedSlot = slotFilter.value;
    const matching = ranked.filter(item => (selectedGrade === 'all' || item.gradeId === selectedGrade)
      && (selectedSlot === 'all' || item.slot === selectedSlot));
    const ready = new Set(matching.filter(item => canCraftEquipment(player, item)));
    const choices = onlyReady ? [...ready] : matching;
    if (!choices.includes(selectedItem)) selectedItem = choices[0];
    list.replaceChildren(...choices.map(item => createRecipeChoice(item, ready.has(item))));
    setText(recipeCount, `${formatNumber(choices.length)} công thức`);
    setText(readyCount, formatNumber(ready.size));
    readyFilter.setAttribute('aria-pressed', String(onlyReady));
    empty.hidden = choices.length > 0;
    if (!choices.length) {
      let message = `Chưa có công thức ${selectedRank.label} cấp.`;
      if (matching.length) message = 'Chưa có món nào đủ nguyên liệu trong bộ lọc này.';
      else if (ranked.length) message = 'Chưa có công thức phù hợp với bộ lọc này.';
      setText(empty, message);
    }
    for (const filter of filters.querySelectorAll('button')) {
      filter.setAttribute('aria-pressed', String(filter.dataset.forgeGrade === selectedGrade));
    }
    renderDetail();
  }

  function updateFilters() {
    list.scrollTop = 0;
    setText(feedback, '');
    render();
  }

  ranks.addEventListener('click', event => {
    const button = event.target.closest('[data-forge-rank]');
    if (!button || button.dataset.forgeRank === selectedRank.id) return;
    selectedRank = equipmentLadder.find(rank => rank.id === button.dataset.forgeRank);
    selectedGrade = 'all';
    selectedItem = undefined;
    renderRankFilters();
    updateFilters();
  });
  filters.addEventListener('click', event => {
    const filter = event.target.closest('[data-forge-grade]');
    if (!filter || filter.dataset.forgeGrade === selectedGrade) return;
    selectedGrade = filter.dataset.forgeGrade;
    updateFilters();
  });
  slotFilter.addEventListener('change', updateFilters);
  readyFilter.addEventListener('click', () => {
    onlyReady = !onlyReady;
    updateFilters();
  });
  list.addEventListener('click', event => {
    const button = event.target.closest('[data-forge-select]');
    if (!button) return;
    selectedItem = equipmentRecipes.find(item => item.id === button.dataset.forgeSelect);
    for (const choice of list.children) choice.setAttribute('aria-pressed', String(choice === button));
    setText(feedback, '');
    renderDetail();
  });
  forge.addEventListener('click', () => {
    const item = selectedItem;
    if (!item) return;
    const success = craftEquipment(item.id);
    render();
    feedback.dataset.result = success ? 'success' : 'failed';
    setText(feedback, success ? `Đã rèn ${item.name}. Món đồ đã vào túi.` : 'Chưa đủ nguyên liệu để rèn món này.');
    (list.querySelector('[aria-pressed="true"]') ?? readyFilter).focus({preventScroll:true});
  });

  renderRankFilters();

  return hero => {
    player = hero.player;
    setText(feedback, '');
    render();
  };
}
