import {wardrobePreview} from '../characters/heroine-previews.js';
import {getEquipmentItem,getEnhancementLevel} from '../characters/equipment.js';
import {showItemImage} from './equipment-panel.js';
import {spiritRoots} from '../characters/spirit-roots.js';

const node=(tag,text='')=>{
  const n=document.createElement(tag);
  n.textContent=text;
  return n;
};
const rarity=rank=>['','mythic','limited','legendary'][rank]||'common';
const power=c=>c.power.toLocaleString('vi-VN')+' CL';

export function bindRankings(dialog,{presence,openDialog,enabled,getPlayer}) {
  const trigger=document.querySelector('#ranking-button');
  const find=selector=>dialog.querySelector(selector);
  const list=find('ul'),tabs=dialog.querySelectorAll('[data-sort]');
  const stage=find('.achievement-stage'),gear=find('article'),toggle=find('.appearance-equip');
  const frame=find('.achievement-frame'),figure=find('img'),status=find('.appearance-status');
  let selected,order='power';
  find('.hud-shortcut-icon').append(trigger.querySelector('svg').cloneNode(true));
  trigger.hidden=false;
  trigger.onclick=()=>{
    if (!enabled()) return;
    openDialog(dialog);
    load(order);
  };
  find('.hud-dialog-close').onclick=()=>dialog.close();
  for (const tab of tabs) tab.onclick=()=>load(tab.dataset.sort);
  function details(show) {
    stage.hidden=show;
    gear.hidden=!show;
    toggle.textContent=show?'Mô phỏng':'Trang bị';
    find('h3').textContent=show?'Trang bị · '+selected.name:'Mô phỏng';
  }
  toggle.onclick=()=>details(gear.hidden);
  function load(sort) {
    selected=null;
    order=sort;
    for (const tab of tabs) tab.setAttribute('aria-pressed',String(tab.dataset.sort===order));
    find('[data-my-rank]').textContent='Top 50';
    details(false);
    toggle.disabled=frame.hidden=figure.hidden=true;
    for (const el of [find('.appearance-summary strong'),find('.achievement-preview-label strong'),find('.achievement-preview-label small'),status]) el.textContent='';
    list.replaceChildren(node('li','Đang cập nhật…'));
    if (!presence.social({op:'ranking',order})) list.replaceChildren(node('li','Đang kết nối lại. Chọn một mục để thử lại.'));
  }
  function select(c,button,me) {
    selected=c;
    for (const entry of list.querySelectorAll('button')) entry.setAttribute('aria-pressed',String(entry===button));
    details(false);
    frame.hidden=false;
    frame.dataset.rarity=rarity(c.rank);
    frame.firstElementChild.textContent='Hạng '+c.rank;
    find('.achievement-preview-label strong').textContent=c.name;
    find('.achievement-preview-label small').textContent=c.realm;
    find('.appearance-summary strong').textContent='Chiến lực · '+c.power.toLocaleString('vi-VN');
    figure.hidden=toggle.disabled=true;
    status.textContent='Đang tải nhân vật…';
    if (me) {
      const player=getPlayer(),equipment=player.equipment;
      const items=Object.values(equipment.equipped).filter(id=>getEquipmentItem(id));
      profile({...player,online:true,roots:player.spiritRoots.rootIds,gear:items.map(id=>({id,level:getEnhancementLevel(equipment,id)}))});
    } else if (!presence.social({op:'inspect',target:c.id})) status.textContent='Đang kết nối lại.';
  }
  function render(rows,self) {
    const mine=rows.find(c=>c.id===self);
    find('[data-my-rank]').textContent=mine?'Hạng của bạn · '+mine.rank:'Top 50';
    list.replaceChildren();
    for (const c of rows) {
      const me=c.id===self;
      const li=node('li'),b=node('button'),label=node('div');
      b.type='button';
      b.className='appearance-option achievement-choice rank-entry';
      if (me) b.setAttribute('aria-current','true');
      label.className='achievement-frame';
      label.dataset.rarity=rarity(c.rank);
      label.append(node('b',c.name));
      b.append(label,node('small','Hạng '+c.rank+(me?' · Bạn':'')+' · '+(order==='power'?power(c):c.realm)));
      b.onclick=()=>select(c,b,me);
      li.append(b);
      list.append(li);
    }
    list.scrollTop=0;
    if (rows.length) list.querySelector('button').click();
    else list.append(node('li','Chưa có nhân vật được xếp hạng.'));
  }
  function profile(c) {
    figure.src=wardrobePreview(c).figure;
    figure.hidden=toggle.disabled=false;
    const roots=spiritRoots.filter(r=>c.roots.includes(r.id)).map(r=>r.name).join(' · ');
    gear.replaceChildren(node('strong','Linh căn · '+(roots||'Chưa thức tỉnh')));
    for (const item of c.gear) {
      const equipment=getEquipmentItem(item.id);
      if (!equipment) continue;
      const icon=node('img'),card=node('div');
      showItemImage(icon,equipment);icon.alt='';
      card.append(icon,node('strong',equipment.name+(item.level?' +'+item.level:'')),node('small',equipment.qualityLabel));
      gear.append(card);
    }
    if (!c.gear.length) gear.append(node('p','Chưa trang bị'));
    gear.scrollTop=0;
    status.textContent=c.online?'● Trực tuyến':'Ngoại tuyến';
  }
  presence.onSocial(data=>{
    if (!dialog.open) return;
    if (data.ranking && data.order===order) render(data.ranking,data.viewer);
    else if (data.profile && data.profile.id===selected?.id) profile(data.profile);
    else if (data.error) status.textContent=data.error;
  });
}
