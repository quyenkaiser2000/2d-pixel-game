import {foundationDrops,lootSources} from '../characters/loot-catalog.js';
import {itemDetailButton,lootEligibility,oddsText} from './item-detail.js';

export function bindLootPanel(container,{sources,filter,rewards,exchange,player,load,online}) {
  const details = document.createElement('details');
  details.className = 'loot-panel';
  const summary = document.createElement('summary');
  summary.textContent = 'Xem đồ rơi';
  details.append(summary);
  // Khung bảng không giãn thêm, nên mở danh sách thì cuộn tới cho người chơi thấy ngay.
  details.addEventListener('toggle',()=>{
    summary.textContent=details.open ? '‹ Đóng đồ rơi' : 'Xem đồ rơi';
    if (details.open) details.scrollIntoView({block:'nearest'});
  });
  for (const id of sources) {
    const source = lootSources[id];
    const heading = document.createElement('h4');
    const mark=el=>{if(filter==='ice')el.dataset.dropSource=id.startsWith('ice-')?'dong-bang-mach':id;};
    mark(heading);
    heading.textContent = source.name;
    const list = document.createElement('ul');
    mark(list);
    const drops = [
      ...(source.guaranteed??[]).map(gift=>({gift})),
      ...foundationDrops(source).map(drop=>({gift:drop.gift,share:oddsText(drop.odds)})),
      ...source.separate??[],...source.bonus??[]
    ];
    for (const {gift,odds,share,flat} of drops) {
      const row = document.createElement('li');
      const label = `${gift.name} ×${gift.count}`;
      row.append(itemDetailButton(gift.id,player,label));
      const chance = document.createElement('span');
      chance.textContent = share?'Trúc Cơ · '+share:odds===undefined?'Bảo đảm':odds.toLocaleString('vi-VN')+'%';
      if(filter==='ice' && id!=='ice-bat' && odds!==undefined && !flat) chance.dataset.iceOdds=odds;
      row.append(chance);
      list.append(row);
    }
    details.append(heading);
    const rule=lootEligibility(source);
    if ((rule && filter!=='boss') || id==='ice-boss') {
      const note=document.createElement('p');
      note.textContent=id==='ice-boss' ? 'Gây ít nhất 50 sát thương lên thủ lĩnh và chưa bị loại. Hết lượt chỉ được hỗ trợ, không nhận thưởng hoặc mở mức mới.' :
        id==='ice-bat' ? 'Tối đa 3 lần mỗi phòng và 9 lần mỗi ngày khi còn lượt thưởng.' : rule;
      mark(note);details.append(note);
    }
    details.append(list);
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
    return button;
  };
  link('Thưởng chờ nhận',()=>rewards(filter));
  if (filter==='ice') link('Đổi ngoại trang Băng Mạch',()=>exchange('ice')).dataset.dropSource='dong-bang-mach';
  if (filter==='boss') {
    const source = lootSources['kun-boss'];
    const eligibility = document.createElement('p');
    const text=lootEligibility(source);
    eligibility.textContent=text;
    container.prepend(eligibility);
    async function refresh() {
      if (!online()) return;
      try {
        const {kunLeft}=await load();
        eligibility.textContent=`${text} · Hôm nay còn ${kunLeft} lượt.`;
      } catch { eligibility.textContent=text; }
    }
    const dialog=container.closest('dialog');
    const observer=new MutationObserver(()=>{ if (dialog.open) void refresh(); });
    observer.observe(dialog,{attributes:true,attributeFilter:['open']});
    details.addEventListener('toggle',()=>{ if (details.open) void refresh(); });
    link('Xem quầy đổi Bắc Minh',()=>exchange('tide'));
  }
  container.append(details,controls);
}
