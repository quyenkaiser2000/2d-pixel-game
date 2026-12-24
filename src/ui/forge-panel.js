import {gradeMaterial} from './material-grade.js';
import {inspect,pinButton} from './material-guide.js';
import {cultivationTiers} from '../characters/cultivation-tiers.js';
import {equippedHuntLook} from '../characters/hunt-cosmetics.js';
import {
  enhancementMetalId, enhancementProtectionId, refinementMaterialId, equipmentLadder, equipmentMaterials,
  bagCapacity, equipmentSlots, forgeRecipes, getEnhancedItemStats, getEnhancementLevel, getForgeRecipe
} from '../characters/equipment.js';
import { furBonus, forgeBoosters, forgeSalePrice, materialStock, previewForge } from '../characters/equipment-crafting.js';
import {alchemyMaterials, alchemyMaterialSources, elementCores} from '../characters/alchemy.js';
import { formatEquipmentBonuses, showItemImage } from './equipment-panel.js';
import { formatNumber, setText } from './hud.js';
import { playForgeStriking } from './forge-striking.js';
import {playCombatCue} from '../effects/combat-sound.js';
import {materialIconUrl} from './loot-icons.js';

const recipeMaterials=new Set(forgeRecipes.flatMap(({recipe})=>Object.keys(recipe)));
const craftMaterials = [
  ...equipmentMaterials.filter(({id}) =>
    id!==enhancementMetalId && id!==enhancementProtectionId && (recipeMaterials.has(id) || id===refinementMaterialId)),
  // Tinh của năm hành để ở kho Đan Phòng nhưng bộ Hỗn Nguyên cũng cần.
  ...Object.values(elementCores).map(id=>({id:'alchemy:'+id,label:alchemyMaterials[id],source:alchemyMaterialSources[id],available:true}))
];
const materialNames = new Map([...craftMaterials, ...forgeBoosters].map(({id, label}) => [id, label]));
materialNames.set('tuyet-vi-mao','Tuyết Vĩ Mao');
materialNames.set('bang-tam-ti','Băng Tàm Ti');
const formatChance = new Intl.NumberFormat('vi-VN', {style:'percent', maximumFractionDigits:1});
const tierNames = new Map(cultivationTiers.map(({id, label}) => [id, label]));
const slotNames = new Map(equipmentSlots.map(({id, label}) => [id, label]));
const forgeDuration = 2400;
const gradeRank = new Map(equipmentLadder.flatMap(({grades}) => grades.map(({id}, index) => [id, index])));
const gradeOrder = item => gradeRank.get(item.gradeId) ?? 0;

function normalizeSearch(value) {
  return value.toLocaleLowerCase('vi-VN').normalize('NFD')
    .replace(/\p{M}/gu, '').replaceAll('đ', 'd').replace(/[^a-z0-9]+/g, ' ').trim();
}

const recipeSearchNames = new Map(forgeRecipes.map(({id, name, slot}) =>
  [id, normalizeSearch(`${name} ${slotNames.get(slot)}`)]));

function materialIconMarkup(id) {
  const src=materialIconUrl(id);
  return `<img class="forge-material-icon" alt="" src="${src}" width="32" height="32">`;
}

function formatMaterials(amounts) {
  return Object.entries(amounts).map(([id, amount]) => `${formatNumber(amount)} ${materialNames.get(id)}`).join(' · ');
}

function materialSourceMarkup({label, source, available}) {
  return `<details class="forge-origin">
    <summary>${label}</summary>
    <p>${source}${available ? '' : ' · Chưa có nguồn thu thập'}</p>
    ${available && source.startsWith('Tuyết Lang') ? '<button type="button" data-forge-travel>Chạy tới Tuyết Lang</button>' : ''}
  </details>`;
}

export function bindForgePanel(panel, {craftEquipment, sellCraftedItem, travelToMaterial, collectCraftedItems}) {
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
              <div data-snow-aids>
                <label class="forge-booster">
                  <input type="checkbox" data-forge-fur>
                  <span><strong data-aid="tuyet-vi-mao">Tuyết Vĩ Mao</strong> · Có <b data-fur-count></b>
                    <small>+${furBonus} điểm % · Tốn 1 mỗi lần chế</small></span>
                </label>
                <label class="forge-booster">
                  <input type="checkbox" data-forge-silk>
                  <span><strong data-aid="bang-tam-ti">Băng Tàm Ti</strong> · Có <b data-silk-count></b>
                    <small>Giữ nguyên liệu gốc · Chỉ tốn 1 khi hỏng</small></span>
                </label>
              </div>
              <details class="forge-origin forge-booster-origin"><summary>Nguồn trợ rèn</summary><p>Tuyết Vĩ Mao từ Bạch Vĩ Thử, Băng Tàm Ti từ Băng Tàm ở Rừng Tuyết. Vật phẩm trợ rèn theo phẩm kiếm từ hướng dẫn, săn thủ lĩnh và bí cảnh. Xem bảng đồ rơi trong mục Thưởng săn quái.</p></details>
              <div class="forge-risk" data-forge-risk>
                <p><strong>Mất nếu hỏng</strong> <span data-forge-failure-costs></span></p>
                <p data-forge-protected-row hidden><strong>Giữ lại</strong> <span data-forge-protected></span></p>
              </div>
            </section>
          </div>
          <div class="forge-action">
            <p class="forge-muted" data-forge-state role="status"></p>
            <div class="forge-quantity" data-forge-quantity hidden>
              <span id="forge-quantity-label">Số lần chế</span>
              <button type="button" data-forge-qty="-1" aria-label="Giảm số lần">−</button>
              <input type="number" inputmode="numeric" min="1" value="1" data-forge-batch-count aria-labelledby="forge-quantity-label">
              <button type="button" data-forge-qty="1" aria-label="Tăng số lần">+</button>
              <button type="button" data-forge-qty-max>Tối đa <strong data-forge-max></strong></button>
            </div>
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
          <button type="button" class="forge-skip" data-forge-skip>Bỏ qua hoạt ảnh</button>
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
          <section class="forge-batch" data-forge-batch hidden aria-label="Kết quả chế nhiều lần">
            <p class="forge-batch-summary" data-forge-batch-summary></p>
            <ul class="forge-batch-list" data-forge-batch-list></ul>
            <div class="forge-result-actions">
              <button type="button" data-forge-batch-collect>Thu tất cả</button>
            </div>
          </section>
          <p data-forge-loss hidden>Đã tiêu hao <strong data-forge-lost></strong></p>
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
  for(const cell of panel.querySelectorAll('[data-equipment-material]'))gradeMaterial(cell.previousElementSibling,cell.dataset.equipmentMaterial,'row');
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
  const snow = detail.querySelector('[data-snow-aids]');
  const fur = snow.querySelector('[data-forge-fur]');
  const silk = snow.querySelector('[data-forge-silk]');
  for (const label of snow.querySelectorAll('[data-aid]')) {
    gradeMaterial(label,label.dataset.aid);
    label.insertAdjacentHTML('afterbegin',materialIconMarkup(label.dataset.aid));
  }
  const forgeOptions = () => ({mode, useBooster:booster.checked, useFur:fur.checked, useSilk:silk.checked});
  const boosterName = detail.querySelector('[data-forge-booster-name]');
  const boosterCount = detail.querySelector('[data-forge-booster-count]');
  const boosterBonus = detail.querySelector('[data-forge-booster-bonus]');
  const quantity = detail.querySelector('[data-forge-quantity]');
  const countInput = quantity.querySelector('[data-forge-batch-count]');
  const maxButton = quantity.querySelector('[data-forge-qty-max]');
  const maxLabel = quantity.querySelector('[data-forge-max]');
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
  const skip = resultDialog.querySelector('[data-forge-skip]');
  const batch = resultDialog.querySelector('[data-forge-batch]');
  const batchSummary = batch.querySelector('[data-forge-batch-summary]');
  const batchList = batch.querySelector('[data-forge-batch-list]');
  const batchCollect = batch.querySelector('[data-forge-batch-collect]');
  const feedback = resultDialog.querySelector('[data-forge-feedback]');
  const message = feedback.querySelector('[data-forge-message]');
  const resultCard = feedback.querySelector('[data-forge-result]');
  const resultImage = resultCard.querySelector('[data-forge-result-image]');
  const collect = resultCard.querySelector('[data-forge-collect]');
  const sell = resultCard.querySelector('[data-forge-sell]');
  const loss = feedback.querySelector('[data-forge-loss]');
  const lost = feedback.querySelector('[data-forge-lost]');
  const materialCounts = Array.from(panel.querySelectorAll('[data-equipment-material]'));
  const dialog = panel.closest('dialog');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const stackedLayout = matchMedia('(max-width: 760px)');
  let player;
  let selectedRank = equipmentLadder[0];
  let mode = 'forge';
  let selectedSet = 'all';
  let onlyReady = false;
  let selectedItem;
  let attempt;
  let awaitingResult;
  let awaitingBatch;
  let stopStriking;
  let attemptTimer;
  let batchCount = 1;
  let maxBatch = 1;
  let batchBusy = false;
  const holding = () => Boolean(awaitingResult || awaitingBatch?.length);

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
    if (odds.canCraft) status.textContent = refining ? 'Có thể tinh luyện' : 'Có thể chế tạo';
    else if (!odds.tierReady) status.textContent = 'Cần ' + tierNames.get(recipe.minimumTier);
    else if (odds.bagFull) status.textContent = 'Túi đã đầy';
    else if (refining && !odds.hasSource) status.textContent = 'Thiếu món Thượng';
    else status.textContent = 'Thiếu nguyên liệu';
    copy.append(label, status);
    button.append(frame, copy);
    return button;
  }

  function renderOdds(odds) {
    oddsPanel.hidden = false;
    setText(chance, `${odds.chance}%`);
    meter.value = odds.chance;
    oddsPanel.dataset.guaranteed = String(odds.chance === 100);
    setText(baseChance, `${odds.baseChance}%`);
    booster.checked = odds.usingBooster;
    booster.dataset.applied = String(odds.usingBooster);
    booster.disabled = !odds.canUseBooster;
    gradeMaterial(boosterName,odds.booster.id);
    setText(boosterName, odds.booster.label);
    setText(boosterCount, formatNumber(odds.boosterCount));
    setText(boosterBonus, `+${odds.usingBooster ? odds.boosterBonus : odds.booster.bonus} điểm %`);
    snow.hidden = mode === 'refine';
    fur.checked = odds.usingFur;
    silk.checked = odds.usingSilk;
    fur.disabled = !odds.canUseFur;
    silk.disabled = !odds.canUseSilk;
    setText(snow.querySelector('[data-fur-count]'),formatNumber(odds.furCount));
    setText(snow.querySelector('[data-silk-count]'),formatNumber(odds.silkCount));
    risk.hidden = odds.chance === 100;
    const losses = {...odds.failureCosts};
    if (odds.usingFur) losses['tuyet-vi-mao'] = 1;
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
      label.textContent = grade.label;
      value.dataset.forgeOutcomeChance = '';
      value.textContent = formatChance.format(chance / 100);
      const level = transferLevel;
      stats.className = 'forge-outcome-stats';
      stats.dataset.forgeOutcomeStats = '';
      if (refining) stats.dataset.forgeItemStats = '';
      stats.textContent = formatEquipmentBonuses(getEnhancedItemStats(equipment, item, level));
      chip.append(label, value, stats);
      return chip;
    });
    outcomes.hidden = false;
    setText(outcomesHeading, refining ? 'Kết quả khi tinh luyện thành công' : 'Phẩm khi chế tạo thành công');
    outcomeList.replaceChildren(...chips);
  }

  function renderDetail() {
    hearthPreview.toggleAttribute('data-spirit-hammer',Boolean(equippedHuntLook(player,'forge')));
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
    const odds = previewForge(player, selectedItem, forgeOptions());
    const target = refining ? selectedItem.refinedItem : selectedItem;
    if (target.gradeId) hearthPreview.dataset.grade = target.gradeId;
    else delete hearthPreview.dataset.grade;
    showItemImage(itemImage, target);
    setText(name, selectedItem.name);
    setText(quality, !odds.tierReady ? 'Chưa đủ cảnh giới' : refining ? `${selectedRank.label} cấp · Thượng → Cực phẩm` : `${selectedRank.label} cấp`);
    source.hidden = !refining;
    const transferLevel = refining && odds.hasSource ? getEnhancementLevel(equipment, odds.sourceItem.id) : 0;
    if (!source.hidden) {
      source.dataset.enough = String(odds.hasSource);
      setText(sourceItem, `${selectedItem.sourceItem.name} · Thượng phẩm`);
      setText(sourceStatus, odds.hasSource ? 'Đã có món gốc' : 'Thiếu món gốc');
      setText(sourceStats, formatEquipmentBonuses(getEnhancedItemStats(equipment, odds.sourceItem ?? selectedItem.sourceItem, transferLevel)));
      sourceTransfer.hidden = !transferLevel;
      if (transferLevel) setText(sourceTransfer, `Giữ cấp cường hóa +${formatNumber(transferLevel)} khi thành công`);
    }
    const ingredients = craftMaterials.filter(({id}) => odds.recipe[id]).map(material => {
      const row = document.createElement('li');
      const count = document.createElement('strong');
      const amount = odds.recipe[material.id];
      const stock = materialStock(player, material.id);
      row.dataset.enough = String(stock >= amount);
      row.insertAdjacentHTML('afterbegin', materialIconMarkup(material.id) + materialSourceMarkup(material));
      setText(count, `${formatNumber(stock)} / ${formatNumber(amount)}`);
      count.setAttribute('aria-label', `Có ${stock}, cần ${amount}`);
      inspect(row,material.id);
      row.append(count);
      return row;
    });
    pinButton(required.previousElementSibling,{page:'craft',id:selectedItem.id,mode,
      name:(mode==='refine'?'Tinh luyện · ':'')+selectedItem.name,costs:odds.recipe});
    required.replaceChildren(...ingredients);
    renderOdds(odds);
    renderOutcomes(odds, transferLevel);
    maxBatch = Math.max(1, odds.maxBatch);
    batchCount = Math.max(1, Math.min(batchCount, maxBatch));
    quantity.hidden = !odds.canCraft || odds.maxBatch < 2;
    if (!quantity.hidden) {
      countInput.max = String(maxBatch);
      countInput.value = String(batchCount);
      setText(maxLabel, formatNumber(maxBatch));
    }
    forge.dataset.equipmentRecipe = selectedItem.id;
    forge.disabled = !odds.canCraft || holding();
    const forgeLabel = refining ? 'Tinh luyện lên Cực' : 'Chế phôi';
    setText(forge, batchCount > 1 && !quantity.hidden ? `${forgeLabel} ×${formatNumber(batchCount)}` : forgeLabel);
    if (odds.canCraft) setText(state, `Đủ nguyên liệu. Túi: ${equipment.inventory.length}/${bagCapacity(equipment)} ô.`);
    else if (!odds.tierReady) setText(state, 'Yêu cầu ' + tierNames.get(selectedItem.minimumTier) + ' trở lên.');
    else if (odds.bagFull) setText(state, `Túi đồ đã đầy (${equipment.inventory.length}/${bagCapacity(equipment)}). Phân rã món cũ hoặc mua thêm ô túi.`);
    else if (refining && !odds.hasSource) setText(state, 'Cần món Thượng phẩm cùng bộ và cùng ô.');
    else setText(state, 'Cần thêm nguyên liệu.');
  }

  function render() {
    for (const count of materialCounts) {
      setText(count, formatNumber(materialStock(player, count.dataset.equipmentMaterial)));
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
      booster.checked = fur.checked = silk.checked = false;
      batchCount = 1;
    }
    selectedItem = item;
  }

  function lockDuringAttempt(locked) {
    const controls = [search, slotFilter, readyFilter, jumpToPlan, jumpToRecipes, countInput, ...quantity.querySelectorAll('button'),
      ...ranks.children, ...modes.children, ...filters.children, ...list.children];
    for (const control of controls) {
      control.disabled = locked;
    }
    if (locked) {
      forge.disabled = true;
      booster.disabled = fur.disabled = silk.disabled = true;
      setText(state, mode === 'refine' ? 'Đang tinh luyện…' : 'Đang chế tạo…');
    }
  }

  function renderBatchResult(result, options) {
    const verb = options.mode === 'refine' ? 'tinh luyện' : 'chế';
    const parts = [`${formatNumber(result.succeeded)} thành công`];
    if (result.failed) parts.push(`${formatNumber(result.failed)} hỏng`);
    const stops = {bag:'Dừng sớm vì túi đồ đã đầy.', materials:'Dừng sớm vì hết nguyên liệu.', booster:'Dừng sớm vì hết vật phẩm trợ rèn.'};
    setText(message, `Đã ${verb} ${formatNumber(result.attempts)} lần`);
    setText(batchSummary, [parts.join(' · '), stops[result.stopped]].filter(Boolean).join('. '));
    batchList.replaceChildren(...result.items.map(crafted => {
      const row = document.createElement('li');
      const frame = document.createElement('span');
      const image = document.createElement('img');
      const details = document.createElement('div');
      const title = document.createElement('strong');
      const grade = document.createElement('p');
      const stats = document.createElement('p');
      const sale = document.createElement('button');
      row.dataset.grade = crafted.gradeId;
      row.dataset.forgeBatchItem = crafted.id;
      frame.className = 'equipment-icon-frame';
      frame.setAttribute('aria-hidden', 'true');
      image.className = 'equipment-item-image';
      image.alt = '';
      showItemImage(image, crafted);
      frame.append(image);
      setText(title, crafted.name);
      setText(grade, crafted.qualityLabel);
      setText(stats, formatEquipmentBonuses(getEnhancedItemStats(player.equipment, crafted)));
      details.append(title, grade, stats);
      sale.type = 'button';
      sale.dataset.forgeBatchSell = crafted.id;
      setText(sale, `Bán · ${formatNumber(forgeSalePrice(crafted))} Linh Thạch`);
      row.append(frame, details, sale);
      return row;
    }));
    batch.hidden = false;
    setText(batchCollect, result.items.length ? 'Thu tất cả' : 'Đóng');
    batchCollect.hidden = !result.items.length;
  }

  async function finishAttempt() {
    const {item, options} = attempt;
    attemptTimer = undefined;
    setText(resultHeading, 'Đang hoàn tất…');
    let result, error;
    try { result = await craftEquipment(item.id, options); }
    catch (failure) { error = failure.message; }
    stopStriking?.();
    stopStriking = undefined;
    attempt = undefined;
    booster.checked = fur.checked = silk.checked = false;
    batchCount = 1;
    lockDuringAttempt(false);
    const isBatch = result?.status === 'batch';
    awaitingResult = isBatch ? undefined : result?.item;
    awaitingBatch = isBatch && result.items.length ? [...result.items] : undefined;
    batch.hidden = true;
    render();
    const succeeded = isBatch ? result.succeeded > 0 : result?.status === 'success';
    resultDialog.dataset.stage = succeeded ? 'success' : 'failed';
    playCombatCue(succeeded ? 'forge-success' : 'forge-failure');
    setText(resultHeading, succeeded ? 'Thành phẩm' : 'Kết quả chế tạo');
    working.hidden = true;
    resultClose.hidden = false;
    acknowledge.hidden = succeeded;
    feedback.dataset.result = succeeded ? 'success' : 'failed';
    loss.hidden = (succeeded && !isBatch) || !result;
    resultCard.hidden = !succeeded || isBatch;
    if (isBatch) {
      renderBatchResult(result, options);
      const best = result.items.reduce((top, crafted) => !top || gradeOrder(crafted) > gradeOrder(top) ? crafted : top, null);
      if (best) { feedback.dataset.grade = best.gradeId; resultDialog.dataset.grade = best.gradeId; }
      else { delete feedback.dataset.grade; delete resultDialog.dataset.grade; }
    } else if (succeeded) {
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
        `${verb} hỏng ${item.name}.`));
      delete feedback.dataset.grade;
      delete resultDialog.dataset.grade;
    }
    setText(lost, result ? (formatMaterials(result.consumed) || 'không có') : '');
    feedback.hidden = false;
    if (resultDialog.open) (isBatch ? (succeeded ? batchCollect : acknowledge) : succeeded ? collect : acknowledge).focus({preventScroll:true});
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
    booster.checked = fur.checked = silk.checked = false;
    batchCount = 1;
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
    if (stackedLayout.matches) showSection(detail);   // điện thoại: phần nguyên liệu nằm dưới danh sách
  });
  for (const input of [booster,fur,silk]) input.addEventListener('change', () => renderDetail());
  forge.addEventListener('click', () => {
    const item = selectedItem;
    if (!item || attempt || holding() || forge.disabled) return;
    feedback.hidden = true;
    batch.hidden = true;
    const options = forgeOptions();
    if (batchCount > 1 && !quantity.hidden) options.count = batchCount;
    attempt = {item, options};
    lockDuringAttempt(true);
    delete resultDialog.dataset.grade;
    resultDialog.dataset.stage = 'working';
    setText(resultHeading, mode === 'refine' ? 'Đang tinh luyện' : options.count ? `Đang chế tạo ×${options.count}` : 'Đang chế tạo');
    working.hidden = false;
    resultClose.hidden = true;
    acknowledge.hidden = true;
    resultDialog.showModal();
    resultHeading.focus({preventScroll:true});
    stopStriking = playForgeStriking(scene,forgeDuration,reducedMotion.matches,Boolean(equippedHuntLook(player,'forge')));
    attemptTimer = setTimeout(() => { void finishAttempt(); }, forgeDuration);
  });
  // Bỏ qua hoạt ảnh: hoàn tất ngay thay vì chờ hết thời gian.
  skip.addEventListener('click', () => {
    if (!attempt || attemptTimer === undefined) return;
    clearTimeout(attemptTimer);
    void finishAttempt();
  });

  function setBatchCount(value) {
    if (!Number.isFinite(value)) return;
    batchCount = Math.max(1, Math.min(maxBatch, Math.floor(value)));
    renderDetail();
  }
  quantity.addEventListener('click', event => {
    const step = event.target.closest('[data-forge-qty]');
    if (step) setBatchCount(batchCount + Number(step.dataset.forgeQty));
    else if (event.target.closest('[data-forge-qty-max]')) setBatchCount(maxBatch);
  });
  countInput.addEventListener('change', () => setBatchCount(Number(countInput.value)));

  function settle(text) {
    awaitingResult = undefined;
    awaitingBatch = undefined;
    batch.hidden = true;
    resultCard.hidden = true;
    setText(message, text);
    render();
    setText(state, text);
    resultDialog.close();
    if (dialog.open && !panel.hidden) (forge.disabled ? readyFilter : forge).focus({preventScroll:true});
  }

  function dismissResult() {
    if (attempt || sell.disabled || batchBusy) return;
    if (awaitingResult) {
      collectCraftedItems([awaitingResult]);
      settle(`Đã thu ${awaitingResult.name} vào túi.`);
    }
    else if (awaitingBatch?.length) {
      collectCraftedItems(awaitingBatch);
      settle(awaitingBatch.length === 1 ? `Đã thu ${awaitingBatch[0].name} vào túi.` : `Đã thu ${formatNumber(awaitingBatch.length)} món vào túi.`);
    } else resultDialog.close();
  }

  collect.addEventListener('click', dismissResult);
  batchCollect.addEventListener('click', dismissResult);
  let batchEarned = 0, batchSold = 0;
  batchList.addEventListener('click', async event => {
    const sale = event.target.closest('[data-forge-batch-sell]');
    const target = sale && awaitingBatch?.find(crafted => crafted.id === sale.dataset.forgeBatchSell);
    if (!target || batchBusy || attempt) return;
    batchBusy = true;
    for (const control of [...batchList.querySelectorAll('button'), batchCollect, resultClose]) control.disabled = true;
    try {
      const result = await sellCraftedItem(target.id);
      if (!result) { setText(message, 'Chưa thể bán món này.'); return; }
      batchEarned += result.price;
      batchSold++;
      awaitingBatch = awaitingBatch.filter(crafted => crafted !== target);
      const row = sale.closest('li');
      row.dataset.sold = 'true';
      setText(sale, 'Đã bán');
      sale.dataset.sold = 'true';
      if (!awaitingBatch.length) {
        const text = `Đã bán ${formatNumber(batchSold)} món · Nhận ${formatNumber(batchEarned)} Linh Thạch.`;
        batchEarned = batchSold = 0;
        settle(text);
      }
    } catch (error) {
      setText(message, error.message);
    } finally {
      batchBusy = false;
      for (const control of [...batchList.querySelectorAll('button:not([data-sold])'), batchCollect, resultClose]) control.disabled = false;
    }
  });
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

  return (hero,focus) => {
    if (player !== hero.player) {
      feedback.hidden = true;
      awaitingResult = undefined;
      awaitingBatch = undefined;
    }
    player = hero.player;
    if(focus&&!attempt){
      selectedRank=equipmentLadder[0];selectedSet='all';slotFilter.value='all';search.value='';onlyReady=false;
      mode=focus.mode??'forge';batchCount=1;
      selectedItem=forgeRecipes.find(r=>r.id===focus.id);
      renderRankFilters();
    }
    booster.checked = fur.checked = silk.checked = false;
    render();
    if (attempt) lockDuringAttempt(true);
    if (attempt || holding()) queueMicrotask(() => {
      if (dialog.open && !panel.hidden && !resultDialog.open) resultDialog.showModal();
    });
  };
}
