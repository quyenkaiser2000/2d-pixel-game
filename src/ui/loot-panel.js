import {getEquipmentItem,getEnhancementLevel} from '../characters/equipment.js';
import {materialIcon} from './loot-icons.js';
import {itemDetailButton} from './item-detail.js';
import {lootExchanges,lootSources} from '../characters/loot-catalog.js';

const number=new Intl.NumberFormat('vi-VN');
const giftsText=gifts=>gifts.map(({name,count})=>`${number.format(count)} ${name}`).join(' · ');

export function bindLootPanel(container,{sources,online,load,submit,balance,getPlayer}) {
  const details=document.createElement('details');
  details.className='loot-panel';
  const summary=document.createElement('summary');
  summary.textContent='Đồ rơi và đổi thưởng';
  const rules=document.createElement('div');
  for (const id of sources) {
    const source=lootSources[id];
    const group=document.createElement('p');
    const guaranteed=source.guaranteed?.length?` · Bảo đảm ${giftsText(source.guaranteed)}`:'';
    const odds=[...source.separate??[],...source.bonus??[]].map(({odds,gift})=>`${gift.name} ${number.format(odds)}%`).join(' · ');
    const limit=source.window==='hour'?` · Chỉ người kết liễu, tối đa ${source.limit} lượt/giờ`:'';
    group.textContent=source.name+guaranteed+(odds?` · ${odds}`:'')+limit;
    rules.append(group);
  }
  if (sources.includes('kun-boss')) {
    const eligibility=document.createElement('p');
    eligibility.textContent=`Cần gây ít nhất ${lootSources['kun-boss'].minDamage} sát thương. Mỗi ngày có ${lootSources['kun-boss'].limit} lượt thưởng. Đổi Vảy ở Trấn Vọng Triều.`;
    rules.append(eligibility);
  }
  if (sources.length>4) {
    const dropTable=document.createElement('details');
    const dropSummary=document.createElement('summary');
    dropSummary.textContent='Xem bảng đồ rơi';
    dropTable.append(dropSummary,...rules.childNodes);
    rules.append(dropTable);
  }
  const status=document.createElement('p');
  status.setAttribute('role','status');
  const actions=document.createElement('ul');
  const refreshButton=document.createElement('button');
  refreshButton.type='button';
  refreshButton.textContent='Làm mới phần thưởng';
  details.append(summary,rules,status,actions,refreshButton);
  container.append(details);

  let state,busy=false;
  const chosenBases=new Map();
  function row(label,action,disabled=false,iconId,select) {
    const item=document.createElement('li');
    const copy=document.createElement('span');
    copy.textContent=label;
    const button=document.createElement('button');
    button.type='button';
    button.textContent=action.label;
    button.disabled=disabled || busy;
    button.addEventListener('click',()=>void change(action));
    if (iconId?.startsWith('gear:')) item.append(materialIcon(iconId));
    else if (iconId) item.append(itemDetailButton(iconId,()=>getPlayer?.()));
    item.append(copy);
    if (select) item.append(select);
    item.append(button);
    return item;
  }

  function render() {
    refreshButton.disabled=busy || !online();
    if (!state) { actions.replaceChildren(); return; }
    const coins=new Set(sources.flatMap(id=>lootSources[id].guaranteed??[]).map(({id})=>id));
    const claims=state.receipts.filter(({source})=>sources.includes(source)).map(({id,source,gifts})=>
      row(`${lootSources[source].name} · ${giftsText(gifts)}`,{id,label:'Nhận',action:'claim'},false,gifts[0]?.id));
    const exchanges=lootExchanges.filter(({cost})=>coins.has(cost.id)).map(({id,cost,gift,unique,extra,requires})=>{
      const held=balance(cost.id), owned=unique&&balance(gift.id)>0;
      const extraCost=extra?` + ${balance(extra.id)}/${extra.count} ${extra.name}`:'';
      const equipment=getPlayer?.()?.equipment;
      let select,targetId;
      if (requires) {
        select=document.createElement('select');
        select.setAttribute('aria-label','Món Vọng Triều dùng để nâng '+gift.name);
        const choices=(equipment?.inventory??[]).filter(itemId=>getEquipmentItem(itemId)?.blueprintId===requires);
        select.append(new Option('Chọn món Vọng Triều',''),...choices.map(itemId=>{
          const item=getEquipmentItem(itemId);
          return new Option(`${item.name} · ${item.qualityLabel} +${getEnhancementLevel(equipment,itemId)}`,itemId);
        }));
        targetId=choices.includes(chosenBases.get(id))?chosenBases.get(id):'';
        select.value=targetId;
        select.disabled=busy || !choices.length;
        select.addEventListener('change',()=>{chosenBases.set(id,select.value);render();});
      }
      return row(`${gift.name} · ${held}/${cost.count} ${cost.name}${extraCost}`,
        {id,label:owned?'Đã sở hữu':requires?'Nâng':'Đổi',action:'exchange',targetId},
        owned || held<cost.count || Boolean(extra && balance(extra.id)<extra.count) || Boolean(requires && !targetId),
        gift.id.startsWith('gear:')?cost.id:gift.id,select);
    });
    actions.replaceChildren(...claims,...exchanges);
  }

  async function refresh() {
    if (busy) return;
    if (!online()) { status.textContent='Đăng nhập để nhận hoặc đổi thưởng.'; render(); return; }
    busy=true;
    render();
    try {
      state=await load();
      status.textContent=sources.includes('kun-boss')?`Còn ${state.kunLeft} lượt thưởng hôm nay.`:
        (state.receipts.some(({source})=>sources.includes(source))?'':'Chưa có phần thưởng chờ nhận.');
    } catch (error) { status.textContent=error.message; }
    finally { busy=false; render(); }
  }

  async function change({action,id,targetId}) {
    if (busy) return;
    busy=true;
    render();
    try {
      const result=await submit({action,id,targetId:targetId||undefined});
      if (!result) throw new Error('Đang lưu tiến độ. Hãy thử lại.');
      status.textContent=`Đã nhận ${giftsText(result.gifts)}.`;
      if (action==='claim') state.receipts=state.receipts.filter(receipt=>receipt.id!==id);
    } catch (error) { status.textContent=error.message; }
    finally { busy=false; render(); }
  }

  details.addEventListener('toggle',()=>{ if (details.open) void refresh(); });
  refreshButton.addEventListener('click',()=>void refresh());
}
