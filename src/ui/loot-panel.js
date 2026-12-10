import {lootSources} from '../characters/loot-catalog.js';
import {itemDetailButton} from './item-detail.js';

export function bindLootPanel(container,{sources,filter,rewards,exchange,player,load,online}) {
  const details = document.createElement('details');
  details.className = 'loot-panel';
  const summary = document.createElement('summary');
  summary.textContent = 'Xem đồ rơi';
  details.append(summary);
  for (const id of sources) {
    const source = lootSources[id];
    const heading = document.createElement('h4');
    heading.textContent = source.name;
    const list = document.createElement('ul');
    const drops = [
      ...(source.guaranteed??[]).map(gift=>({gift})),
      ...source.separate??[],...source.bonus??[]
    ];
    for (const {gift,odds} of drops) {
      const row = document.createElement('li');
      const label = `${gift.name} ×${gift.count}`;
      row.append(gift.id.startsWith('gear:') ? label : itemDetailButton(gift.id,player,label));
      const chance = document.createElement('span');
      chance.textContent = odds===undefined?'Bảo đảm':odds.toLocaleString('vi-VN')+'%';
      row.append(chance);
      list.append(row);
    }
    details.append(heading,list);
  }
  const controls = document.createElement('div');
  controls.className = 'activity-loot-actions';
  const link = (label,open) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click',()=>{
      container.closest('dialog').close();
      open();
    });
    controls.append(button);
  };
  link('Thưởng chờ nhận',()=>rewards(filter));
  if (filter==='ice') link('Đổi thưởng Băng Mạch',()=>exchange('ice'));
  if (filter==='boss') {
    const source = lootSources['kun-boss'];
    const eligibility = document.createElement('p');
    const text = `Cần gây ${source.minDamage} sát thương · Tối đa ${source.limit} lượt thưởng mỗi ngày.`;
    eligibility.textContent = text;
    summary.after(eligibility);
    details.addEventListener('toggle',async ()=>{
      if (!details.open || !online()) return;
      try {
        const {kunLeft}=await load();
        eligibility.textContent=`${text} Hôm nay còn ${kunLeft} lượt.`;
      } catch { eligibility.textContent=text; }
    });
    link('Xem quầy đổi Bắc Minh',()=>exchange('tide'));
  }
  container.append(details,controls);
}
