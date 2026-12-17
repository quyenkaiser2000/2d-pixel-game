import {wardrobePreview} from '../characters/heroine-previews.js';
import {getEquipmentItem} from '../characters/equipment.js';
import {showItemImage} from './equipment-panel.js';
import {spiritRoots} from '../characters/spirit-roots.js';

const node=(tag,text='')=>{
  const n=document.createElement(tag);
  n.textContent=text;
  return n;
};
export function bindRankings(dialog,{presence,openDialog,enabled}) {
  const trigger=document.querySelector('#ranking-button');
  const body=dialog.querySelector('section'),footer=dialog.querySelector('footer');
  const tabs=dialog.querySelectorAll('[data-sort]');
  const hint=dialog.querySelector('nav span');
  let self,order='power',rows=[],selected,scroll=0;
  trigger.hidden=false;
  trigger.onclick=()=>{
    if (!enabled()) return;
    openDialog(dialog);
    load(order);
  };
  dialog.querySelector('.hud-dialog-close').onclick=()=>dialog.close();
  for (const tab of tabs) tab.onclick=()=>load(tab.dataset.sort);
  function load(sort) {
    selected=null;
    order=sort;
    for (const tab of tabs) tab.setAttribute('aria-pressed',String(tab.dataset.sort===order));
    hint.textContent='Top 50';
    footer.textContent='';
    body.replaceChildren(node('p','Đang cập nhật…'));
    if (!presence.social({op:'ranking',order})) body.replaceChildren(node('p','Đang kết nối lại. Chọn một mục để thử lại.'));
  }
  function list() {
    selected=null;
    body.replaceChildren();
    const mine=rows.find(c=>c.id===self);
    hint.textContent=mine?'Hạng của bạn · '+mine.rank:'Top 50';
    footer.textContent=order==='realm'?'Cùng cảnh giới, ưu tiên chiến lực cao hơn.':'Cùng chiến lực, ưu tiên cảnh giới cao hơn.';
    for (const c of rows) {
      const me=c.id===self;
      const b=node('button');
      b.type='button';
      b.className='rank-entry';
      b.dataset.place=String(c.rank);
      if (me) b.setAttribute('aria-current','true');
      b.append(node('b',c.rank),node('strong',c.name+(me?' · Bạn':'')),node('small',c.realm),node('span',c.power.toLocaleString('vi-VN')+' CL'));
      b.disabled=me;
      b.onclick=()=>{
        scroll=body.scrollTop;
        selected=c;
        footer.textContent='Đang xem '+c.name+'…';
        if (!presence.social({op:'inspect',target:c.id})) footer.textContent='Đang kết nối lại.';
      };
      body.append(b);
    }
    if (!rows.length) body.append(node('p','Chưa có nhân vật được xếp hạng.'));
  }
  function profile(c) {
    const back=node('button','‹ Trở về bảng hạng');
    back.onclick=()=>{list();body.scrollTop=scroll;};
    const box=node('article'),portrait=node('img');
    portrait.src=wardrobePreview(c).portrait;
    portrait.alt='';
    const roots=spiritRoots.filter(r=>c.roots.includes(r.id)).map(r=>r.name).join(' · ');
    box.append(portrait,node('strong',c.name),node('span',c.realm+' · '+c.power+' CL'),node('small','Linh căn · '+(roots||'Chưa thức tỉnh')));
    body.replaceChildren(back,box,node('h3','Trang bị đang mặc'));
    for (const item of c.gear) {
      const gear=getEquipmentItem(item.id);
      if (!gear) continue;
      const icon=node('img'),card=node('div');
      showItemImage(icon,gear);icon.alt='';
      card.append(icon,node('strong',gear.name+(item.level?' +'+item.level:'')),node('small',gear.qualityLabel));
      body.append(card);
    }
    if (!c.gear.length) body.append(node('small','Chưa trang bị'));
    body.scrollTop=0;
    hint.textContent='Hạng '+selected.rank;
    footer.textContent=c.online?'● Trực tuyến':'Ngoại tuyến';
  }
  presence.onSocial(data=>{
    if (data.self) self=data.self;
    if (!dialog.open) return;
    if (data.ranking && data.order===order) {
      self=data.viewer;rows=data.ranking;
      list();body.scrollTop=0;
    } else if (data.profile && data.profile.id===selected?.id) profile(data.profile);
    else if (data.error) footer.textContent=data.error;
  });
}
