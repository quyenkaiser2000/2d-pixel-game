import { equipmentLadder, equipmentMaterials, equipmentRecipes, equipmentSlots } from '../characters/equipment.js';
import { canCraftEquipment, forgeBoosters, previewForge } from '../characters/equipment-crafting.js';
import { formatEquipmentBonuses, showItemImage } from './equipment-panel.js';
import { formatNumber, setText } from './hud.js';

function materialIcon(id) {
  return new URL(`../../assets/ui/forge/${id}.png`, import.meta.url).href;
}

const materialNames = new Map([...equipmentMaterials, ...forgeBoosters].map(({id, label}) => [id, label]));

function formatMaterials(amounts) {
  return Object.entries(amounts).map(([id, amount]) => `${formatNumber(amount)} ${materialNames.get(id)}`).join(' · ');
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
        <section class="forge-odds" data-forge-odds aria-labelledby="forge-odds-heading" hidden>
          <div class="forge-odds-heading">
            <h4 id="forge-odds-heading">Tỷ lệ thành công</h4>
            <strong data-forge-chance aria-live="polite"></strong>
          </div>
          <meter min="0" max="100" value="0" data-forge-meter aria-labelledby="forge-odds-heading"></meter>
          <dl class="forge-odds-details">
            <div><dt>Tỷ lệ gốc</dt><dd data-forge-base-chance></dd></div>
            <div class="forge-marks">
              <dt>Linh Ấn <span data-forge-marks></span></dt>
              <dd data-forge-marks-bonus></dd>
            </div>
          </dl>
          <label class="forge-booster">
            <input type="checkbox" data-forge-booster aria-labelledby="forge-booster-label" aria-describedby="forge-booster-summary">
            <span>
              <strong id="forge-booster-label" data-forge-booster-name></strong>
              <small id="forge-booster-summary"><span data-forge-booster-bonus></span> · Có <strong data-forge-booster-count></strong></small>
            </span>
          </label>
          <p class="forge-booster-note" data-forge-booster-note hidden></p>
          <div class="forge-risk" data-forge-risk>
            <p><strong>Mất nếu hỏng</strong> <span data-forge-failure-costs></span></p>
            <p data-forge-protected-row hidden><strong>Giữ lại</strong> <span data-forge-protected></span></p>
          </div>
        </section>
        <ol class="forge-process" data-forge-process aria-label="Tiến trình rèn" hidden>
          <li>Khai lò</li>
          <li>Dẫn linh</li>
          <li>Kết khí</li>
        </ol>
        <div class="forge-action">
          <p class="forge-muted" data-forge-state></p>
          <button type="button" disabled data-equipment-recipe>Rèn trang bị</button>
        </div>
      </section>
    </div>
    <div class="forge-feedback" data-forge-feedback role="status" hidden>
      <p data-forge-message></p>
      <p data-forge-loss hidden>Đã tiêu hao <strong data-forge-lost></strong></p>
      <p data-forge-repeat hidden>Rèn thường lần sau <strong data-forge-next-chance></strong></p>
    </div>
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
  const oddsPanel = detail.querySelector('[data-forge-odds]');
  const chance = detail.querySelector('[data-forge-chance]');
  const meter = detail.querySelector('[data-forge-meter]');
  const baseChance = detail.querySelector('[data-forge-base-chance]');
  const marks = detail.querySelector('[data-forge-marks]');
  const marksBonus = detail.querySelector('[data-forge-marks-bonus]');
  const booster = detail.querySelector('[data-forge-booster]');
  const boosterName = detail.querySelector('[data-forge-booster-name]');
  const boosterCount = detail.querySelector('[data-forge-booster-count]');
  const boosterBonus = detail.querySelector('[data-forge-booster-bonus]');
  const boosterNote = detail.querySelector('[data-forge-booster-note]');
  const risk = detail.querySelector('[data-forge-risk]');
  const failureCosts = detail.querySelector('[data-forge-failure-costs]');
  const protectedRow = detail.querySelector('[data-forge-protected-row]');
  const protectedCosts = detail.querySelector('[data-forge-protected]');
  const process = detail.querySelector('[data-forge-process]');
  const steps = Array.from(process.children);
  const state = detail.querySelector('[data-forge-state]');
  const forge = detail.querySelector('[data-equipment-recipe]');
  const feedback = panel.querySelector('[data-forge-feedback]');
  const message = feedback.querySelector('[data-forge-message]');
  const loss = feedback.querySelector('[data-forge-loss]');
  const lost = feedback.querySelector('[data-forge-lost]');
  const repeat = feedback.querySelector('[data-forge-repeat]');
  const nextChance = feedback.querySelector('[data-forge-next-chance]');
  const materialCounts = Array.from(panel.querySelectorAll('[data-equipment-material]'));
  const dialog = panel.closest('dialog');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let player;
  let selectedRank = equipmentLadder[0];
  let selectedGrade = 'all';
  let onlyReady = false;
  let selectedItem;
  let attempt;
  let phaseTimer;
  let markFlash;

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

  function renderOdds(owned, odds) {
    oddsPanel.hidden = owned;
    if (owned) return;
    const guaranteed = odds.baseChance + odds.markBonus >= 100;
    setText(chance, `${odds.chance}%`);
    meter.value = odds.chance;
    oddsPanel.dataset.guaranteed = String(odds.chance === 100);
    setText(baseChance, `${odds.baseChance}%`);
    setText(marks, String(odds.marks));
    setText(marksBonus, `+${odds.markBonus} điểm %`);
    booster.checked = odds.usingBooster;
    booster.disabled = !odds.canUseBooster;
    setText(boosterName, odds.booster.label);
    setText(boosterCount, formatNumber(odds.boosterCount));
    setText(boosterBonus, `+${odds.usingBooster ? odds.boosterBonus : odds.booster.bonus} điểm %`);
    boosterNote.hidden = !guaranteed;
    setText(boosterNote, 'Linh Ấn đã nâng tỷ lệ lên 100%.');
    risk.hidden = odds.chance === 100;
    const losses = {...odds.failureCosts};
    if (odds.usingBooster) losses[odds.booster.id] = 1;
    setText(failureCosts, formatMaterials(losses));
    const protectedMaterials = Object.fromEntries(Object.entries(selectedItem.recipe)
      .filter(([id]) => !(id in odds.failureCosts)));
    protectedRow.hidden = !Object.keys(protectedMaterials).length;
    setText(protectedCosts, formatMaterials(protectedMaterials));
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
    const odds = previewForge(player, selectedItem, booster.checked);
    const ready = odds.canCraft;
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
    renderOdds(owned, odds);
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
    if (!choices.includes(selectedItem)) selectItem(choices[0]);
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
    feedback.hidden = true;
    render();
  }

  function selectItem(item) {
    if (selectedItem !== item) {
      booster.checked = false;
      markFlash?.cancel();
    }
    selectedItem = item;
  }

  function lockDuringAttempt(locked) {
    for (const control of [slotFilter, readyFilter, ...ranks.children, ...filters.children, ...list.children]) {
      control.disabled = locked;
    }
    if (locked) {
      forge.disabled = true;
      booster.disabled = true;
      setText(state, 'Đang rèn…');
    }
  }

  function finishAttempt(restoreFocus = false) {
    clearTimeout(phaseTimer);
    const {item, result} = attempt;
    attempt = undefined;
    process.hidden = true;
    booster.checked = false;
    lockDuringAttempt(false);
    render();
    const succeeded = result.status === 'success';
    feedback.dataset.result = succeeded ? 'success' : 'failed';
    loss.hidden = succeeded;
    repeat.hidden = succeeded;
    setText(message, succeeded
      ? `Đã rèn ${item.name}. Món đồ đã vào túi.`
      : `Rèn hỏng ${item.name}. Phôi nhận thêm 1 Linh Ấn.`);
    setText(lost, formatMaterials(result.consumed));
    setText(nextChance, succeeded ? '' : `${result.nextChance}%`);
    feedback.hidden = false;
    if (!succeeded && selectedItem === item && dialog.open && !reducedMotion.matches) {
      markFlash?.cancel();
      markFlash = marks.animate([{filter:'brightness(2.5)'}, {filter:'brightness(1)'}],
        {duration:560, easing:'ease-out'});
    }
    if (restoreFocus) {
      (list.querySelector('[aria-pressed="true"]') ?? readyFilter).focus({preventScroll:true});
    }
  }

  function showForgeStep(index) {
    if (index === steps.length || reducedMotion.matches) {
      finishAttempt(dialog.open && !panel.hidden);
      return;
    }
    process.hidden = false;
    for (const [position, step] of steps.entries()) {
      step.toggleAttribute('data-complete', position < index);
      if (position === index) step.setAttribute('aria-current', 'step');
      else step.removeAttribute('aria-current');
    }
    phaseTimer = setTimeout(() => showForgeStep(index + 1), 210);
  }

  ranks.addEventListener('click', event => {
    const button = event.target.closest('[data-forge-rank]');
    if (!button || button.dataset.forgeRank === selectedRank.id) return;
    selectedRank = equipmentLadder.find(rank => rank.id === button.dataset.forgeRank);
    selectedGrade = 'all';
    selectItem(undefined);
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
    selectItem(equipmentRecipes.find(item => item.id === button.dataset.forgeSelect));
    for (const choice of list.children) choice.setAttribute('aria-pressed', String(choice === button));
    feedback.hidden = true;
    renderDetail();
  });
  booster.addEventListener('change', () => renderDetail());
  forge.addEventListener('click', () => {
    const item = selectedItem;
    if (!item || attempt || forge.disabled) return;
    feedback.hidden = true;
    const result = craftEquipment(item.id, booster.checked);
    if (!result) {
      render();
      feedback.dataset.result = 'failed';
      loss.hidden = true;
      repeat.hidden = true;
      setText(message, 'Chưa thể rèn món này.');
      feedback.hidden = false;
      return;
    }
    attempt = {item, result};
    lockDuringAttempt(true);
    showForgeStep(0);
  });
  dialog.addEventListener('close', () => {
    if (attempt && !dialog.open) finishAttempt();
  });

  renderRankFilters();

  return hero => {
    if (attempt) finishAttempt();
    if (player !== hero.player) feedback.hidden = true;
    player = hero.player;
    booster.checked = false;
    render();
  };
}
