import {wardrobePreview} from '../characters/heroine-previews.js';
import {getEquipmentItem,getEnhancementLevel} from '../characters/equipment.js';
import {showItemImage} from './equipment-panel.js';
import {spiritRoots} from '../characters/spirit-roots.js';

const node=(tag,text='')=>{
  const n=document.createElement(tag);
  n.textContent=text;
  return n;
};
const boards={
  power:{label:'Chiến lực',value:c=>c.power.toLocaleString('vi-VN'),secondary:'realm'},
  pet:{label:'Linh thú',value:c=>c.pet.toLocaleString('vi-VN'),secondary:'realm'},
  realm:{label:'Cảnh giới',value:c=>c.realm,secondary:'power'}
};

export function bindRankings(dialog,{presence,openDialog,enabled,getPlayer}) {
  const trigger=document.querySelector('#ranking-button');
  const find=selector=>dialog.querySelector(selector);
  const list=find('ol'),picker=find('select');
  const stage=find('.rank-profile'),gear=find('article'),toggle=find('.appearance-equip');
  const figure=find('.rank-profile img'),status=find('.appearance-status');
  let selected,order='power';
  const mineButton=find('[data-my-rank]');
  find('[data-rank-refresh]').onclick=()=>load(order);
  mineButton.onclick=()=>{
    const entry=list.querySelector('[aria-current]');
    if (!entry) return;
    entry.click();
    list.scrollTop=entry.getBoundingClientRect().top-list.getBoundingClientRect().top+
      list.scrollTop-(list.clientHeight-entry.offsetHeight)/2;
    entry.focus({preventScroll:true});
  };
  const icon=trigger.querySelector('img, svg');
  if (icon) find('.hud-shortcut-icon')?.replaceChildren(icon.cloneNode(true));
  trigger.hidden=false;
  trigger.onclick=()=>{
    if (!enabled()) return;
    openDialog(dialog);
    load(order);
  };
  find('.hud-dialog-close').onclick=()=>dialog.close();
  for (const [key,board] of Object.entries(boards)) picker.add(new Option(board.label,key));
  picker.onchange=()=>load(picker.value);
  function details(show) {
    stage.hidden=show;
    gear.hidden=!show;
    toggle.textContent=show?'Thông tin':'Trang bị';
    find('h3').textContent=show?selected.name:selected?'Hạng '+selected.rank:'Thông tin';
  }
  toggle.onclick=()=>details(gear.hidden);
  function load(sort) {
    selected=null;
    order=sort;
    picker.value=order;
    const board=boards[order];
    find('[data-primary]').textContent=board.label;
    find('[data-secondary]').textContent=boards[board.secondary].label;
    list.dataset.order=order;
    mineButton.disabled=true;
    mineButton.textContent='Top 50';
    details(false);
    toggle.disabled=figure.hidden=true;
    for (const el of [...stage.querySelectorAll('strong,span,b'),status]) el.textContent='';
    list.replaceChildren(node('li','Đang cập nhật…'));
    if (!presence.social({op:'ranking',order})) list.replaceChildren(node('li','Đang kết nối lại. Chọn một mục để thử lại.'));
  }
  function select(c,button,me) {
    selected=c;
    for (const entry of list.querySelectorAll('button')) entry.setAttribute('aria-pressed',String(entry===button));
    details(false);
    stage.querySelector('strong').textContent=c.name;
    stage.querySelector('span').textContent=c.realm;
    stage.querySelector('b').textContent=order==='pet'?'Lực chiến linh thú · '+boards.pet.value(c):'Chiến lực · '+boards.power.value(c);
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
    mineButton.disabled=!mine;
    mineButton.textContent=mine?'Hạng của bạn · '+mine.rank:'Top 50';
    list.replaceChildren();
    for (const c of rows) {
      const me=c.id===self;
      const li=node('li'),b=node('button'),board=boards[order];
      b.type='button';
      b.className='rank-entry rank-columns';
      b.dataset.place=c.rank;
      if (me) b.setAttribute('aria-current','true');
      b.append(node('b',c.rank),node('strong',c.name+(me?' · Bạn':'')),
        node('small',boards[board.secondary].value(c)),node('span',board.value(c)));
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
