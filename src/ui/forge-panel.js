import {
  enhancementMetalId, enhancementProtectionId, equipmentLadder, equipmentMaterials,
  equipmentSlots, forgeRecipes, getEnhancedItemStats, getEnhancementLevel, getForgeRecipe
} from '../characters/equipment.js';
import { forgeBoosters, forgeSalePrice, previewForge } from '../characters/equipment-crafting.js';
import { formatEquipmentBonuses, showItemImage } from './equipment-panel.js';
import { formatNumber, setText } from './hud.js';
import { playForgeStriking } from './forge-striking.js';

const craftMaterials = equipmentMaterials.filter(({id}) => id !== enhancementMetalId && id !== enhancementProtectionId);
const materialNames = new Map([...craftMaterials, ...forgeBoosters].map(({id, label}) => [id, label]));
const formatChance = new Intl.NumberFormat('vi-VN', {style:'percent', maximumFractionDigits:1});
const slotNames = new Map(equipmentSlots.map(({id, label}) => [id, label]));
const forgeDuration = 2400;

function normalizeSearch(value) {
  return value.toLocaleLowerCase('vi-VN').normalize('NFD')
    .replace(/\p{M}/gu, '').replaceAll('đ', 'd').replace(/[^a-z0-9]+/g, ' ').trim();
}

const recipeSearchNames = new Map(forgeRecipes.map(({id, name, slot}) =>
  [id, normalizeSearch(`${name} ${slotNames.get(slot)}`)]));

function materialIconMarkup(id) {
  const src = new URL(`../../assets/ui/forge/${id}.png`, import.meta.url).href;
  return `<img class="forge-material-icon" alt="" src="${src}" width="32" height="32">`;
}

function formatMaterials(amounts) {
  return Object.entries(amounts).map(([id, amount]) => `${formatNumber(amount)} ${materialNames.get(id)}`).join(' · ');
}

function materialSourceMarkup({label, source, available}) {
  return `<details class="forge-origin">
    <summary>${label}</summary>
    <p>${source}${available ? ' · Rừng Tuyết, bờ tây cầu gỗ' : ' · Chưa có nguồn trong game'}</p>
    ${available ? '<button type="button" data-forge-travel>Chạy tới Tuyết Lang</button>' : ''}
  </details>`;
}

export function bindForgePanel(panel, {craftEquipment, sellCraftedItem, travelToMaterial}) {
  panel.classList.add('forge-panel');
  panel.innerHTML = `
    <div class="forge-workspace">
      <div class="forge-modes" role="group" aria-label="Phương thức chế tạo">
        <button type="button" data-forge-mode="forge" aria-pressed="true"><strong>Chế phôi</strong><small>Hạ đến Thượng phẩm</small></button>
        <button type="button" data-forge-mode="refine" aria-pressed="false"><strong>Tinh luyện</strong><small>Thượng lên Cực phẩm</small></button>
      </div>
      <div class="forge-library">
        <section class="forge-recipes" aria-labelledby="forge-recipe-heading" tabindex="-1">
          <h3 id="forge-recipe-heading"></h3>
          <div class="forge-ranks" role="group" aria-label="Cấp trang bị">
            ${equipmentLadder.map(({id, label}) => `<button type="button" data-forge-rank="${id}" aria-pressed="false">${label}</button>`).join('')}
          </div>
          <div class="forge-search">
            <input type="search" data-forge-search aria-label="Tìm công thức" placeholder="Tìm công thức" autocomplete="off" spellcheck="false">
          </div>
          <div class="forge-set-filters" role="group" aria-label="Lọc theo bộ trang bị" data-forge-sets></div>
          <div class="forge-recipe-toolbar">
            <select data-forge-slot aria-label="Lọc theo ô trang bị">
              <option value="all">Tất cả ô</option>
              ${equipmentSlots.map(({id, label}) => `<option value="${id}">${label}</option>`).join('')}
            </select>
            <p class="forge-muted" data-forge-count aria-live="polite"></p>
            <button type="button" data-forge-ready aria-pressed="false">
              <span data-forge-ready-label>Chế tạo được</span> <span data-forge-ready-count></span>
            </button>
          </div>
          <div class="forge-list" role="group" aria-label="Danh sách công thức" data-forge-list></div>
          <p class="forge-muted" data-forge-empty hidden></p>
          <button class="forge-jump" type="button" data-forge-jump="plan" hidden>Xem nguyên liệu và tỷ lệ</button>
        </section>
        <details class="forge-materials">
          <summary>Kho nguyên liệu</summary>
          <dl>
            ${craftMaterials.map(material => `<div>
              <dt>${materialIconMarkup(material.id)}${materialSourceMarkup(material)}</dt>
              <dd data-equipment-material="${material.id}">0</dd>
            </div>`).join('')}
          </dl>
        </details>
      </div>
      <div class="forge-bench">
        <div class="forge-hearth">
          <figure class="forge-hearth-preview forge-item-identity" data-forge-hearth-preview hidden>
            <span class="equipment-icon-frame" aria-hidden="true">
              <img class="equipment-item-image" alt="" decoding="async" data-forge-item-image>
            </span>
            <figcaption class="forge-hearth-caption">
              <h3 id="forge-item-name" data-forge-item-name></h3>
              <p class="forge-item-quality" data-forge-item-quality></p>
            </figcaption>
          </figure>
        </div>
        <section class="forge-plan" aria-labelledby="forge-item-name" data-forge-detail tabindex="-1" hidden>
          <button class="forge-jump" type="button" data-forge-jump="recipes">Đổi công thức</button>
          <div class="forge-plan-grid">
            <div class="forge-plan-details">
              <div class="forge-required">
                <h4>Nguyên liệu cần</h4>
                <ul data-forge-required></ul>
              </div>
              <div class="forge-source" data-forge-source hidden>
                <div class="forge-source-identity">
                  <strong data-forge-source-item></strong>
                  <span data-forge-source-status></span>
                </div>
                <p class="forge-source-stats" data-forge-source-stats></p>
                <p class="forge-source-transfer" data-forge-source-transfer hidden></p>
              </div>
              <section class="forge-outcomes" aria-labelledby="forge-outcomes-heading" data-forge-outcomes hidden>
                <h4 id="forge-outcomes-heading">Phẩm khi chế tạo thành công</h4>
                <ul data-forge-outcome-list></ul>
              </section>
            </div>
            <section class="forge-odds" data-forge-odds aria-labelledby="forge-odds-heading" hidden>
              <div class="forge-odds-heading">
                <h4 id="forge-odds-heading">Tỷ lệ thành công</h4>
                <strong data-forge-chance aria-live="polite"></strong>
              </div>
              <meter min="0" max="100" value="0" data-forge-meter aria-labelledby="forge-odds-heading"></meter>
              <dl class="forge-odds-details">
                <div><dt>Tỷ lệ gốc</dt><dd data-forge-base-chance></dd></div>
              </dl>
              <label class="forge-booster">
                <input type="checkbox" data-forge-booster aria-labelledby="forge-booster-label" aria-describedby="forge-booster-summary">
                <span>
                  <strong id="forge-booster-label" data-forge-booster-name></strong>
                  <small id="forge-booster-summary"><span data-forge-booster-bonus></span> · Có <strong data-forge-booster-count></strong></small>
                </span>
              </label>
              <details class="forge-origin forge-booster-origin"><summary>Nguồn trợ rèn</summary><p>Vật phẩm trợ rèn chưa có nguồn thu thập trong game.</p></details>
              <div class="forge-risk" data-forge-risk>
                <p><strong>Mất nếu hỏng</strong> <span data-forge-failure-costs></span></p>
                <p data-forge-protected-row hidden><strong>Giữ lại</strong> <span data-forge-protected></span></p>
              </div>
            </section>
          </div>
          <div class="forge-action">
            <p class="forge-muted" data-forge-state role="status"></p>
            <button type="button" disabled data-equipment-recipe>Chế phôi</button>
          </div>
        </section>
      </div>
    </div>
    <dialog id="forge-attempt-dialog" class="forge-attempt-dialog" aria-labelledby="forge-dialog-heading">
      <div class="forge-dialog-inner">
        <header class="forge-dialog-header">
          <h2 id="forge-dialog-heading" tabindex="-1"></h2>
          <button type="button" class="forge-dialog-close" data-forge-close>Đóng</button>
        </header>
        <div class="forge-dialog-working" data-forge-working>
          <canvas class="forge-dialog-scene" data-forge-scene width="480" height="340" aria-hidden="true"></canvas>
        </div>
        <div class="forge-feedback" data-forge-feedback role="status" hidden>
          <p data-forge-message></p>
          <section class="forge-result" data-forge-result hidden aria-label="Trang bị vừa chế tạo">
            <span class="equipment-icon-frame"><img class="equipment-item-image" alt="" data-forge-result-image></span>
            <div class="forge-result-details">
              <strong data-forge-result-name></strong>
              <p data-forge-result-quality></p>
              <p data-forge-result-stats></p>
            </div>
            <div class="forge-result-actions">
              <button type="button" data-forge-collect>Thu</button>
              <button type="button" data-forge-sell>Bán</button>
            </div>
          </section>
          <p data-forge-loss hidden>Đã tiêu hao <strong data-forge-lost></strong></p>
          <p data-forge-repeat hidden>Tỷ lệ lò lần sau <strong data-forge-next-chance></strong></p>
        </div>
        <button type="button" data-forge-ack hidden>Quay lại lò</button>
      </div>
    </dialog>
  `;

  const ranks = panel.querySelector('.forge-ranks');
  const modes = panel.querySelector('.forge-modes');
  const recipes = panel.querySelector('.forge-recipes');
  const jumpToPlan = panel.querySelector('[data-forge-jump="plan"]');
  const jumpToRecipes = panel.querySelector('[data-forge-jump="recipes"]');
  const recipeHeading = panel.querySelector('#forge-recipe-heading');
  const filters = panel.querySelector('[data-forge-sets]');
  const search = panel.querySelector('[data-forge-search]');
  const slotFilter = panel.querySelector('[data-forge-slot]');
  const readyFilter = panel.querySelector('[data-forge-ready]');
  const readyLabel = readyFilter.querySelector('[data-forge-ready-label]');
  const readyCount = readyFilter.querySelector('[data-forge-ready-count]');
  const recipeCount = panel.querySelector('[data-forge-count]');
  const list = panel.querySelector('[data-forge-list]');
  const empty = panel.querySelector('[data-forge-empty]');
  const detail = panel.querySelector('[data-forge-detail]');
  const hearthPreview = panel.querySelector('[data-forge-hearth-preview]');
  const itemImage = hearthPreview.querySelector('[data-forge-item-image]');
  const name = hearthPreview.querySelector('[data-forge-item-name]');
  const quality = hearthPreview.querySelector('[data-forge-item-quality]');
  const required = detail.querySelector('[data-forge-required]');
  const source = detail.querySelector('[data-forge-source]');
  const sourceItem = source.querySelector('[data-forge-source-item]');
  const sourceStatus = source.querySelector('[data-forge-source-status]');
  const sourceStats = source.querySelector('[data-forge-source-stats]');
  const sourceTransfer = source.querySelector('[data-forge-source-transfer]');
  const outcomes = detail.querySelector('[data-forge-outcomes]');
  const outcomeList = outcomes.querySelector('[data-forge-outcome-list]');
  const outcomesHeading = outcomes.querySelector('#forge-outcomes-heading');
  const oddsPanel = detail.querySelector('[data-forge-odds]');
  const chance = detail.querySelector('[data-forge-chance]');
  const meter = detail.querySelector('[data-forge-meter]');
  const baseChance = detail.querySelector('[data-forge-base-chance]');
  const booster = detail.querySelector('[data-forge-booster]');
  const boosterName = detail.querySelector('[data-forge-booster-name]');
  const boosterCount = detail.querySelector('[data-forge-booster-count]');
  const boosterBonus = detail.querySelector('[data-forge-booster-bonus]');
  const risk = detail.querySelector('[data-forge-risk]');
  const failureCosts = detail.querySelector('[data-forge-failure-costs]');
  const protectedRow = detail.querySelector('[data-forge-protected-row]');
  const protectedCosts = detail.querySelector('[data-forge-protected]');
  const resultDialog = panel.querySelector('#forge-attempt-dialog');
  const resultHeading = resultDialog.querySelector('#forge-dialog-heading');
  const resultClose = resultDialog.querySelector('[data-forge-close]');
  const acknowledge = resultDialog.querySelector('[data-forge-ack]');
  const working = resultDialog.querySelector('[data-forge-working]');
  const scene = working.querySelector('[data-forge-scene]');
  const state = detail.querySelector('[data-forge-state]');
  const forge = detail.querySelector('[data-equipment-recipe]');
  const feedback = resultDialog.querySelector('[data-forge-feedback]');
  const message = feedback.querySelector('[data-forge-message]');
  const resultCard = feedback.querySelector('[data-forge-result]');
  const resultImage = resultCard.querySelector('[data-forge-result-image]');
  const collect = resultCard.querySelector('[data-forge-collect]');
  const sell = resultCard.querySelector('[data-forge-sell]');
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
  let awaitingResult;
  let stopStriking;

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
    else if (odds.canCraft) status.textContent = refining ? 'Có thể tinh luyện' : 'Có thể chế tạo';
    else if (refining && !odds.hasSource) status.textContent = 'Thiếu món Thượng';
    else status.textContent = 'Thiếu nguyên liệu';
    copy.append(label, status);
    button.append(frame, copy);
    return button;
  }

  function renderOdds(odds) {
    oddsPanel.hidden = odds.owned;
    if (odds.owned) return;
    setText(chance, `${odds.chance}%`);
    meter.value = odds.chance;
    oddsPanel.dataset.guaranteed = String(odds.chance === 100);
    setText(baseChance, `${odds.baseChance}%`);
    booster.checked = odds.usingBooster;
    booster.disabled = !odds.canUseBooster;
    setText(boosterName, odds.booster.label);
    setText(boosterCount, formatNumber(odds.boosterCount));
    setText(boosterBonus, `+${odds.usingBooster ? odds.boosterBonus : odds.booster.bonus} điểm %`);
    risk.hidden = odds.chance === 100;
    const losses = {...odds.failureCosts};
    if (odds.usingBooster) losses[odds.booster.id] = 1;
    setText(failureCosts, formatMaterials(losses));
    const kept = formatMaterials(odds.protectedCosts);
    const keptItems = [mode === 'refine' ? 'Món Thượng phẩm' : '', kept].filter(Boolean);
    protectedRow.hidden = keptItems.length === 0;
    setText(protectedCosts, keptItems.join(' · '));
  }

  function renderOutcomes(odds, transferLevel) {
    const refining = mode === 'refine';
    const {equipment} = player;
    const chips = odds.outcomes.map(({item, chance}) => {
      const grade = selectedRank.grades.find(grade => grade.id === item.gradeId);
      const chip = document.createElement('li');
      const label = document.createElement('strong');
      const value = document.createElement('span');
      const stats = document.createElement('span');
      chip.dataset.forgeOutcome = item.gradeId;
      chip.dataset.grade = item.gradeId;
      const owned = equipment.inventory.includes(item.id);
      chip.dataset.owned = String(owned);
      label.textContent = grade.label;
      value.dataset.forgeOutcomeChance = '';
      value.textContent = owned ? 'Đã sở hữu' : formatChance.format(chance / 100);
      const level = refining && owned ? getEnhancementLevel(equipment, item.id) : transferLevel;
      stats.className = 'forge-outcome-stats';
      stats.dataset.forgeOutcomeStats = '';
      if (refining) stats.dataset.forgeItemStats = '';
      stats.textContent = formatEquipmentBonuses(getEnhancedItemStats(equipment, item, level));
      chip.append(label, value, stats);
      return chip;
    });
    outcomes.hidden = false;
    setText(outcomesHeading, refining ? 'Kết quả khi tinh luyện thành công' : 'Phẩm khi chế tạo thành công');
    if (odds.missingChance) {
      const empty = document.createElement('li');
      setText(empty, `Không ra phẩm mới · ${formatChance.format(odds.missingChance / 100)}`);
      chips.push(empty);
    }
    outcomeList.replaceChildren(...chips);
  }

  function renderDetail() {
    detail.hidden = !selectedItem;
    hearthPreview.hidden = !selectedItem;
    jumpToPlan.hidden = !selectedItem;
    if (!selectedItem) {
      showItemImage(itemImage, null);
      delete forge.dataset.equipmentRecipe;
      forge.disabled = true;
      return;
    }

    const {equipment} = player;
    const {materials} = equipment;
    const refining = mode === 'refine';
    const odds = previewForge(player, selectedItem, {mode, useBooster:booster.checked});
    const target = refining ? selectedItem.refinedItem : selectedItem;
    if (target.gradeId) hearthPreview.dataset.grade = target.gradeId;
    else delete hearthPreview.dataset.grade;
    showItemImage(itemImage, target);
    setText(name, selectedItem.name);
    setText(quality, refining ? `${selectedRank.label} cấp · Thượng → Cực phẩm` : `${selectedRank.label} cấp`);
    source.hidden = !refining || odds.owned;
    const transferLevel = refining && odds.hasSource ? getEnhancementLevel(equipment, odds.sourceItem.id) : 0;
    if (!source.hidden) {
      source.dataset.enough = String(odds.hasSource);
      setText(sourceItem, `${odds.sourceItem.name} · Thượng phẩm`);
      setText(sourceStatus, odds.hasSource ? 'Đã có món gốc' : 'Thiếu món gốc');
      setText(sourceStats, formatEquipmentBonuses(getEnhancedItemStats(equipment, odds.sourceItem, transferLevel)));
      sourceTransfer.hidden = !transferLevel;
      if (transferLevel) setText(sourceTransfer, `Giữ cấp cường hóa +${formatNumber(transferLevel)} khi thành công`);
    }
    const ingredients = craftMaterials.filter(({id}) => odds.recipe[id]).map(material => {
      const row = document.createElement('li');
      const count = document.createElement('strong');
      const amount = odds.recipe[material.id];
      const stock = materials[material.id] ?? 0;
      row.dataset.enough = String(stock >= amount);
      row.insertAdjacentHTML('afterbegin', materialIconMarkup(material.id) + materialSourceMarkup(material));
      setText(count, `${formatNumber(stock)} / ${formatNumber(amount)}`);
      count.setAttribute('aria-label', `Có ${stock}, cần ${amount}`);
      row.append(count);
      return row;
    });
    required.replaceChildren(...ingredients);
    renderOdds(odds);
    renderOutcomes(odds, transferLevel);
    forge.dataset.equipmentRecipe = selectedItem.id;
    forge.disabled = !odds.canCraft || Boolean(awaitingResult);
    setText(forge, refining ? 'Tinh luyện lên Cực' : 'Chế phôi');
    if (odds.owned) setText(state, refining ? 'Đã sở hữu Cực phẩm.' : 'Đã sở hữu cả ba phẩm.');
    else if (odds.canCraft) setText(state, 'Đủ nguyên liệu.');
    else if (refining && !odds.hasSource) setText(state, 'Cần món Thượng phẩm cùng bộ và cùng ô.');
    else setText(state, 'Cần thêm nguyên liệu.');
  }

  function render() {
    for (const count of materialCounts) {
      setText(count, formatNumber(player.equipment.materials[count.dataset.equipmentMaterial] ?? 0));
    }
    const ranked = forgeRecipes.filter(item => item.rankId === selectedRank.id);
    const selectedSlot = slotFilter.value;
    const terms = normalizeSearch(search.value).split(' ').filter(Boolean);
    const matching = ranked.filter(item => (selectedSet === 'all' || item.setId === selectedSet)
      && (selectedSlot === 'all' || item.slot === selectedSlot)
      && terms.every(term => recipeSearchNames.get(item.id).includes(term)));
    const previews = new Map(matching.map(item => [item, previewForge(player, item, {mode})]));
    const ready = matching.filter(item => previews.get(item).canCraft);
    const choices = onlyReady ? ready : matching;
    if (!choices.includes(selectedItem)) selectItem(choices[0]);
    list.replaceChildren(...choices.map(item => createRecipeChoice(item, previews.get(item))));
    setText(recipeCount, `${formatNumber(choices.length)} công thức`);
    setText(readyCount, formatNumber(ready.length));
    setText(readyLabel, mode === 'refine' ? 'Tinh luyện được' : 'Chế tạo được');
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
    render();
  }

  function selectItem(item) {
    if (selectedItem !== item) {
      booster.checked = false;
    }
    selectedItem = item;
  }

  function lockDuringAttempt(locked) {
    const controls = [search, slotFilter, readyFilter, jumpToPlan, jumpToRecipes,
      ...ranks.children, ...modes.children, ...filters.children, ...list.children];
    for (const control of controls) {
      control.disabled = locked;
    }
    if (locked) {
      forge.disabled = true;
      booster.disabled = true;
      setText(state, mode === 'refine' ? 'Đang tinh luyện…' : 'Đang chế tạo…');
    }
  }

  async function finishAttempt() {
    const {item, options} = attempt;
    setText(resultHeading, 'Đang hoàn tất…');
    let result, error;
    try { result = await craftEquipment(item.id, options); }
    catch (failure) { error = failure.message; }
    stopStriking?.();
    stopStriking = undefined;
    attempt = undefined;
    booster.checked = false;
    lockDuringAttempt(false);
    awaitingResult = result?.item;
    render();
    const succeeded = result?.status === 'success';
    resultDialog.dataset.stage = succeeded ? 'success' : 'failed';
    setText(resultHeading, succeeded ? 'Thành phẩm' : 'Kết quả chế tạo');
    working.hidden = true;
    resultClose.hidden = false;
    acknowledge.hidden = succeeded;
    feedback.dataset.result = succeeded ? 'success' : 'failed';
    loss.hidden = succeeded || !result;
    repeat.hidden = succeeded || !result;
    resultCard.hidden = !succeeded;
    if (succeeded) {
      const crafted = result.item;
      setText(message, options.mode === 'refine' ? 'Đã tinh luyện' : 'Đã chế tạo');
      feedback.dataset.grade = crafted.gradeId;
      resultDialog.dataset.grade = crafted.gradeId;
      showItemImage(resultImage, crafted);
      setText(resultCard.querySelector('[data-forge-result-name]'), crafted.name);
      setText(resultCard.querySelector('[data-forge-result-quality]'), crafted.qualityLabel);
      setText(resultCard.querySelector('[data-forge-result-stats]'),
        formatEquipmentBonuses(getEnhancedItemStats(player.equipment, crafted)));
      setText(sell, `Bán · ${formatNumber(forgeSalePrice(crafted))} Linh Thạch`);
    } else {
      const verb = options.mode === 'refine' ? 'Tinh luyện' : 'Chế tạo';
      setText(message, error ?? (!result ? `Chưa thể chế tạo ${item.name}.` :
        result.reason === 'no-new-grade' ? 'Lò chưa tạo được phẩm mới.' : `${verb} hỏng ${item.name}.`));
      delete feedback.dataset.grade;
      delete resultDialog.dataset.grade;
    }
    setText(lost, result ? formatMaterials(result.consumed) : '');
    setText(nextChance, !result || succeeded ? '' : `${result.nextChance}%`);
    feedback.hidden = false;
    if (resultDialog.open) (succeeded ? collect : acknowledge).focus({preventScroll:true});
  }

  function showSection(section) {
    section.focus({preventScroll:true});
    section.scrollIntoView({block:'start', inline:'nearest', behavior:reducedMotion.matches ? 'instant' : 'smooth'});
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
    updateFilters();
  });
  filters.addEventListener('click', event => {
    const filter = event.target.closest('[data-forge-set]');
    if (!filter || filter.dataset.forgeSet === selectedSet) return;
    selectedSet = filter.dataset.forgeSet;
    updateFilters();
  });
  search.addEventListener('input', updateFilters);
  slotFilter.addEventListener('change', updateFilters);
  jumpToPlan.addEventListener('click', () => showSection(detail));
  jumpToRecipes.addEventListener('click', () => showSection(recipes));
  readyFilter.addEventListener('click', () => {
    onlyReady = !onlyReady;
    updateFilters();
  });
  list.addEventListener('click', event => {
    const button = event.target.closest('[data-forge-select]');
    if (!button) return;
    selectItem(getForgeRecipe(button.dataset.forgeSelect));
    for (const choice of list.children) choice.setAttribute('aria-pressed', String(choice === button));
    renderDetail();
  });
  booster.addEventListener('change', () => renderDetail());
  forge.addEventListener('click', () => {
    const item = selectedItem;
    if (!item || attempt || awaitingResult || forge.disabled) return;
    feedback.hidden = true;
    attempt = {item, options:{mode, useBooster:booster.checked}};
    lockDuringAttempt(true);
    delete resultDialog.dataset.grade;
    resultDialog.dataset.stage = 'working';
    setText(resultHeading, mode === 'refine' ? 'Đang tinh luyện' : 'Đang chế tạo');
    working.hidden = false;
    resultClose.hidden = true;
    acknowledge.hidden = true;
    resultDialog.showModal();
    resultHeading.focus({preventScroll:true});
    stopStriking = playForgeStriking(scene, forgeDuration, reducedMotion.matches);
    setTimeout(() => { void finishAttempt(); }, forgeDuration);
  });

  function settle(text) {
    awaitingResult = undefined;
    resultCard.hidden = true;
    setText(message, text);
    render();
    setText(state, text);
    resultDialog.close();
    if (dialog.open && !panel.hidden) (forge.disabled ? readyFilter : forge).focus({preventScroll:true});
  }

  function dismissResult() {
    if (attempt || sell.disabled) return;
    if (awaitingResult) settle(`Đã thu ${awaitingResult.name} vào túi.`);
    else resultDialog.close();
  }

  collect.addEventListener('click', dismissResult);
  resultClose.addEventListener('click', dismissResult);
  acknowledge.addEventListener('click', dismissResult);
  resultDialog.addEventListener('cancel', event => {
    event.preventDefault();
    dismissResult();
  });
  sell.addEventListener('click', async () => {
    if (!awaitingResult || sell.disabled) return;
    collect.disabled = sell.disabled = resultClose.disabled = true;
    try {
      const result = await sellCraftedItem(awaitingResult.id);
      if (result) settle(`Đã bán ${result.item.name} · Nhận ${formatNumber(result.price)} Linh Thạch.`);
      else setText(message, 'Chưa thể bán món này.');
    } catch (error) {
      setText(message, error.message);
    } finally {
      collect.disabled = sell.disabled = resultClose.disabled = false;
    }
  });
  dialog.addEventListener('close', () => {
    if (!dialog.open && resultDialog.open) resultDialog.close();
  });
  panel.addEventListener('click', async event => {
    const button = event.target.closest('[data-forge-travel]');
    if (!button || attempt || sell.disabled) return;
    button.disabled = true;
    try { await travelToMaterial(); }
    finally { button.disabled = false; }
  });

  renderRankFilters();

  return hero => {
    if (player !== hero.player) {
      feedback.hidden = true;
      awaitingResult = undefined;
    }
    player = hero.player;
    booster.checked = false;
    render();
    if (attempt) lockDuringAttempt(true);
    if (attempt || awaitingResult) queueMicrotask(() => {
      if (dialog.open && !panel.hidden && !resultDialog.open) resultDialog.showModal();
    });
  };
}
