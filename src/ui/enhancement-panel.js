import {inspect,pinButton} from './material-guide.js';
import {
  enhancementMetalId, enhancementProtectionId, equipmentMaterials, getEnhancementLevel, getEquipmentItem
} from '../characters/equipment.js';
import { previewEnhancement } from '../characters/equipment-enhancement.js';
import { getEnhancementGrowthBand } from '../characters/equipment-growth.js';
import { bindEnhancementEffects } from './enhancement-effects.js';
import {playCombatCue} from '../effects/combat-sound.js';
import { showEnhancementLevel } from './enhancement-level.js';
import { showItemImage } from './equipment-panel.js';
import { formatNumber, setText } from './hud.js';

const filters = [
  {id:'all', label:'Tất cả', icon:'▦'},
  {id:'weapon', label:'Vũ khí', icon:'⚔'},
  {id:'armor', label:'Pháp y', icon:'◈'},
  {id:'accessory', label:'Phụ kiện', icon:'◇'},
  {id:'materials', label:'Nguyên liệu', icon:'✧'}
];

const statLabels = [
  ['attack', 'Tấn công'], ['defense', 'Phòng ngự'], ['maxHp', 'Máu tối đa'],
  ['maxQi', 'Chân khí tối đa'], ['maxStamina', 'Thể lực tối đa']
];

const currencyId = 'linh-thach';
const materialIds = [currencyId, enhancementMetalId, 'frost', enhancementProtectionId];
const materialLabels = new Map(equipmentMaterials.map(({id, label}) => [id, label]));
materialLabels.set(currencyId, 'Linh Thạch');
const percent = new Intl.NumberFormat('vi-VN', {style:'percent', maximumFractionDigits:2});
const formatLevel = level => `+${formatNumber(level)}`;

function materialMarkup(id) {
  const stone = id === currencyId ? ' data-enhancement-stone-cost' : '';
  return `
    <li data-enhancement-material="${id}">
      <img src="${new URL(`../../assets/ui/forge/${id}.png`, import.meta.url).href}" alt="" width="36" height="36">
      <span>${materialLabels.get(id)}</span>
      <b><span data-enhancement-stock></span><span data-enhancement-quantity hidden> / <span data-enhancement-cost${stone}></span></span></b>
    </li>`;
}

function createMaterialCell(id, quantity) {
  const cell = document.createElement('span');
  const image = document.createElement('img');
  const value = document.createElement('strong');
  const description = `${materialLabels.get(id)} · ${formatNumber(quantity)}`;
  cell.className = 'enhancement-stock-cell';
  cell.setAttribute('role', 'img');
  cell.setAttribute('aria-label', description);
  cell.title = description;
  image.src = new URL(`../../assets/ui/forge/${id}.png`, import.meta.url).href;
  image.alt = '';
  image.decoding = 'async';
  value.className = 'enhancement-tile-level';
  value.textContent = formatNumber(quantity);
  cell.append(image, value);
  return cell;
}

export function createItemButton(item, equipment, selected) {
  const button = document.createElement('button');
  const frame = document.createElement('span');
  const image = document.createElement('img');
  const value = document.createElement('span');
  const level = getEnhancementLevel(equipment, item.id);
  const worn = equipment.equipped[item.slot] === item.id;
  const description = `${item.name} ${formatLevel(level)} · ${item.qualityLabel}${worn ? ' · Đang mặc' : ''}`;

  button.type = 'button';
  button.className = 'enhancement-tile';
  button.dataset.enhancementItem = item.id;
  button.dataset.grade = item.gradeId;
  button.title = description;
  button.setAttribute('aria-label', description);
  button.setAttribute('aria-pressed', String(selected));
  frame.className = 'equipment-icon-frame';
  image.className = 'equipment-item-image';
  image.alt = '';
  image.decoding = 'async';
  showItemImage(image, item);
  value.className = 'enhancement-tile-level';
  value.setAttribute('aria-hidden', 'true');
  showEnhancementLevel(value, level);
  frame.append(image, value);
  if (worn) {
    const marker = document.createElement('span');
    marker.className = 'enhancement-worn-mark';
    marker.setAttribute('aria-hidden', 'true');
    marker.textContent = 'Đang mặc';
    frame.append(marker);
  }
  button.append(frame);
  return button;
}

function createStatRow(label, before, after, key) {
  const row = document.createElement('div');
  const title = document.createElement('dt');
  const values = document.createElement('dd');
  const valueBefore = document.createElement('span');
  const arrow = document.createElement('span');
  const valueAfter = document.createElement('strong');
  const gain = document.createElement('span');
  const difference = Math.round((after - before) * 100) / 100;
  const change = difference > 0 ? 'up' : difference < 0 ? 'down' : 'same';

  row.dataset.enhancementStat = key;
  title.textContent = label;
  valueBefore.textContent = formatNumber(before);
  valueBefore.dataset.enhancementBefore = '';
  valueBefore.setAttribute('aria-label', `Hiện tại ${valueBefore.textContent}`);
  arrow.textContent = '→';
  arrow.setAttribute('aria-hidden', 'true');
  valueAfter.textContent = formatNumber(after);
  valueAfter.dataset.enhancementAfter = '';
  valueAfter.setAttribute('aria-label', `Sau cường hóa ${valueAfter.textContent}`);
  gain.dataset.enhancementGain = change;
  gain.textContent = (change === 'up' ? '+' : change === 'down' ? '−' : '') + formatNumber(Math.abs(difference));
  gain.title = change === 'same' ? 'Giữ nguyên ở lượt này' : `Thay đổi ở lượt này ${gain.textContent}`;
  values.append(valueBefore, arrow, valueAfter, gain);
  row.append(title, values);
  return row;
}

export function bindEnhancementPanel(panel, {enhanceEquipment}) {
  panel.classList.add('enhancement-panel');
  const close = panel.closest('dialog').querySelector('.hud-dialog-close');
  const wallet = document.createElement('output');
  const stoneIcon = new URL('../../assets/ui/forge/linh-thach.png', import.meta.url).href;
  wallet.className = 'enhancement-wallet';
  wallet.innerHTML = `<img src="${stoneIcon}" width="26" height="26" alt=""><strong data-enhancement-wallet>0</strong><span>Linh Thạch</span>`;
  close.before(wallet);
  panel.innerHTML = `
    <div class="enhancement-layout">
      <section class="enhancement-stage" aria-labelledby="enhancement-item-name" data-enhancement-stage>
        <button class="enhancement-focus" type="button" data-enhancement-focus aria-label="Chọn trang bị trong túi">
          <span class="enhancement-empty-mark" data-enhancement-placeholder aria-hidden="true">+</span>
          <img class="equipment-item-image" alt="" decoding="async" data-enhancement-image hidden>
          <span class="enhancement-focus-level" data-enhancement-focus-level hidden></span>
        </button>
        <div class="enhancement-nameplate">
          <h3 id="enhancement-item-name" data-enhancement-name>Trang bị rèn</h3>
        </div>
        <span class="enhancement-stage-worn" data-enhancement-worn hidden>Đang mặc</span>
      </section>
      <section class="enhancement-bag" aria-labelledby="enhancement-bag-title">
        <header class="enhancement-bag-heading">
          <h3 id="enhancement-bag-title">Túi đồ</h3>
          <span data-enhancement-count></span>
        </header>
        <div class="enhancement-filters" role="group" aria-label="Lọc trang bị">
          ${filters.map(({id,label,icon}) => `<button type="button" data-enhancement-filter="${id}" aria-pressed="${id === 'all'}"><span aria-hidden="true">${icon}</span>${label}</button>`).join('')}
        </div>
        <div class="enhancement-gallery" role="group" aria-label="Trang bị và nguyên liệu cường hóa" data-enhancement-items></div>
        <p class="enhancement-bag-empty" data-enhancement-empty hidden></p>
      </section>
      <section class="enhancement-plan" aria-labelledby="enhancement-plan-title">
        <div class="enhancement-plan-grid">
          <div class="enhancement-projection">
            <h3 id="enhancement-plan-title">Cấp cường hóa</h3>
            <div class="enhancement-levels" aria-label="Cấp hiện tại và cấp sau cường hóa">
              <strong data-enhancement-level>—</strong><span aria-hidden="true">❯❯</span><strong data-enhancement-next-level>—</strong>
            </div>
            <p class="enhancement-growth" data-enhancement-growth hidden
               title="Tỷ lệ tính trên chỉ số gốc của trang bị, trước hệ số từng chỉ số.">
              <strong data-enhancement-growth-band></strong>
              <span>Mức tăng gốc <b data-enhancement-growth-rate></b></span>
            </p>
            <dl class="enhancement-stats" data-enhancement-stats></dl>
            <p class="enhancement-prompt" data-enhancement-prompt>Chọn trang bị trong túi để xem chỉ số.</p>
          </div>
          <div class="enhancement-materials">
            <h3>Nguyên liệu cần</h3>
            <ul>${materialIds.map(materialMarkup).join('')}</ul>
          </div>
        </div>
        <div class="enhancement-controls">
          <div class="enhancement-odds">
            <p>Tỷ lệ thành công <strong data-enhancement-chance>—</strong></p>
            <p class="enhancement-base" data-enhancement-base hidden>Tỷ lệ gốc <span data-enhancement-base-chance></span></p>
          </div>
          <div class="enhancement-boosters">
            <label class="enhancement-protection">
              <input type="checkbox" data-enhancement-frost aria-describedby="enhancement-frost-note" disabled>
              <span>Dùng Hàn tinh <small id="enhancement-frost-note">· +3 điểm % · Có <strong data-enhancement-frost-count>0</strong></small></span>
            </label>
            <label class="enhancement-protection">
              <input type="checkbox" data-enhancement-protection aria-describedby="enhancement-protection-note" disabled>
              <span>Dùng Phù Hộ Rèn <small data-enhancement-protection-available>· +5 điểm % · Có <strong data-enhancement-protection-count>0</strong></small></span>
            </label>
          </div>
          <p id="enhancement-protection-note" class="enhancement-risk" data-enhancement-risk hidden></p>
        </div>
        <div class="enhancement-footer">
          <button class="enhancement-action" type="button" data-enhancement-action disabled><span aria-hidden="true"></span>Cường hóa</button>
          <p class="enhancement-feedback" role="status" data-enhancement-feedback hidden></p>
        </div>
      </section>
    </div>`;

  const stage = panel.querySelector('[data-enhancement-stage]');
  const focus = panel.querySelector('[data-enhancement-focus]');
  const effects = bindEnhancementEffects(stage, focus);
  const stageWorn = stage.querySelector('[data-enhancement-worn]');
  const focusImage = panel.querySelector('[data-enhancement-image]');
  const focusLevel = panel.querySelector('[data-enhancement-focus-level]');
  const focusName = panel.querySelector('[data-enhancement-name]');
  const walletAmount = wallet.querySelector('[data-enhancement-wallet]');
  const placeholder = panel.querySelector('[data-enhancement-placeholder]');
  const gallery = panel.querySelector('[data-enhancement-items]');
  const filterButtons = [...panel.querySelectorAll('[data-enhancement-filter]')];
  const empty = panel.querySelector('[data-enhancement-empty]');
  const count = panel.querySelector('[data-enhancement-count]');
  const level = panel.querySelector('[data-enhancement-level]');
  const nextLevel = panel.querySelector('[data-enhancement-next-level]');
  const growth = panel.querySelector('[data-enhancement-growth]');
  const growthBand = growth.querySelector('[data-enhancement-growth-band]');
  const growthRate = growth.querySelector('[data-enhancement-growth-rate]');
  const stats = panel.querySelector('[data-enhancement-stats]');
  const prompt = panel.querySelector('[data-enhancement-prompt]');
  const materialRows = [...panel.querySelectorAll('[data-enhancement-material]')];
  const chance = panel.querySelector('[data-enhancement-chance]');
  const base = panel.querySelector('[data-enhancement-base]');
  const baseChance = panel.querySelector('[data-enhancement-base-chance]');
  const protection = panel.querySelector('[data-enhancement-protection]');
  const protectionCount = panel.querySelector('[data-enhancement-protection-count]');
  const frost = panel.querySelector('[data-enhancement-frost]');
  const frostCount = panel.querySelector('[data-enhancement-frost-count]');
  const risk = panel.querySelector('[data-enhancement-risk]');
  const action = panel.querySelector('[data-enhancement-action]');
  const feedback = panel.querySelector('[data-enhancement-feedback]');
  let player;
  let selectedId;
  let filter = 'all';
  let attemptTimer;

  function renderGallery() {
    const {equipment} = player;
    const items = equipment.inventory.map(getEquipmentItem).filter(Boolean);
    const shown = items.filter(item => filter === 'all' || item.slot === filter
      || (filter === 'accessory' && item.slot !== 'weapon' && item.slot !== 'armor'));
    const cells = shown.map(item => createItemButton(item, equipment, selectedId === item.id));
    if (filter === 'all' || filter === 'materials') {
      for (const id of materialIds) {
        const quantity = equipment.materials[id] ?? 0;
        if (id !== currencyId && quantity > 0) cells.push(createMaterialCell(id, quantity));
      }
    }
    empty.hidden = cells.length > 0;
    while (cells.length < 36) {
      const cell = document.createElement('span');
      cell.className = 'enhancement-vacancy';
      cell.setAttribute('aria-hidden', 'true');
      cells.push(cell);
    }
    gallery.replaceChildren(...cells);
    setText(count, `${formatNumber(items.length)} trang bị`);
    setText(empty, filter === 'materials' ? 'Túi chưa có nguyên liệu cường hóa.'
      : (items.length ? 'Túi chưa có món thuộc nhóm này.' : 'Túi chưa có trang bị. Mở Chế tạo để tạo món đầu tiên.'));
    for (const button of filterButtons) button.setAttribute('aria-pressed', String(button.dataset.enhancementFilter === filter));
  }

  function renderPlan() {
    const plan = previewEnhancement(player, selectedId, {useProtection:protection.checked, useFrost:frost.checked});
    const item = plan?.item;
    const {equipment} = player;
    const stoneBalance = plan?.stoneBalance ?? player.currency?.linhThach ?? 0;
    setText(walletAmount, formatNumber(stoneBalance));
    showItemImage(focusImage, item);
    placeholder.hidden = Boolean(item);
    focusLevel.hidden = !item;
    stageWorn.hidden = !item || equipment.equipped[item.slot] !== item.id;
    focus.dataset.grade = item?.gradeId ?? '';
    focus.setAttribute('aria-label', item ? `Bỏ ${item.name} khỏi đe` : 'Chọn trang bị trong túi');
    setText(focusName, item?.name ?? 'Trang bị rèn');
    if (item) {
      const worn = equipment.equipped[item.slot] === item.id ? ' · Đang mặc' : '';
      focusName.title = `${item.name} · ${item.qualityLabel}${worn}`;
      showEnhancementLevel(focusLevel, plan.level);
    } else focusName.removeAttribute('title');
    showEnhancementLevel(level, plan?.level);
    showEnhancementLevel(nextLevel, plan?.nextLevel);
    growth.hidden = !plan;
    prompt.hidden = Boolean(plan);
    const rows = [];
    if (plan) {
      const {firstLevel} = getEnhancementGrowthBand(plan.nextLevel);
      setText(growthBand, `Mốc ${formatLevel(firstLevel)}`);
      setText(growthRate, percent.format(plan.nextGrowthRate / 100));
      for (const [key,label] of statLabels) {
        if (plan.statsBefore[key]) rows.push(createStatRow(label, plan.statsBefore[key], plan.statsAfter[key], key));
      }
      rows.push(createStatRow('Chiến lực khi mặc', plan.powerBefore, plan.powerAfter, 'power'));
    }
    stats.replaceChildren(...rows);
    for (const row of materialRows) {
      const id = row.dataset.enhancementMaterial;
      inspect(row,id);
      const stock = id === currencyId ? stoneBalance : (equipment.materials[id] ?? 0);
      const cost = id === currencyId ? plan?.stoneCost : plan?.costs[id];
      setText(row.querySelector('[data-enhancement-stock]'), formatNumber(stock));
      row.querySelector('[data-enhancement-quantity]').hidden = cost === undefined;
      if (cost !== undefined) setText(row.querySelector('[data-enhancement-cost]'), formatNumber(cost));
      row.dataset.enough = String(cost === undefined || stock >= cost);
    }
    pinButton(panel.querySelector(".enhancement-materials h3"),plan&&{page:'enhancement',id:selectedId,name:plan.item.name+' +'+plan.nextLevel,
      costs:{...plan.costs,'linh-thach':plan.stoneCost},useProtection:plan.usingProtection,useFrost:plan.usingFrost});
    setText(chance, plan ? percent.format(plan.chance / 100) : '—');
    base.hidden = !(plan?.usingProtection || plan?.usingFrost);
    setText(baseChance, plan ? percent.format(plan.baseChance / 100) : '—');
    protection.checked = Boolean(plan?.usingProtection);
    protection.disabled = !plan?.canUseProtection;
    setText(protectionCount, formatNumber(plan?.protectionCount ?? equipment.materials[enhancementProtectionId] ?? 0));
    frost.checked = Boolean(plan?.usingFrost);
    frost.disabled = !plan?.canUseFrost;
    setText(frostCount, formatNumber(plan?.frostCount ?? equipment.materials.frost ?? 0));
    risk.hidden = !plan;
    if (plan) {
      const failure = plan.usingProtection
        ? `Phù Hộ Rèn giữ cấp ${formatLevel(plan.level)} khi thất bại.`
        : `Nếu thất bại, trang bị về ${formatLevel(plan.levelOnFailure)}.`;
      const charge = 'Linh Thạch và nguyên liệu đã chọn tiêu hao mỗi lượt.';
      setText(risk, plan.chance === 100 ? `Lượt này chắc chắn thành công. ${charge}` : `${failure} ${charge}`);
    }
    action.disabled = Boolean(attemptTimer) || !plan?.canEnhance;
  }

  function showFeedback(message, status) {
    feedback.hidden = !message;
    feedback.dataset.result = status ?? '';
    setText(feedback, message);
  }

  gallery.addEventListener('click', event => {
    const button = event.target.closest('[data-enhancement-item]');
    if (!button) return;
    if (selectedId !== button.dataset.enhancementItem) effects.cancel();
    selectedId = button.dataset.enhancementItem;
    protection.checked = false;
    frost.checked = false;
    for (const choice of gallery.querySelectorAll('[data-enhancement-item]')) {
      choice.setAttribute('aria-pressed', String(choice === button));
    }
    showFeedback('');
    renderPlan();
  });
  for (const button of filterButtons) {
    button.addEventListener('click', () => {
      filter = button.dataset.enhancementFilter;
      renderGallery();
    });
  }
  focus.addEventListener('click', () => {
    if (selectedId) {
      effects.cancel();
      selectedId = undefined;
      protection.checked = false;
      frost.checked = false;
      renderGallery();
      renderPlan();
      showFeedback('');
      return;
    }
    const choice = gallery.querySelector('[data-enhancement-item]') ?? filterButtons[0];
    choice.focus();
  });
  for (const option of [protection, frost]) option.addEventListener('change', renderPlan);
  action.addEventListener('click', () => {
    if (attemptTimer) return;
    const result = enhanceEquipment(selectedId, {useProtection:protection.checked, useFrost:frost.checked});
    if (result) {
      protection.checked = false;
      frost.checked = false;
      attemptTimer = setTimeout(() => {
        attemptTimer = undefined;
        renderPlan();
      }, 460);
    }
    renderGallery();
    renderPlan();
    if (!result) {
      showFeedback('Chưa đủ điều kiện cường hóa.', 'failure');
      return;
    }
    const current = formatLevel(result.levelAfter);
    if (result.status === 'success') {
      showFeedback(`Cường hóa thành công. ${result.item.name} đã lên ${current}.`, 'success');
    } else if (result.protected) {
      showFeedback(`Cường hóa thất bại. Phù Hộ Rèn giữ ${result.item.name} ở ${current}.`, 'failure');
    } else {
      showFeedback(`Cường hóa thất bại. ${result.item.name} rớt từ ${formatLevel(result.levelBefore)} xuống ${current}.`, 'failure');
    }
    if (focus.getBoundingClientRect().bottom <= panel.closest('dialog').getBoundingClientRect().top + 24) {
      focus.scrollIntoView({block:'center', behavior:'instant'});
    }
    effects.play(result);
    playCombatCue('forge-hammer');
    setTimeout(()=>playCombatCue(result.status === 'success' ? 'forge-success' : 'forge-failure'),170);
  });

  return (hero,focus) => {
    clearTimeout(attemptTimer);
    attemptTimer = undefined;
    effects.cancel();
    player = hero.player;
    selectedId = player.equipment.inventory.includes(focus?.id)?focus.id:undefined;
    filter = 'all';
    protection.checked = !!focus?.useProtection;
    frost.checked = !!focus?.useFrost;
    showFeedback('');
    renderGallery();
    renderPlan();
  };
}
