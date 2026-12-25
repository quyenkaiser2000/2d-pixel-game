import {keyBindings} from '../engine/key-bindings.js';
import {totalCombatPower} from '../characters/character-power.js';
import {activeArtifact} from '../characters/artifact-catalog.js';
import {artifactSkill} from '../skills/artifact-combat.js';
import {
  bagCapacity, bagMaxSize, bagSlotPrice, bagSlotsPerPurchase, collectEquipmentSets, equipmentSlots, getEnhancedItemStats, getEnhancementLevel, getEquipmentItem, getEquipmentSet, previewEquipment
} from '../characters/equipment.js';
import { swordVisuals } from '../characters/sword-visuals.js';
import { characterSkinArtwork } from '../characters/heroine-previews.js';
import { showEnhancementLevel } from './enhancement-level.js';
import { calculateCombatPower, calculateSwordComboDamage } from '../skills/combat-stats.js';
import { formatNumber } from './hud.js';
import { getSpiritStones } from '../characters/currency.js';


const characterPreview = new URL('../../assets/ui/equipment/thanh-van-dung.png', import.meta.url).href;
const armedCharacterPreview = new URL('../../assets/ui/equipment/thanh-van-nam-kiem.png', import.meta.url).href;

const stats = [
  ['attack', 'Tấn công'], ['defense', 'Phòng ngự'], ['maxHp', 'Máu tối đa'],
  ['maxQi', 'Chân khí tối đa'], ['maxStamina', 'Thể lực tối đa'], ['combo', 'Sát thương combo'],
  ['power', 'Chiến lực']
];

function comparisonStats(values, roots) {
  return {...values, combo: calculateSwordComboDamage(values), power: calculateCombatPower(values, roots)};
}

function signedNumber(value) {
  return (value > 0 ? '+' : value < 0 ? '−' : '') + formatNumber(Math.abs(value));
}

function showEquipmentName(element, equipment, item) {
  element.textContent = item?.name ?? 'Trống';
  if (!item) return;
  const level = getEnhancementLevel(equipment, item.id);
  if (!level) return;
  const badge = document.createElement('span');
  badge.className = 'equipment-name-level';
  showEnhancementLevel(badge, level);
  element.append(' ', badge);
}

export function formatEquipmentBonuses(values) {
  return stats.filter(([key]) => values[key])
    .map(([key, label]) => `${signedNumber(values[key])} ${label}`).join(' · ');
}

function createChoice() {
  const button = document.createElement('button');
  const frame = document.createElement('span');
  const image = document.createElement('img');
  const copy = document.createElement('span');
  const name = document.createElement('strong');
  const description = document.createElement('span');
  button.type = 'button';
  button.className = 'equipment-choice';
  frame.className = 'equipment-icon-frame';
  frame.setAttribute('aria-hidden', 'true');
  image.className = 'equipment-item-image';
  image.alt = '';
  image.decoding = 'async';
  copy.className = 'equipment-choice-copy';
  description.className = 'equipment-choice-description';
  copy.append(name, description);
  frame.append(image);
  button.append(frame, copy);
  return {button, image, copy, name, description};
}

export function showItemImage(image, item) {
  image.hidden = !item;
  if (!item) {
    delete image.dataset.grade;
    delete image.dataset.visualId;
    image.removeAttribute('src');
    return;
  }
  if (item.gradeId) image.dataset.grade = item.gradeId;
  else delete image.dataset.grade;
  const visualId = item.visualId ?? item.id;
  image.dataset.visualId = visualId;
  const source = new URL(`../../assets/ui/equipment/${visualId}.png?v=regalia1`, import.meta.url).href;
  if (image.src !== source) image.src = source;
}

function renderCharacterWeapon(portrait, sword, grip, player, weapon) {
  const skin = characterSkinArtwork(player);
  const pose = skin ? undefined : swordVisuals[weapon?.visualId];
  const source = skin?.figure ?? (pose ? armedCharacterPreview : characterPreview);
  if (portrait.src !== source) portrait.src = source;
  showItemImage(sword, pose && weapon);
  grip.hidden = !pose;
  if (!pose) return;
  sword.style.setProperty('--blade-light',pose.light);
  sword.style.setProperty('--sword-grip-x', `${pose.grip[0] / 64 * 100}%`);
  sword.style.setProperty('--sword-grip-y', `${pose.grip[1] / 64 * 100}%`);
  sword.style.setProperty('--sword-angle', `${pose.portraitAngle}deg`);
}

function setGradeBadge(bonus, preview = false) {
  const badge = document.createElement('span');
  badge.className = 'equipment-set-grade';
  badge.dataset.grade = bonus.gradeId;
  if (preview) badge.dataset.equipmentSetAfterGrade = bonus.gradeId;
  else badge.dataset.equipmentSetGrade = bonus.gradeId;
  badge.textContent = bonus.gradeLabel;
  return badge;
}

export function bindEquipmentPanel(panel, {changeEquipment, buyBagSlots}) {
  panel.classList.add('equipment-panel');
  panel.innerHTML = `
    <div class="equipment-summary">
      <span data-equipment-realm></span>
      <span class="equipment-power" aria-live="polite">Chiến lực <strong data-equipment-power></strong>
        <span class="equipment-power-change" data-equipment-power-change hidden></span>
      </span>
    </div>
    <div class="equipment-workspace">
      <div class="equipment-profile">
        <div class="equipment-slots equipment-doll" role="group" aria-label="Trang bị đang mặc" data-equipment-slots>
          <figure class="equipment-character">
            <div class="equipment-character-stage">
              <div class="equipment-character-layers">
                <img alt="" width="192" height="384" decoding="async" src="${characterPreview}" data-equipment-character-image>
                <img alt="" decoding="async" data-equipment-character-sword hidden>
                <img alt="" width="192" height="384" decoding="async" src="${armedCharacterPreview}" data-equipment-character-grip hidden>
              </div>
            </div>
            <figcaption data-equipment-character-name></figcaption>
          </figure>
        </div>
        <button type="button" class="equipment-artifact-row" data-open-artifacts aria-label="Pháp bảo đang dùng, mở Pháp Bảo">
          <span class="equipment-artifact-frame"><img alt="" width="48" height="48" decoding="async"></span>
          <span class="equipment-artifact-copy">
            <span class="equipment-artifact-label">Pháp bảo đang dùng</span>
            <strong></strong>
            <small></small>
          </span>
          <span class="equipment-artifact-go" aria-hidden="true">›</span>
        </button>
        <div class="equipment-set-panel">
          <h3 title="Mỗi mốc lấy phẩm thấp nhất trong nhóm món có phẩm cao nhất cùng bộ.">Hiệu ứng bộ</h3>
          <div class="equipment-set-list" data-equipment-active-sets></div>
        </div>
      </div>
      <div class="equipment-loadout">
        <div class="equipment-inventory" data-equipment-inventory-view>
          <div class="equipment-inventory-heading">
            <h3 data-equipment-inventory-heading>Túi đồ</h3>
            <button type="button" data-equipment-slot-all hidden>Tất cả</button>
          </div>
          <div class="equipment-bag" data-equipment-bag>
            <span data-equipment-bag-count></span>
            <button type="button" data-equipment-bag-buy></button>
          </div>
          <p class="equipment-feedback" data-equipment-bag-feedback aria-live="polite" hidden></p>
          <div class="equipment-items" role="group" aria-label="Đồ sở hữu" data-equipment-items></div>
          <p class="equipment-muted" data-equipment-empty hidden></p>
        </div>
        <div class="equipment-inspect" data-equipment-inspect hidden>
          <div class="equipment-inspect-overview">
            <span class="equipment-icon-frame" aria-hidden="true"><img class="equipment-item-image" alt="" decoding="async" data-equipment-preview-image></span>
            <div class="equipment-inspect-copy">
              <h3 data-equipment-name></h3>
              <p class="equipment-quality" data-equipment-quality></p>
              <p class="equipment-bonuses" data-equipment-bonuses></p>
            </div>
          </div>
          <p class="equipment-feedback" data-equipment-feedback aria-live="polite" hidden></p>
          <div class="equipment-actions">
            <button type="button" data-equipment-action="equip">Mặc</button>
            <button type="button" data-equipment-action="unequip" hidden>Tháo</button>
          </div>
          <div data-equipment-preview hidden>
            <h4 data-equipment-preview-heading></h4>
            <table class="equipment-stats">
              <thead><tr><th scope="col">Chỉ số</th><th scope="col">Hiện tại</th><th scope="col">Sau đổi</th><th scope="col">Chênh lệch</th></tr></thead>
              <tbody>
                ${stats.map(([key, label]) => `<tr data-equipment-stat="${key}"><th scope="row">${label}</th><td data-equipment-before></td><td data-equipment-after></td><td data-equipment-delta></td></tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `;

  const slots = panel.querySelector('[data-equipment-slots]');
  const characterName = slots.querySelector('[data-equipment-character-name]');
  const characterImage = slots.querySelector('[data-equipment-character-image]');
  const heldSword = slots.querySelector('[data-equipment-character-sword]');
  const swordGrip = slots.querySelector('[data-equipment-character-grip]');
  const powerChange = panel.querySelector('[data-equipment-power-change]');
  const activeSets = panel.querySelector('[data-equipment-active-sets]');
  const inventoryHeading = panel.querySelector('[data-equipment-inventory-heading]');
  const showAll = panel.querySelector('[data-equipment-slot-all]');
  const itemList = panel.querySelector('[data-equipment-items]');
  const empty = panel.querySelector('[data-equipment-empty]');
  const inspect = panel.querySelector('[data-equipment-inspect]');
  const inspectImage = panel.querySelector('[data-equipment-preview-image]');
  const preview = panel.querySelector('[data-equipment-preview]');
  const previewHeading = panel.querySelector('[data-equipment-preview-heading]');
  const feedback = panel.querySelector('[data-equipment-feedback]');
  const equip = panel.querySelector('[data-equipment-action="equip"]');
  const unequip = panel.querySelector('[data-equipment-action="unequip"]');
  const bagCount = panel.querySelector('[data-equipment-bag-count]');
  const bagBuy = panel.querySelector('[data-equipment-bag-buy]');
  const bagFeedback = panel.querySelector('[data-equipment-bag-feedback]');
  const statRows = Array.from(panel.querySelectorAll('[data-equipment-stat]'));
  const slotChoices = equipmentSlots.map(slot => {
    const choice = createChoice();
    choice.button.dataset.equipmentSlot = slot.id;
    choice.image.dataset.equipmentSlotImage = '';
    choice.name.textContent = slot.label;
    slots.append(choice.button);
    return choice;
  });
  let activeHero;
  let selectedSlot;
  let selectedItemId;

  function renderSets(player, candidate, selectedItem) {
    const setsBefore = new Map(collectEquipmentSets(player.equipment.equipped).map(entry => [entry.set.id, entry]));
    const setsAfter = candidate
      ? new Map(collectEquipmentSets(candidate.equipped).map(entry => [entry.set.id, entry]))
      : setsBefore;
    const displayed = new Set(setsBefore.keys());
    if (selectedItem?.setId) displayed.add(selectedItem.setId);

    if (!displayed.size) {
      const hint = document.createElement('p');
      hint.className = 'equipment-muted';
      hint.textContent = 'Mặc đồ cùng bộ để kích hoạt các mốc 2, 4 và 6 món.';
      activeSets.replaceChildren(hint);
      return;
    }

    const sections = [];
    for (const setId of displayed) {
      const set = getEquipmentSet(setId);
      const before = setsBefore.get(setId);
      const after = setsAfter.get(setId);
      const countBefore = before?.count ?? 0;
      const countAfter = after?.count ?? 0;
      const section = document.createElement('section');
      section.className = 'equipment-set';
      section.dataset.equipmentSet = setId;
      const header = document.createElement('div');
      header.className = 'equipment-set-heading';
      const title = document.createElement('h4');
      title.textContent = set.name;
      const count = document.createElement('span');
      count.dataset.equipmentSetCount = '';
      count.textContent = `Đang mặc ${countBefore}/6`;
      header.append(title, count);
      if (countBefore !== countAfter) {
        const previewCount = document.createElement('span');
        previewCount.textContent = `Sau đổi ${countAfter}/6`;
        previewCount.className = 'equipment-set-preview-count';
        header.append(previewCount);
      }
      const bonuses = document.createElement('ul');
      for (const {count:threshold} of set.bonuses) {
        const row = document.createElement('li');
        const label = document.createElement('span');
        const effects = document.createElement('span');
        const currentBonus = before?.bonuses.find(bonus => bonus.count === threshold);
        const nextBonus = after?.bonuses.find(bonus => bonus.count === threshold);
        row.dataset.equipmentSetBonus = threshold;
        row.dataset.active = String(Boolean(currentBonus));
        row.dataset.after = String(Boolean(nextBonus));
        label.textContent = `${threshold} món`;
        effects.className = 'equipment-set-effects';
        if (currentBonus) effects.append(setGradeBadge(currentBonus), formatEquipmentBonuses(currentBonus.stats));
        else effects.textContent = 'Chưa kích hoạt';
        row.append(label, effects);
        if (currentBonus?.gradeId !== nextBonus?.gradeId) {
          const state = document.createElement('small');
          state.className = 'equipment-set-after';
          if (nextBonus) {
            state.append('Sau đổi', setGradeBadge(nextBonus, true), formatEquipmentBonuses(nextBonus.stats));
          } else state.textContent = 'Sẽ mất hiệu ứng';
          row.append(state);
        }
        bonuses.append(row);
      }
      section.append(header, bonuses);
      sections.push(section);
    }
    activeSets.replaceChildren(...sections);
  }

  function renderInventory(player, items, equipped) {
    const slot = equipmentSlots.find(slot => slot.id === selectedSlot);
    inventoryHeading.textContent = slot ? slot.label : 'Túi đồ';
    showAll.hidden = !slot;
    const capacity = bagCapacity(player.equipment);
    bagCount.textContent = `Túi ${formatNumber(player.equipment.inventory.length)}/${formatNumber(capacity)} ô`;
    const price = bagSlotPrice(player.equipment);
    bagBuy.hidden = price === null;
    if (price !== null) {
      bagBuy.textContent = `Mua +${bagSlotsPerPurchase} ô · ${formatNumber(price)} Linh Thạch`;
      bagBuy.disabled = getSpiritStones(player) < price;
    }
    const restoreItemFocus = itemList.contains(document.activeElement);
    const itemButtons = items.map(item => {
      const {button, image, copy, name, description} = createChoice();
      const worn = item.id === equipped[item.slot];
      button.dataset.equipmentItem = item.id;
      button.dataset.equipped = String(worn);
      button.dataset.grade = item.gradeId;
      button.setAttribute('aria-pressed', String(item.id === selectedItemId));
      showEquipmentName(name, player.equipment, item);
      description.textContent = item.qualityLabel;
      image.dataset.equipmentItemImage = '';
      showItemImage(image, item);
      if (worn) {
        const status = document.createElement('small');
        status.className = 'equipment-item-status';
        status.textContent = 'Đang mặc';
        copy.append(status);
      }
      return button;
    });
    itemList.replaceChildren(...itemButtons);
    if (restoreItemFocus) itemList.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});

    empty.hidden = items.length > 0;
    empty.textContent = player.equipment.inventory.length
      ? 'Chưa có đồ cho ô này.'
      : 'Túi đồ đang trống. Mở Chế tạo để làm món đầu tiên từ nguyên liệu Tuyết Lang.';
  }

  function renderInspection(player, selectedItem, candidate) {
    inspect.hidden = !selectedItem;
    showItemImage(inspectImage, selectedItem);
    if (!selectedItem) return;

    const worn = selectedItem.id === player.equipment.equipped[selectedItem.slot];
    showEquipmentName(panel.querySelector('[data-equipment-name]'), player.equipment, selectedItem);
    panel.querySelector('[data-equipment-quality]').textContent = selectedItem.qualityLabel;
    panel.querySelector('[data-equipment-bonuses]').textContent = formatEquipmentBonuses(getEnhancedItemStats(player.equipment, selectedItem));
    preview.hidden = !candidate;
    feedback.hidden = true;
    equip.hidden = worn;
    equip.disabled = !candidate;
    unequip.hidden = !worn;
    unequip.disabled = !candidate;
    if (!candidate) return;

    previewHeading.textContent = worn ? 'Xem trước khi tháo' : 'Xem trước khi mặc';
    const before = comparisonStats(player.stats, player.spiritRoots);
    const after = comparisonStats(candidate.stats, player.spiritRoots);
    for (const row of statRows) {
      const key = row.dataset.equipmentStat;
      const difference = after[key] - before[key];
      const differenceCell = row.querySelector('[data-equipment-delta]');
      row.querySelector('[data-equipment-before]').textContent = formatNumber(before[key]);
      row.querySelector('[data-equipment-after]').textContent = formatNumber(after[key]);
      differenceCell.textContent = signedNumber(difference);
      differenceCell.dataset.change = difference > 0 ? 'up' : difference < 0 ? 'down' : 'same';
    }
  }

  function render(hero) {
    activeHero = hero;
    const {player} = hero;
    const {inventory, equipped} = player.equipment;
    const relic=activeArtifact(player.equipment);
    const link=panel.querySelector('[data-open-artifacts]');
    const relicImage=link.querySelector('img');
    relicImage.hidden=!relic;
    if (relic) relicImage.src=new URL('../../assets/ui/artifacts/'+relic.id+'.png',import.meta.url).href;
    link.toggleAttribute('data-empty',!relic);
    if (relic) link.style.setProperty('--bao-color',relic.color);
    else link.style.removeProperty('--bao-color');
    link.querySelector('strong').textContent=relic ? relic.name+' · Tầng '+['','I','II','III','IV','V'][relic.level] : 'Chưa mang pháp bảo';
    const art=relic && artifactSkill(relic.id,relic.level);
    link.querySelector('small').textContent=art ? 'Phím '+keyBindings.label('artifact')+' · '+art.name+' · hồi '+art.cooldown+' giây' : 'Mở Pháp Bảo để luyện và mang';
    const wornId = equipped[selectedSlot];
    renderCharacterWeapon(characterImage, heldSword, swordGrip, player, getEquipmentItem(equipped.weapon));
    panel.querySelector('[data-equipment-realm]').textContent = player.tier.label;
    panel.querySelector('[data-equipment-power]').textContent = formatNumber(totalCombatPower(player));
    characterName.textContent = player.name;
    for (const {button, image, description} of slotChoices) {
      const slot = button.dataset.equipmentSlot;
      const worn = getEquipmentItem(equipped[slot]);
      button.setAttribute('aria-pressed', String(slot === selectedSlot));
      button.dataset.equipped = String(Boolean(worn));
      button.title = worn?.qualityLabel ?? '';
      showEquipmentName(description, player.equipment, worn);
      showItemImage(image, worn);
    }

    const items = inventory.map(getEquipmentItem).filter(item => item && (!selectedSlot || item.slot === selectedSlot));
    if (!items.some(item => item.id === selectedItemId)) {
      selectedItemId = wornId ?? items[0]?.id;
    }
    const selectedItem = items.find(item => item.id === selectedItemId);
    const worn = selectedItem && selectedItem.id === equipped[selectedItem.slot];
    const candidate = selectedItem && previewEquipment(player, selectedItem.slot, worn ? null : selectedItem.id);
    renderInventory(player, items, equipped);
    renderInspection(player, selectedItem, candidate);
    renderSets(player, candidate, selectedItem);
  }

  slots.addEventListener('click', event => {
    const slot = event.target.closest('[data-equipment-slot]');
    if (!slot) return;
    selectedSlot = slot.dataset.equipmentSlot;
    selectedItemId = undefined;
    render(activeHero);
  });
  showAll.addEventListener('click', () => {
    const previousSlot = selectedSlot;
    selectedSlot = undefined;
    render(activeHero);
    const next = itemList.querySelector('[aria-pressed="true"]')
      ?? slotChoices.find(({button}) => button.dataset.equipmentSlot === previousSlot)?.button;
    next?.focus({preventScroll:true});
  });
  itemList.addEventListener('click', event => {
    const item = event.target.closest('[data-equipment-item]');
    if (!item) return;
    selectedItemId = item.dataset.equipmentItem;
    render(activeHero);
  });
  function apply(itemId) {
    const item = getEquipmentItem(selectedItemId);
    const before = calculateCombatPower(activeHero.player.stats, activeHero.player.spiritRoots);
    if (changeEquipment(item.slot, itemId)) {
      const change = calculateCombatPower(activeHero.player.stats, activeHero.player.spiritRoots) - before;
      powerChange.hidden = change === 0;
      powerChange.textContent = change ? signedNumber(change) : '';
      powerChange.dataset.change = change > 0 ? 'up' : 'down';
      render(activeHero);
      (itemId ? unequip : equip).focus({preventScroll:true});
      return;
    }
    render(activeHero);
    feedback.hidden = false;
    feedback.textContent = 'Chưa thể đổi món này. Kiểm tra túi đồ và ô trang bị.';
  }
  bagBuy.addEventListener('click', () => {
    const result = buyBagSlots?.();
    bagFeedback.hidden = false;
    bagFeedback.textContent = result
      ? `Đã mua thêm ${bagSlotsPerPurchase} ô túi (${formatNumber(result.price)} Linh Thạch). Túi giờ có ${formatNumber(result.capacity)} ô.`
      : 'Chưa thể mua thêm ô túi. Kiểm tra Linh Thạch hoặc giới hạn ' + formatNumber(bagMaxSize) + ' ô.';
    render(activeHero);
  });
  equip.addEventListener('click', () => apply(selectedItemId));
  unequip.addEventListener('click', () => apply(null));

  return hero => {
    powerChange.hidden = true;
    powerChange.textContent = '';
    render(hero);
  };
}
