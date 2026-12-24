import {playCombatCue} from '../effects/combat-sound.js';
import {gradeMaterial} from './material-grade.js';
import {alchemyMaterials, pillRecipes} from '../characters/alchemy.js';
import {equipmentMaterials, getEquipmentItem} from '../characters/equipment.js';
import {forgeBoosters} from '../characters/equipment-crafting.js';
import {showItemImage} from './equipment-panel.js';
import {formatNumber} from './hud.js';
import {materialIconUrl} from './loot-icons.js';
import {craneProgress} from '../characters/crane.js';
import {bagExtraKey} from '../characters/player-save.js';

const materials = new Map([...equipmentMaterials, ...forgeBoosters].map(({id, label}) => [id, label]));
const alchemyLabels = Object.fromEntries([
  ...Object.entries(alchemyMaterials).map(([id,label]) => [`alchemy-${id}`, label]),
  ...pillRecipes.map(({id,name}) => [`alchemy-${id}`, name]),
  ['manh-linh-can','Mảnh Linh Căn']
]);
const craneRecords = new Set(Object.values(craneProgress));
// Nguyên liệu và đan luyện đan dùng biểu tượng riêng trong Đan Phòng (Hàn tinh dùng chung biểu tượng của Chế tạo).
const alchemyIcons = new Map([...['herb','core','tuyet-lien','bang-tam','tru-dam','nhap-mon','so-ky','trung-ky','hau-ky','ho-mach','truc-co'].map(id =>
  [`alchemy-${id}`, new URL(`../../assets/ui/alchemy/${id}.png`, import.meta.url).href]),
  ['alchemy-frost', new URL('../../assets/ui/alchemy/frost.png', import.meta.url).href]]);
const visibleMs = 4000;
const entryDelay = 150;

export function bindRewardToasts(region, shell) {
  const stack = region.firstElementChild;
  const queue = [];
  const timers = new Map();
  let nextEntry, observedPlayer, inventory, balances;

  function syncLayer(raise = false) {
    if (!stack.children.length || !region.showPopover) return;
    if (raise && region.matches(':popover-open')) region.hidePopover();
    if (!region.matches(':popover-open')) region.showPopover();
  }

  function remove(row) {
    clearTimeout(timers.get(row));
    timers.delete(row);
    row.remove();
    if (!stack.children.length && region.hidePopover && region.matches(':popover-open')) region.hidePopover();
  }

  function trim() {
    while (stack.firstElementChild && stack.offsetHeight - stack.firstElementChild.offsetHeight >= region.clientHeight) {
      remove(stack.firstElementChild);
    }
  }

  function showNext() {
    nextEntry = undefined;
    if (!queue.length) return;
    const {id,label, amount, icon, item, tone} = queue.shift();
    const row = document.createElement('li');
    const image = document.createElement('img');
    const copy = document.createElement('span');
    const quantity = document.createElement('strong');
    row.dataset.rewardTone = tone ?? 'item';
    image.alt = '';
    image.hidden = !item && !icon;
    if (item) showItemImage(image, item);
    else if (icon) image.src = icon;
    quantity.textContent = '+' + formatNumber(amount);
    copy.textContent = label;
    gradeMaterial(image,id,'icon');
    gradeMaterial(copy,id);
    row.append(image, quantity, copy);

    const previous = [...stack.children].map(node => [node, node.getBoundingClientRect().top]);
    stack.append(row);
    syncLayer();
    trim();
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      for (const [node, top] of previous) {
        if (!node.isConnected) continue;
        const offset = top - node.getBoundingClientRect().top;
        if (offset) node.animate([{transform:`translateY(${offset}px)`}, {transform:'none'}],
          {duration:135, easing:'ease-out'});
      }
    }
    timers.set(row, setTimeout(() => {
      row.dataset.expired = '';
      timers.set(row, setTimeout(() => remove(row), 180));
    }, visibleMs));
    if (queue.length) nextEntry = setTimeout(showNext, entryDelay);
  }

  // Một đợt nhận đồ chỉ kêu một tiếng, lấy theo món quý nhất.
  function chime(rewards) {
    const got=rewards.filter(({label,amount})=>label && amount>0);
    if (!got.length) return;
    const rare=got.some(({item})=>item && ['dia','thien'].includes(item.rankId));
    playCombatCue(rare ? 'loot-rare' : got.every(({id})=>id==='linh-thach') ? 'stones' : got.length>2 ? 'reward' : 'loot');
  }

  function show(rewards) {
    chime(rewards);
    for (const reward of rewards) {
      if (reward.label && Number.isFinite(reward.amount) && reward.amount > 0) queue.push(reward);
    }
    if (nextEntry === undefined && queue.length) {
      showNext();
      // Preserve spacing for rewards delivered by separate, closely timed actions.
      nextEntry ??= setTimeout(showNext, entryDelay);
    }
  }

  function receivedItem(item) {
    return {label:`${item.name} · ${item.qualityLabel}`, amount:1, item};
  }

  function scan(player, held = []) {
    if (!player) return;
    const previousInventory = inventory;
    const previousBalances = balances;
    inventory = new Set(player.equipment.inventory);
    balances = new Map(Object.entries(player.equipment.materials));
    balances.set('linh-thach', player.currency.linhThach);
    balances.set('manh-linh-can', player.cultivation.initiation.rootFragments ?? 0);
    balances.set('truc-co-dan', player.cultivation.breakthroughPills);
    const {alchemy} = player.cultivation.initiation;
    for (const [id, amount] of Object.entries({...alchemy.materials, ...alchemy.pills})) balances.set(`alchemy-${id}`, amount);
    if (observedPlayer !== player) {
      observedPlayer = player;
      return;
    }
    const rewards = [];
    for (const [id, amount] of balances) {
      if (id === bagExtraKey || craneRecords.has(id)) continue;
      const gained = amount - (previousBalances.get(id) ?? 0);
      if (gained <= 0) continue;
      const currency = id === 'linh-thach';
      const label = currency ? 'Linh Thạch' : id === 'truc-co-dan' ? 'Trúc Cơ Đan' : materials.get(id) ?? alchemyLabels[id] ?? id;
      const icon = currency || materials.has(id) || id==='manh-linh-can'
        ? materialIconUrl(id==='manh-linh-can'?'root-fragment':id) : alchemyIcons.get(id);
      rewards.push({id,label, amount:gained, icon, tone:currency ? 'currency' : 'material'});
    }
    for (const id of inventory) {
      if (previousInventory.has(id) || held.includes(id)) continue;
      const item = getEquipmentItem(id);
      if (item) rewards.push(receivedItem(item));
    }
    show(rewards);
  }

  const dialogs = new MutationObserver(entries => {
    if (entries.some(({target}) => target instanceof HTMLDialogElement)) syncLayer(true);
  });
  dialogs.observe(shell, {subtree:true, attributes:true, attributeFilter:['open']});
  const resize = new ResizeObserver(() => { if (stack.children.length) trim(); });
  resize.observe(region);
  return {show, scan, collect:items => show(items.map(receivedItem))};
}
