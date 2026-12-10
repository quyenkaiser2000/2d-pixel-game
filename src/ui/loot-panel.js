import {materialIcon} from './loot-icons.js';
import {lootExchanges,lootSources} from '../characters/loot-catalog.js';

const number=new Intl.NumberFormat('vi-VN');
const giftsText=gifts=>gifts.map(({name,count})=>`${number.format(count)} ${name}`).join(' · ');

export function bindLootPanel(container,{sources,online,load,submit,balance}) {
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
    group.textContent=source.name+guaranteed+(odds?` · ${odds}`:'');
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
  function row(label,action,disabled=false,iconId) {
    const item=document.createElement('li');
    const copy=document.createElement('span');
    copy.textContent=label;
    const button=document.createElement('button');
    button.type='button';
    button.textContent=action.label;
    button.disabled=disabled || busy;
    button.addEventListener('click',()=>void change(action));
    if (iconId) item.append(materialIcon(iconId));
    item.append(copy,button);
    return item;
  }

  function render() {
    refreshButton.disabled=busy || !online();
    if (!state) { actions.replaceChildren(); return; }
    const coins=new Set(sources.flatMap(id=>lootSources[id].guaranteed??[]).map(({id})=>id));
    const claims=state.receipts.filter(({source})=>sources.includes(source)).map(({id,source,gifts})=>
      row(`${lootSources[source].name} · ${giftsText(gifts)}`,{id,label:'Nhận',action:'claim'},false,gifts[0]?.id));
    const exchanges=lootExchanges.filter(({cost})=>coins.has(cost.id)).map(({id,cost,gift,unique,extra})=>{
      const held=balance(cost.id), owned=unique&&balance(gift.id)>0;
      const extraCost=extra?` + ${balance(extra.id)}/${extra.count} ${extra.name}`:'';
      return row(`${gift.name} · ${held}/${cost.count} ${cost.name}${extraCost}`,
        {id,label:owned?'Đã sở hữu':'Đổi',action:'exchange'},owned || held<cost.count || Boolean(extra && balance(extra.id)<extra.count),gift.id.startsWith('gear:')?cost.id:gift.id);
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

  async function change({action,id}) {
    if (busy) return;
    busy=true;
    render();
    try {
      const result=await submit({action,id});
      if (!result) throw new Error('Đang lưu tiến độ. Hãy thử lại.');
      status.textContent=`Đã nhận ${giftsText(result.gifts)}.`;
      if (action==='claim') state.receipts=state.receipts.filter(receipt=>receipt.id!==id);
    } catch (error) { status.textContent=error.message; }
    finally { busy=false; render(); }
  }

  details.addEventListener('toggle',()=>{ if (details.open) void refresh(); });
  refreshButton.addEventListener('click',()=>void refresh());
}
