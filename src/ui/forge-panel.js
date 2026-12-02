import { equipmentLadder, equipmentMaterials, equipmentSlots, forgeRecipes, getForgeRecipe } from '../characters/equipment.js';
import { forgeBoosters, previewForge } from '../characters/equipment-crafting.js';
import { formatEquipmentBonuses, showItemImage } from './equipment-panel.js';
import { formatNumber, setText } from './hud.js';

const materialNames = new Map([...equipmentMaterials, ...forgeBoosters].map(({id, label}) => [id, label]));
const formatChance = new Intl.NumberFormat('vi-VN', {style:'percent', maximumFractionDigits:1});

function materialIconMarkup(id) {
  const src = new URL(`../../assets/ui/forge/${id}.png`, import.meta.url).href;
  return `<img class="forge-material-icon" alt="" src="${src}" width="32" height="32">`;
}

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
    <div class="forge-modes" role="group" aria-label="Phương thức rèn">
      <button type="button" data-forge-mode="forge" aria-pressed="true"><strong>Rèn phôi</strong><small>Hạ đến Thượng phẩm</small></button>
      <button type="button" data-forge-mode="refine" aria-pressed="false"><strong>Tinh luyện</strong><small>Thượng lên Cực phẩm</small></button>
    </div>
    <div class="forge-workspace">
      <section class="forge-recipes" aria-labelledby="forge-recipe-heading">
        <h3 id="forge-recipe-heading"></h3>
        <div class="forge-set-filters" role="group" aria-label="Lọc theo bộ trang bị" data-forge-sets></div>
        <div class="forge-recipe-toolbar">
          <select data-forge-slot aria-label="Lọc theo ô trang bị">
            <option value="all">Tất cả ô</option>
            ${equipmentSlots.map(({id, label}) => `<option value="${id}">${label}</option>`).join('')}
          </select>
          <p class="forge-muted" data-forge-count aria-live="polite"></p>
          <button type="button" data-forge-ready aria-pressed="false">
            <span data-forge-ready-label>Rèn được</span> <span data-forge-ready-count></span>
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
        <div class="forge-source" data-forge-source hidden>
          <strong data-forge-source-item></strong>
          <span data-forge-source-status></span>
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
        <section class="forge-outcomes" aria-labelledby="forge-outcomes-heading" data-forge-outcomes hidden>
          <h4 id="forge-outcomes-heading">Phẩm khi rèn thành công</h4>
          <ul data-forge-outcome-list></ul>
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
      <p data-forge-repeat hidden>Lần sau, chưa dùng trợ rèn <strong data-forge-next-chance></strong></p>
    </div>
    <section class="forge-materials" aria-labelledby="forge-material-heading">
      <h3 id="forge-material-heading">Kho nguyên liệu</h3>
      <dl>
        ${equipmentMaterials.map(({id, label, source, available}) => `<div>
          <dt>${materialIconMarkup(id)}${label}</dt>
          <dd data-equipment-material="${id}">0</dd>
          <dd class="forge-material-source">${source}${available ? '' : ' · Sắp có'}</dd>
        </div>`).join('')}
      </dl>
    </section>
  `;

  const ranks = panel.querySelector('.forge-ranks');
  const modes = panel.querySelector('.forge-modes');
  const recipeHeading = panel.querySelector('#forge-recipe-heading');
  const filters = panel.querySelector('[data-forge-sets]');
  const slotFilter = panel.querySelector('[data-forge-slot]');
  const readyFilter = panel.querySelector('[data-forge-ready]');
  const readyLabel = readyFilter.querySelector('[data-forge-ready-label]');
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
  const source = detail.querySelector('[data-forge-source]');
  const sourceItem = source.querySelector('[data-forge-source-item]');
  const sourceStatus = source.querySelector('[data-forge-source-status]');
  const outcomes = detail.querySelector('[data-forge-outcomes]');
  const outcomeList = outcomes.querySelector('[data-forge-outcome-list]');
  const outcomesHeading = outcomes.querySelector('#forge-outcomes-heading');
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
  let mode = 'forge';
  let selectedSet = 'all';
  let onlyReady = false;
  let selectedItem;
  let attempt;
  let phaseTimer;
  let markFlash;

  function renderRankFilters() {
    for (const rank of ranks.querySelectorAll('button')) {
      rank.setAttribute('aria-pressed', String(rank.dataset.forgeRank === selectedRank.id));
    }
    const sets = new Map(forgeRecipes.filter(recipe => recipe.rankId === selectedRank.id)
      .map(recipe => [recipe.setId, recipe.setLabel]));
    filters.hidden = sets.size === 0;
    filters.innerHTML = [['all', 'Mọi bộ'], ...sets].map(([id, label]) =>
      `<button type="button" data-forge-set="${id}" aria-pressed="${id === selectedSet}">${label}</button>`).join('');
    setText(recipeHeading, `Công thức ${selectedRank.label} cấp`);
  }

  function createRecipeChoice(recipe, odds) {
    const button = document.createElement('button');
    const frame = document.createElement('span');
    const image = document.createElement('img');
    const copy = document.createElement('span');
    const label = document.createElement('strong');
    const status = document.createElement('small');
    const refining = mode === 'refine';

    button.className = 'forge-choice';
    button.type = 'button';
    button.dataset.forgeSelect = recipe.id;
    button.dataset.owned = String(odds.owned);
    button.dataset.ready = String(odds.canCraft);
    button.setAttribute('aria-pressed', String(recipe.id === selectedItem?.id));
    frame.className = 'equipment-icon-frame';
    frame.setAttribute('aria-hidden', 'true');
    image.className = 'equipment-item-image';
    image.alt = '';
    image.decoding = 'async';
    showItemImage(image, refining ? recipe.refinedItem : recipe);
    frame.append(image);
    label.textContent = recipe.name;
    if (odds.owned) status.textContent = refining ? 'Đã có Cực phẩm' : 'Đủ 3 phẩm';
    else if (odds.canCraft) status.textContent = refining ? 'Có thể tinh luyện' : 'Có thể rèn';
    else if (refining && !odds.hasSource) status.textContent = 'Thiếu món Thượng';
    else status.textContent = 'Thiếu nguyên liệu';
    copy.append(label, status);
    button.append(frame, copy);
    return button;
  }

  function renderOdds(odds) {
    oddsPanel.hidden = odds.owned;
    if (odds.owned) return;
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
    const kept = formatMaterials(odds.protectedCosts);
    const keptItems = [mode === 'refine' ? 'Món Thượng phẩm' : '', kept].filter(Boolean);
    protectedRow.hidden = keptItems.length === 0;
    setText(protectedCosts, keptItems.join(' · '));
  }

  function renderOutcomes(odds) {
    const refining = mode === 'refine';
    const variants = refining ? [selectedItem.refinedItem] : selectedItem.outcomes;
    const chances = new Map(odds.outcomes.map(({item, chance}) => [item.id, chance]));
    const chips = variants.map(item => {
      const grade = selectedRank.grades.find(grade => grade.id === item.gradeId);
      const itemChance = chances.get(item.id) ?? 0;
      const chip = document.createElement('li');
      const label = document.createElement('strong');
      const value = document.createElement('span');
      chip.dataset.forgeOutcome = item.gradeId;
      chip.dataset.grade = item.gradeId;
      const owned = player.equipment.inventory.includes(item.id);
      chip.dataset.owned = String(owned);
      label.textContent = grade.label;
      value.dataset.forgeOutcomeChance = '';
      value.textContent = owned ? 'Đã sở hữu' : formatChance.format(itemChance / 100);
      chip.title = formatEquipmentBonuses(item.stats);
      chip.append(label, value);
      return chip;
    });
    outcomes.hidden = false;
    setText(outcomesHeading, refining ? 'Kết quả khi tinh luyện thành công' : 'Phẩm khi rèn thành công');
    outcomeList.replaceChildren(...chips);
  }

  function renderDetail() {
    detail.hidden = !selectedItem;
    if (!selectedItem) {
      delete forge.dataset.equipmentRecipe;
      forge.disabled = true;
      return;
    }

    const {materials} = player.equipment;
    const refining = mode === 'refine';
    const odds = previewForge(player, selectedItem, {mode, useBooster:booster.checked});
    const target = refining ? selectedItem.refinedItem : selectedItem;
    showItemImage(itemImage, target);
    setText(name, selectedItem.name);
    setText(quality, refining ? `${selectedRank.label} cấp · Thượng → Cực phẩm` : `${selectedRank.label} cấp`);
    itemStats.hidden = !refining;
    if (refining) setText(itemStats, formatEquipmentBonuses(target.stats));
    source.hidden = !refining || odds.owned;
    if (!source.hidden) {
      source.dataset.enough = String(odds.hasSource);
      setText(sourceItem, `${selectedItem.sourceItem.name} · Thượng phẩm`);
      setText(sourceStatus, odds.hasSource ? 'Đã có món gốc' : 'Thiếu món gốc');
    }
    const ingredients = equipmentMaterials.filter(({id}) => odds.recipe[id]).map(material => {
      const row = document.createElement('li');
      const label = document.createElement('span');
      const origin = document.createElement('small');
      const count = document.createElement('strong');
      const amount = odds.recipe[material.id];
      const stock = materials[material.id] ?? 0;
      row.dataset.enough = String(stock >= amount);
      row.insertAdjacentHTML('afterbegin', materialIconMarkup(material.id));
      setText(label, material.label);
      setText(origin, material.source + (material.available ? '' : ' · Sắp có'));
      setText(count, `${formatNumber(stock)} / ${formatNumber(amount)}`);
      count.setAttribute('aria-label', `Có ${stock}, cần ${amount}`);
      row.append(label, count, origin);
      return row;
    });
    required.replaceChildren(...ingredients);
    renderOdds(odds);
    renderOutcomes(odds);
    forge.dataset.equipmentRecipe = selectedItem.id;
    forge.disabled = !odds.canCraft;
    setText(forge, refining ? 'Tinh luyện lên Cực' : 'Rèn phôi');
    if (odds.owned) setText(state, refining ? 'Đã sở hữu Cực phẩm.' : 'Đã sở hữu cả ba phẩm rèn.');
    else if (odds.canCraft) setText(state, 'Đủ nguyên liệu.');
    else if (refining && !odds.hasSource) setText(state, 'Cần món Thượng phẩm cùng bộ và cùng ô.');
    else setText(state, 'Thu thập đủ nguyên liệu để rèn.');
  }

  function render() {
    for (const count of materialCounts) {
      setText(count, formatNumber(player.equipment.materials[count.dataset.equipmentMaterial] ?? 0));
    }
    const ranked = forgeRecipes.filter(item => item.rankId === selectedRank.id);
    const selectedSlot = slotFilter.value;
    const matching = ranked.filter(item => (selectedSet === 'all' || item.setId === selectedSet)
      && (selectedSlot === 'all' || item.slot === selectedSlot));
    const previews = new Map(matching.map(item => [item, previewForge(player, item, {mode})]));
    const ready = matching.filter(item => previews.get(item).canCraft);
    const choices = onlyReady ? ready : matching;
    if (!choices.includes(selectedItem)) selectItem(choices[0]);
    list.replaceChildren(...choices.map(item => createRecipeChoice(item, previews.get(item))));
    setText(recipeCount, `${formatNumber(choices.length)} công thức`);
    setText(readyCount, formatNumber(ready.length));
    setText(readyLabel, mode === 'refine' ? 'Tinh luyện được' : 'Rèn được');
    readyFilter.setAttribute('aria-pressed', String(onlyReady));
    empty.hidden = choices.length > 0;
    if (!choices.length) {
      let message = `Chưa có công thức ${selectedRank.label} cấp.`;
      if (matching.length) message = mode === 'refine'
        ? 'Chưa có món nào đủ điều kiện tinh luyện.' : 'Chưa có món nào đủ nguyên liệu trong bộ lọc này.';
      else if (ranked.length) message = 'Chưa có công thức phù hợp với bộ lọc này.';
      setText(empty, message);
    }
    for (const filter of filters.querySelectorAll('button')) {
      filter.setAttribute('aria-pressed', String(filter.dataset.forgeSet === selectedSet));
    }
    for (const button of modes.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.dataset.forgeMode === mode));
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
    for (const control of [slotFilter, readyFilter, ...ranks.children, ...modes.children, ...filters.children, ...list.children]) {
      control.disabled = locked;
    }
    if (locked) {
      forge.disabled = true;
      booster.disabled = true;
      setText(state, mode === 'refine' ? 'Đang tinh luyện…' : 'Đang rèn…');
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
    if (succeeded) {
      const verb = mode === 'refine' ? 'Đã tinh luyện' : 'Đã rèn';
      setText(message, `${verb} ${result.item.name} · ${result.item.qualityLabel}.`);
      feedback.dataset.grade = result.item.gradeId;
    } else {
      const verb = mode === 'refine' ? 'Tinh luyện hỏng' : 'Rèn hỏng';
      setText(message, `${verb} ${item.name}. Phôi nhận thêm 1 Linh Ấn.`);
      delete feedback.dataset.grade;
    }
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
    selectedSet = 'all';
    selectItem(undefined);
    renderRankFilters();
    updateFilters();
  });
  modes.addEventListener('click', event => {
    const button = event.target.closest('[data-forge-mode]');
    if (!button || mode === button.dataset.forgeMode) return;
    mode = button.dataset.forgeMode;
    booster.checked = false;
    markFlash?.cancel();
    updateFilters();
  });
  filters.addEventListener('click', event => {
    const filter = event.target.closest('[data-forge-set]');
    if (!filter || filter.dataset.forgeSet === selectedSet) return;
    selectedSet = filter.dataset.forgeSet;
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
    selectItem(getForgeRecipe(button.dataset.forgeSelect));
    for (const choice of list.children) choice.setAttribute('aria-pressed', String(choice === button));
    feedback.hidden = true;
    renderDetail();
  });
  booster.addEventListener('change', () => renderDetail());
  forge.addEventListener('click', () => {
    const item = selectedItem;
    if (!item || attempt || forge.disabled) return;
    feedback.hidden = true;
    const result = craftEquipment(item.id, {mode, useBooster:booster.checked});
    if (!result) {
      render();
      feedback.dataset.result = 'failed';
      delete feedback.dataset.grade;
      loss.hidden = true;
      repeat.hidden = true;
      setText(message, mode === 'refine' ? 'Chưa thể tinh luyện món này.' : 'Chưa thể rèn món này.');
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
