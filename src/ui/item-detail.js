// Bảng chi tiết dùng chung cho nguyên liệu, đan dược, phù, bản vẽ, di vật và ngoại hình.
// Mọi thông tin lấy từ các bảng dữ liệu của game, nên đổi tỷ lệ hay công thức ở đó là bảng này tự đúng.
import {lootExchanges,lootSources} from '../characters/loot-catalog.js';
import {harvestSites,tideExchange} from '../maps/harvest-sites.js';
import {fieldSupplies,fieldSupplyById} from '../characters/field-supplies.js';
import {smithSupplies} from '../characters/smith-supplies.js';
import {studyPlans,relicIds} from '../characters/collections.js';
import {huntLookById} from '../characters/hunt-cosmetics.js';
import {alchemyMaterials,pillRecipes} from '../characters/alchemy.js';
import {enhancementMetalId,enhancementProtectionId,equipmentMaterials,forgeRecipes,getForgeRecipe,refinementMaterialId} from '../characters/equipment.js';
import {forgeBoosters} from '../characters/equipment-crafting.js';
import {maps} from '../maps/index.js';
import {huntSpecies} from '../maps/regional-hunts.js';
import {materialIcon} from './loot-icons.js';

const percent=new Intl.NumberFormat('vi-VN',{maximumFractionDigits:2});
const labels=new Map([
  ...Object.entries(alchemyMaterials),
  ...equipmentMaterials.map(({id,label})=>[id,label]),
  ...forgeBoosters.map(({id,label,name})=>[id,label??name??id]),
  ['linh-thach','Linh Thạch'],['alchemy:core','Yêu Đan Tuyết Lang'],['root-fragment','Mảnh linh căn']
]);
// Phần thưởng ghi 'alchemy:frost' là Hàn tinh luyện đan, nằm chung kho với nguyên liệu Đan Phòng.
export const itemName=id=>id==='alchemy:frost'?alchemyMaterials.frost:labels.get(id)??id;
const alchemyStockKey=id=>id.startsWith('alchemy:') ? id.slice(8) : id!=='frost' && id in alchemyMaterials ? id : undefined;
const mapName=id=>maps.get(id)?.name??id;
const costText=costs=>Object.entries(costs).map(([id,count])=>`${count} ${itemName(id)}`).join(' + ');
const slotLabels={title:'Danh hiệu',frame:'Khung chân dung',cloak:'Áo choàng',sword:'Ngoại hình kiếm',trail:'Vệt bước chân',
  mountWake:'Vệt sóng thú cưỡi',mountFin:'Vây thú cưỡi',forge:'Hiệu ứng rèn'};

function kindOf(id) {
  if (fieldSupplyById.has(id)) return fieldSupplyById.get(id).id.endsWith('-phu') ? 'Phù' : 'Đan dược · đồ tiêu hao';
  if (huntLookById.has(id)) return 'Ngoại hình · '+(slotLabels[huntLookById.get(id).slot]??'trang trí');
  if (studyPlans.some(plan=>plan.id===id)) return 'Bản vẽ';
  if (relicIds.includes(id)) return 'Di vật';
  if (smithSupplies.some(item=>item.id===id) || forgeBoosters.some(item=>item.id===id) ||
      [enhancementMetalId,enhancementProtectionId,refinementMaterialId].includes(id)) return 'Vật tư chế tạo và rèn';
  if (alchemyStockKey(id)) return 'Nguyên liệu Đan Phòng';
  return 'Nguyên liệu';
}

export function lootEligibility(source) {
  const period=source.window==='hour'?'mỗi giờ':source.window==='run'?'mỗi lượt bí cảnh':'mỗi ngày';
  return [
    source.minShare ? `Gây ít nhất ${source.minShare*100}% máu tối đa của thủ lĩnh` :
      source.minDamage ? `Gây ít nhất ${source.minDamage} sát thương` :
      source.window==='hour' || source.window==='run' ? 'Thưởng cho người kết liễu' : '',
    source.limit ? `Tối đa ${source.limit} lượt thưởng ${period}` : ''
  ].filter(Boolean).join(' · ');
}

// Gom mô tả của một vật phẩm. Hàm thuần: không đụng DOM, dùng được trong test.
export function describeItem(id,player) {
  const sources=[], uses=[], exchanges=[];
  for (const site of harvestSites) for (const gift of site.gifts) if (gift.id===id) {
    const again=Number.isFinite(site.cooldown) ? `mọc lại sau ${Math.round(site.cooldown/1000)} giây` : 'nhặt một lần';
    sources.push(`Thu thập ${site.name} · ${mapName(site.map)} · ×${gift.count} · ${again}`);
  }
  for (const [key,source] of Object.entries(lootSources)) {
    const notes=[];
    for (const gift of [...source.guaranteed??[],...source.extraRewards??[]]) if (gift.id===id) notes.push(`chắc chắn ×${gift.count}`);
    for (const {odds,gift} of [...source.separate??[],...source.bonus??[]]) if (gift.id===id) notes.push(`${percent.format(odds)}%`);
    if (!notes.length) continue;
    const extra=lootEligibility(source);
    const area=huntSpecies.get(key)?.area;
    const location=area?` · ${mapName(area)}`:'';
    sources.push(`${source.name}${location} · ${notes.join(', ')}${extra?' · '+extra:''}`);
  }
  const brewed=fieldSupplyById.get(id);
  if (brewed) sources.push(`Luyện tại Đan Phòng · ${costText(brewed.costs)}`);
  const smithed=smithSupplies.find(item=>item.id===id);
  if (smithed) sources.push(smithed.costs ? `Chế ở mục Vật tư rèn · ${costText(smithed.costs)}` : smithed.source);
  for (const exchange of lootExchanges) if (exchange.gift.id===id) {
    exchanges.push(`${costText({[exchange.cost.id]:exchange.cost.count,...exchange.extra && {[exchange.extra.id]:exchange.extra.count}})}`+
      ` · ${exchange.counter==='tide' ? `${tideExchange.name}, ${mapName(tideExchange.map)}` : 'Bảng thưởng săn quái'}`);
  }
  if (!sources.length && !exchanges.length) {
    const fallback=equipmentMaterials.find(item=>item.id===id)?.source;
    if (fallback) sources.push(fallback);
  }

  if (brewed) uses.push(`${brewed.description} Hồi chiêu chung ${['hp','qi','stamina','bleed','cold','heat','poison'].includes(brewed.effect)?'30':'45'} giây.`);
  const look=huntLookById.get(id);
  if (look) uses.push(`Trang bị trong Nhân vật → Ngoại trang để hiện ${slotLabels[look.slot]?.toLowerCase()??'ngoại hình'} trong game.`);
  const plan=studyPlans.find(item=>item.id===id);
  if (plan) uses.push(plan.exchange ?
    'Mở nâng Hộ Uyển Băng Mạch từ Thượng lên Cực phẩm, giữ toàn bộ cấp rèn. Xem tại Đổi thưởng → Băng Mạch.' :
    `Học một lần: tăng 5% tỷ lệ rèn ${getForgeRecipe(plan.recipe)?.name??plan.recipe}.`);
  if (relicIds.includes(id)) uses.push('Mang đủ bốn di vật tới Thủ các ở Tàng Vân Các để nhận 75 Linh Thạch.');
  if (id===enhancementMetalId) uses.push('Cường hóa trang bị. Mỗi cấp cần thêm Linh Thiết.');
  if (id===enhancementProtectionId) uses.push('Giữ cấp cường hóa khi cường hóa thất bại.');
  if (id===refinementMaterialId) uses.push('Tinh luyện trang bị Thượng phẩm lên Cực phẩm.');
  const booster=forgeBoosters.find(item=>item.id===id);
  if (booster) uses.push(`Trợ chế: +${booster.bonus}% tỷ lệ thành công khi rèn đồ cùng phẩm.`);
  const alchemyKey=alchemyStockKey(id);
  for (const recipe of pillRecipes) if (alchemyKey && recipe.costs[alchemyKey]) uses.push(`Luyện ${recipe.name} · cần ${recipe.costs[alchemyKey]}`);
  const supplyKey=alchemyKey==='frost'?'alchemy:frost':alchemyKey??id;
  for (const supply of fieldSupplies) if (supply.costs[supplyKey]) uses.push(`Luyện ${supply.name} · cần ${supply.costs[supplyKey]}`);
  for (const item of smithSupplies) if (item.costs?.[id]) uses.push(`Chế ${item.name} · cần ${item.costs[id]}`);
  const forged=forgeRecipes.filter(recipe=>recipe.recipe[id]);
  if (forged.length) {
    const names=forged.slice(0,6).map(recipe=>`${recipe.name} (${recipe.recipe[id]})`);
    uses.push(`Rèn ${names.join(', ')}${forged.length>6?` và ${forged.length-6} món khác`:''}`);
  }
  for (const exchange of lootExchanges) {
    if (exchange.cost.id===id) uses.push(`Đổi ${exchange.gift.name} · cần ${exchange.cost.count}`);
    else if (exchange.extra?.id===id) uses.push(`Đổi ${exchange.gift.name} · kèm ${exchange.extra.count}`);
  }

  const stock=!player ? undefined : alchemyKey
    ? player.cultivation?.initiation?.alchemy?.materials?.[alchemyKey]
    : player.equipment?.materials?.[id];
  return {id,name:itemName(id),kind:kindOf(id),stock:stock??0,sources,uses,exchanges};
}

let dialog;
function ensureDialog() {
  if (dialog) return dialog;
  dialog=document.createElement('dialog');
  dialog.className='item-detail';
  dialog.setAttribute('aria-labelledby','item-detail-name');
  dialog.addEventListener('click',event=>{ if (event.target===dialog) dialog.close(); });
  document.body.append(dialog);
  return dialog;
}

function section(title,lines,empty) {
  const block=document.createElement('section');
  const heading=document.createElement('h4');
  heading.textContent=title;
  block.append(heading);
  if (!lines.length) {
    const note=document.createElement('p');
    note.textContent=empty;
    block.append(note);
    return block;
  }
  const list=document.createElement('ul');
  list.append(...lines.map(text=>Object.assign(document.createElement('li'),{textContent:text})));
  block.append(list);
  return block;
}

export function closeItemDetail() {
  if (dialog?.open) dialog.close();
}

export function openItemDetail(id,player,options={}) {
  const info=options.info ?? describeItem(id,player);
  const box=ensureDialog();
  const header=document.createElement('header');
  const icon=options.image ?? materialIcon(id);
  icon.width=icon.height=96;
  const copy=document.createElement('div');
  const name=Object.assign(document.createElement('h3'),{id:'item-detail-name',textContent:info.name});
  const kind=Object.assign(document.createElement('p'),{textContent:info.subtitle ?? `${info.kind} · Đang có ${info.stock}`});
  copy.append(name,kind);
  const close=Object.assign(document.createElement('button'),{type:'button',textContent:'Đóng'});
  close.addEventListener('click',()=>box.close());
  header.append(icon,copy,close);
  const body = document.createElement('div');
  if (options.content) options.content(body);
  else body.append(
    section('Nguồn kiếm',info.sources,'Chưa có nguồn kiếm trong bản này.'),
    section('Công dụng',info.uses,'Chưa có công dụng.'),
    ...(info.exchanges.length ? [section('Nơi đổi',info.exchanges,'')] : []));
  box.replaceChildren(header,body);
  if (!box.open) box.showModal();
  close.focus();
}

// Nút bọc icon và tên; bấm vào mở bảng chi tiết.
export function itemDetailButton(id,getPlayer,...content) {
  const button=document.createElement('button');
  button.type='button';
  button.className='item-detail-trigger';
  button.title='Xem chi tiết '+itemName(id);
  button.append(materialIcon(id),...content);
  button.addEventListener('click',()=>openItemDetail(id,getPlayer()));
  return button;
}
