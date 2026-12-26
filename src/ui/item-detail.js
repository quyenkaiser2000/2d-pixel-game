import {gradeMaterial} from './material-grade.js';
// Bảng chi tiết dùng chung cho nguyên liệu, đan dược, phù, bản vẽ, di vật và ngoại hình.
// Mọi thông tin lấy từ các bảng dữ liệu của game, nên đổi tỷ lệ hay công thức ở đó là bảng này tự đúng.
import {materialGradeName} from '../characters/material-grades.js';
import {renderGuide} from './material-guide.js';
import {canonical,recipesFor,stock as quantity} from './material-catalog.js';
import {foundationDrops,lootExchanges,lootSources,wolfQuantity} from '../characters/loot-catalog.js';
import {scrollManuals} from '../skills/sword-study.js';
import {craneSites,craneFood} from '../characters/crane.js';
import {eggById,eggPotential,petStone} from '../characters/pet-eggs.js';
import {groundByKind} from '../characters/mount-stable.js';
import {baseGrade,grades,topGrade} from '../characters/linh-thu.js';
import {harvestSites,tideExchange} from '../maps/harvest-sites.js';
import {fieldSupplies,fieldSupplyById,supplyEffectBase} from '../characters/field-supplies.js';
import {smithSupplies} from '../characters/smith-supplies.js';
import {studyPlans,relicIds} from '../characters/collections.js';
import {huntLookById} from '../characters/hunt-cosmetics.js';
import {recarveCost} from '../characters/dao-co.js';
import {alchemyMaterials,herbHarvestCooldown,herbCapacity,pillRecipes} from '../characters/alchemy.js';
import {checkinReward,dailyMilestones,milestoneRewards} from '../quests/daily-quests.js';
import {floorRewards,towerMilestones,towerShop} from '../tower/progress.js';
import {enhancementMetalId,enhancementProtectionId,equipmentMaterials,forgeRecipes,getForgeRecipe,refinementMaterialId} from '../characters/equipment.js';
import {furBonus,forgeBoosters} from '../characters/equipment-crafting.js';
import {maps} from '../maps/index.js';
import {modeOdds} from '../maps/dungeons.js';
import {huntSpecies} from '../maps/regional-hunts.js';
import {materialIcon} from './loot-icons.js';

const percent=new Intl.NumberFormat('vi-VN',{maximumFractionDigits:2});
const labels=new Map([
  ...Object.entries(alchemyMaterials),
  ...pillRecipes.map(({id,name})=>[id,name]),
  ...equipmentMaterials.map(({id,label})=>[id,label]),
  ...forgeBoosters.map(({id,label,name})=>[id,label??name??id]),
  ['linh-thach','Linh Thạch'],['alchemy:core','Yêu Đan Tuyết Lang'],['root-fragment','Mảnh linh căn']
]);
// Phần thưởng ghi 'alchemy:frost' là Hàn Tinh Dược, nằm chung kho với nguyên liệu Đan Phòng.
export const itemName=id=>id?.startsWith?.('alchemy:') && id.slice(8) in alchemyMaterials ? alchemyMaterials[id.slice(8)] : labels.get(id)??id;
const alchemyStockKey=id=>id.startsWith('alchemy:') ? id.slice(8) : id!=='frost' && id in alchemyMaterials ? id : undefined;
const mapName=id=>maps.get(id)?.name??id;
const costText=costs=>Object.entries(costs).map(([id,count])=>`${count} ${itemName(id)}`).join(' + ');
const slotLabels={title:'Danh hiệu',frame:'Khung bảng tên',sword:'Ngoại hình kiếm',trail:'Vệt bước chân',
  mountWake:'Vệt sóng linh thú',mountFin:'Vây linh thú',forge:'Hiệu ứng rèn'};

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

// Nguồn thưởng không phải quái vùng: ghi rõ bản đồ.
const sourceMaps={'van-moc':'van-moc','xich-diem':'xich-diem','thien-loi':'thien-loi','kiem-trung':'kiem-trung','hau-tho-thach-quan':'sa-mac','thanh-dang-yeu-tuong':'lien-vu','mac-tam':'lien-vu','tuyet-lang-vuong':'rung-tuyet','kiem-tu-an-gia':'tong-mon','han-khi-tran-uyen':'tong-mon','ta-hanh':'vong-trieu','trieu-tich-xa-quan':'vong-trieu','han-nguyet-tran-linh':'tong-mon','dong-phu-kiem-tu':'sa-mac','hoa-quy-ngan-nam':'dung-nham','hac-giao-do-kiep':'lien-vu','tuyet-lang':'rung-tuyet','ice-bat':'dong-bang-mach','ice-boss':'dong-bang-mach','kun-boss':'bac-minh'};
// Linh thảo và Yêu đan trong kho Đan Phòng được thưởng dưới mã 'alchemy:...'.
const sameItem=(giftId,id)=>giftId===id || id!=='frost' && id in alchemyMaterials && giftId==='alchemy:'+id;
const listNumbers=numbers=>numbers.length>6?numbers.slice(0,5).join(', ')+'…':numbers.join(', ');

// Nguồn từ Nhật Vụ, Điểm danh và Thông Thiên Tháp.
function activitySources(id) {
  const lines=[];
  const marks=dailyMilestones.filter(mark=>[1,2,3].some(band=>milestoneRewards(band,mark).some(gift=>sameItem(gift.id,id))));
  if (marks.length) lines.push(`Nhật Vụ Tông Môn · mốc ${marks.join(', ')} Cống hiến`);
  const days=Array.from({length:31},(_,index)=>index+1).filter(count=>checkinReward(count).some(gift=>sameItem(gift.id,id)));
  if (days.length) lines.push(`Điểm danh tháng · lần ${listNumbers(days)}`);
  const floors=Array.from({length:10},(_,index)=>index+1).filter(floor=>floorRewards(floor).some(gift=>sameItem(gift.id,id)));
  if (floors.length) lines.push(`Thông Thiên Tháp · thưởng tầng ${floors.join(', ')}`);
  for (const milestone of towerMilestones) if (milestone.rewards.some(gift=>sameItem(gift.id,id))) lines.push(`Thông Thiên Tháp · ${milestone.name} (tầng ${milestone.floor})`);
  for (const goods of towerShop) if (sameItem(goods.id,id)) lines.push(`Cửa hàng Thông Thiên Tháp · ${goods.cost} Điểm Thông Thiên, tối đa ${goods.limit} lần mỗi tuần`);
  return lines;
}

export function dropQuantity(sourceId,gift){
  if(sourceId!=='tuyet-lang')return '×'+gift.count;
  const amounts=[0,1,2,3].map(rank=>wolfQuantity(gift.id,rank));
  return '×'+(amounts[0]===amounts[3]?amounts[0]:amounts.join('/')+' theo cấp sói');
}
// Tỷ lệ và số lượng trong bí cảnh ghi theo Thường / Khó / Cực hạn.
export const oddsText=list=>list.map(odds=>percent.format(odds)).join('/')+'%';
export function lootEligibility(source) {
  const period=source.window==='hour'?'mỗi giờ':source.window==='run'?'mỗi lượt bí cảnh':'mỗi ngày';
  return [
    source.rankIVShare ?
      `Cấp I–III · Người kết liễu nhận thưởng. Đồng đội ở gần có thể nhận thêm phần riêng nếu góp ít nhất ${source.rankIVShare*100}% máu tối đa. Cấp IV · Ai gây sát thương từ ${source.rankIVShare*100}% máu tối đa đều nhận thưởng. Nếu không ai đạt, người gây sát thương cao nhất nhận thưởng.` :
    source.minShare ? `Gây ít nhất ${source.minShare*100}% máu tối đa của thủ lĩnh` :
      source.minDamage ? `Gây ít nhất ${source.minDamage} sát thương` :
      source.window==='hour' || source.window==='run' ? 'Thưởng cho người kết liễu' : '',
    source.limit ? `Tối đa ${source.limit} lượt thưởng ${period}` : ''
  ].filter(Boolean).join(' · ');
}

// Gom mô tả của một vật phẩm. Hàm thuần: không đụng DOM, dùng được trong test.
export function describeItem(id,player) {
  const sources=[], uses=[], exchanges=[],routes=[];
  const record=(label,target)=>{sources.push(label);routes.push({label,...target});};
  for (const site of harvestSites) for (const gift of site.gifts) if (gift.id===id) {
    const again=Number.isFinite(site.cooldown) ? `mọc lại sau ${Math.round(site.cooldown/1000)} giây` : 'nhặt một lần';
    record(`Thu thập ${site.name} · ${mapName(site.map)} · ×${gift.count} · ${again}`,{site:site.id});
  }
  if (canonical(id)==='alchemy:herb') record(`Hái ở luống thuốc Linh Dược Các · ${mapName('tong-mon')} · mỗi ${Math.round(herbHarvestCooldown/1000)} giây một cây · từ LK1 tích tối đa ${herbCapacity} cây`,{site:"herb"});
  if (id===craneFood) {
    const site=craneSites.find(s=>s.id==='hac-bai-lau');
    record(`Bãi Lau · ${mapName(site.map)} · ×3 · từ Luyện Khí tầng 4`,{site:site.id});
  }
  for (const [key,source] of Object.entries(lootSources)) {
    const notes=[];
    for (const gift of [...source.guaranteed??[],...source.extraRewards??[]]) if (sameItem(gift.id,id)) notes.push(`chắc chắn ${dropQuantity(key,gift)}`);
    for (const {odds,gift,flat} of [...source.separate??[],...source.bonus??[]]) if (sameItem(gift.id,id)) notes.push(`${oddsText(modeOdds(key,odds,flat))} · ${dropQuantity(key,gift)}`);
    for (const drop of foundationDrops(source)) if (sameItem(drop.gift.id,id)) notes.push(`${oddsText(drop.odds)} · ×${drop.gift.count} khi đã Trúc Cơ`);
    if (!notes.length) continue;
    const extra=lootEligibility(source);
    const area=huntSpecies.get(key)?.area ?? sourceMaps[key];
    const location=area?` · ${mapName(area)}`:'';
    record(`${source.name}${location} · ${notes.join(', ')}${extra?' · '+extra:''}`,{key});
  }
  for(const label of activitySources(id))record(label,{key:label.startsWith('Nhật')?'daily':label.startsWith('Điểm danh')?'checkin':'tower'});
  const brewed=fieldSupplyById.get(id);
  if (brewed) sources.push(`Luyện tại Đan Phòng · ${costText(brewed.costs)}${brewed.chance?' · tỷ lệ gốc '+percent.format(brewed.chance*100)+'%':''}`);
  const smithed=smithSupplies.find(item=>item.id===id);
  if (smithed) sources.push(smithed.costs ? `Chế ở mục Vật tư rèn · ${costText(smithed.costs)}` : smithed.source);
  for (const exchange of lootExchanges) if (exchange.gift.id===id) {
    exchanges.push(`${costText({[exchange.cost.id]:exchange.cost.count})}`+
      ` · ${exchange.counter==='tide' ? `${tideExchange.name}, ${mapName(tideExchange.map)}` : 'Bảng thưởng săn quái'}`);
  }
  if (!sources.length && !exchanges.length) {
    const fallback=equipmentMaterials.find(item=>item.id===id)?.source;
    if (fallback) sources.push(fallback);
  }

  if (brewed) uses.push(`${brewed.description} Hồi chiêu chung ${['hp','qi','stamina','bleed','cold','heat','poison'].includes(supplyEffectBase(brewed.effect))?'30':'45'} giây.`);
  const look=huntLookById.get(id);
  if (look) uses.push(`Trang bị trong Nhân vật → Ngoại trang để hiện ${slotLabels[look.slot]?.toLowerCase()??'ngoại hình'} trong game.`);
  const plan=studyPlans.find(item=>item.id===id);
  if (plan) uses.push(plan.retired ? 'Bản vẽ này đã ngừng sử dụng.' :
    `Học một lần: tăng 5% tỷ lệ rèn ${getForgeRecipe(plan.recipe)?.name??plan.recipe}.`);
  if (id===petStone) uses.push('Dùng cho mọi việc nâng cấp linh thú: tiến hóa, nâng phẩm, rèn và cường hóa đồ.');
  if (id===craneFood) uses.push('Cho linh thú ăn để tăng kinh nghiệm và thân mật.');
  const egg=eggById(id);
  if (egg) {
    const {label,names}=groundByKind(egg.kind);
    uses.push(`Mở ra ${names[0]} phẩm ${grades[baseGrade[egg.kind]]}, nâng được tới phẩm ${grades[topGrade(egg.kind)]}. Tố chất và tư chất ngẫu nhiên, cần một ô linh thú trống.`,
      `Đã có ${label} thì cho ăn trứng dư, mỗi quả tăng tới ${eggPotential*4} tư chất.`);
  }
  if (relicIds.includes(id)) uses.push('Mang đủ bốn di vật tới Thủ các ở Tàng Vân Các để nhận 75 Linh Thạch.');
  if (id===enhancementMetalId) uses.push('Cường hóa trang bị. Mỗi cấp cần thêm Linh Thiết.');
  if (id===enhancementProtectionId) uses.push('Giữ cấp cường hóa khi cường hóa thất bại.');
  for (const {name,count} of scrollManuals(id)) uses.push(`Tham Ngộ ${name} · cần ${count}, chỉ mất khi thành công`);
  if (id===refinementMaterialId) uses.push('Tinh luyện trang bị Thượng phẩm lên Cực phẩm.');
  const booster=forgeBoosters.find(item=>item.id===id);
  if (booster) uses.push(`Trợ chế: +${booster.bonus}% tỷ lệ thành công khi rèn đồ cùng phẩm.`);
  if(id==='tuyet-vi-mao') uses.push('Chế tạo trang bị · Dùng 1 mỗi lần để cộng '+furBonus+' điểm % thành công, tối đa 100%.');
  if(id==='bang-tam-ti') uses.push('Chế tạo trang bị · Khi thất bại, mất 1 sợi để giữ nguyên liệu công thức. Không giữ vật phẩm trợ chế.');
  const notes=[...uses];
  if(id==='root-fragment')notes.push('Mở thêm linh căn ở Luyện Khí · 3 mảnh','Dung hợp hành mới vào Đạo Cơ khi đã Trúc Cơ · 4 đến 8 mảnh','Khắc lại Đạo Văn · '+recarveCost.fragments+' mảnh');
  if(id==='frost')notes.push('Hàn Tinh dùng để rèn. Đan Phòng dùng Hàn Tinh Dược.');
  if(id==='alchemy:frost')notes.push('Hàn Tinh Dược thuộc kho Đan Phòng. Hàn Tinh thường thuộc kho rèn.');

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
  }

  const recipes=recipesFor(player);
  for(const row of recipes){
    if(row.costs[canonical(id)] && !['alchemy','craft','smith'].includes(row.page))uses.push(row.action+' '+row.name);
  }
  for(const text of uses)if(text.startsWith('Đổi '))notes.push(text);
  return {id,name:itemName(id),kind:kindOf(id),stock:quantity(player,id),sources,uses,exchanges,routes,notes,recipes};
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
  const grade=materialGradeName(id);
  if(grade){
    gradeMaterial(icon,id,'icon');
    gradeMaterial(name,id);
    const badge=Object.assign(document.createElement('span'),{className:'mg-grade',textContent:grade});
    kind.prepend(gradeMaterial(badge,id));
  }
  copy.append(name,kind);
  const close=Object.assign(document.createElement('button'),{type:'button',textContent:'Đóng'});
  close.addEventListener('click',()=>box.close());
  if (icon.dataset.grade) {
    const frame = document.createElement('span');
    frame.className = 'equipment-icon-frame';
    frame.append(icon);
    header.append(frame, copy, close);
  } else {
    header.append(icon, copy, close);
  }
  const body = document.createElement('div');
  if (options.content) options.content(body);
  else if(!renderGuide(body,info,player)) body.append(
    section('Nguồn kiếm',info.sources,'Chưa có nguồn kiếm trong bản này.'),
    section('Công dụng',info.uses,'Chưa có công dụng.'),
    ...(info.exchanges.length ? [section('Nơi đổi',info.exchanges,'')] : []));
  box.classList.toggle('mg-detail',!!body.querySelector('.mg-grid'));
  box.replaceChildren(header,body);box.scrollTop=0;
  if (!box.open) box.showModal();
  close.focus();
}

// Nút bọc icon và tên; bấm vào mở bảng chi tiết.
export function itemDetailButton(id,getPlayer,...content) {
  const button=document.createElement('button');
  button.type='button';
  button.className='item-detail-trigger';
  button.title='Xem chi tiết '+itemName(id);
  gradeMaterial(button,id);
  button.append(materialIcon(id),...content);
  button.addEventListener('click',()=>openItemDetail(id,getPlayer()));
  return button;
}
