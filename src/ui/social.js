import {getEquipmentItem,getEnhancedItemStats,getEnhancementLevel} from '../characters/equipment.js';
import {spiritRoots,spiritRootColors} from '../characters/spirit-roots.js';
import {showItemImage} from './equipment-panel.js';
import {wardrobePreview} from '../characters/heroine-previews.js';
import {socialScene} from './social-scene.js';

const channels={map:'Khu vực',world:'Thế giới',party:'Tổ đội',dm:'Tin riêng',friends:'Hảo hữu',news:'Thiên hạ'};
const stats={attack:'Tấn công',maxHp:'Máu',defense:'Phòng ngự',maxQi:'Chân khí',maxStamina:'Thể lực'};
function el(tag,cls='',text='') {
  const e=document.createElement(tag);
  e.className=cls;
  e.textContent=text;
  return e;
}
function button(text,run,cls='') {
  const b=el('button',cls,text);
  b.type='button';
  b.onclick=run;
  return b;
}
function itemName(item) {
  return getEquipmentItem(item.id)?.name+(item.level?' +'+item.level:'');
}
function itemCard(item,run) {
  const gear=getEquipmentItem(item.id);
  const card=button('',run,'s-card');
  const image=el('img');
  image.alt='';
  showItemImage(image,gear);
  const detail=el('span','',itemName(item));
  detail.append(el('small','',gear.qualityLabel));
  card.append(image,detail);
  return card;
}

export function bindSocial({presence,player,openDialog,isDialogOpen,enabled,fighting}) {
  const hud=button('',()=>show(),'social-hud');
  hud.hidden=true;
  hud.setAttribute('aria-label','Truyền âm');
  const panel=el('dialog');
  panel.id='social';
  panel.setAttribute('aria-label','Truyền âm');
  panel.innerHTML=`<header><strong>Truyền âm</strong><span></span>
    <button type="button" aria-label="Đóng">×</button></header>
    <nav></nav><section></section><aside role="status"></aside>
    <form><button type="button" aria-label="Đính kèm trang bị">＋</button>
    <input maxlength="160" autocomplete="off" aria-label="Nội dung tin nhắn">
    <button>Gửi</button></form>`;
  document.querySelector('.game-shell').append(hud,panel);
  const find=s=>panel.querySelector(s);
  const nav=find('nav'),body=find('section'),form=find('form'),input=find('input'),status=find('aside');
  let self,contacts=[],nearby=[],lines=[],channel='map',target,mode,attachment,profile,unread=0;
  let connection,world=false,lastSync=0,waiting=0;
  const relation=id=>contacts.find(c=>c.id===id)?.kind;
  const requests=()=>contacts.filter(c=>c.kind==='request').length;
  const partner=m=>m.from===self?{id:m.to,name:m.recipient}:{id:m.from,name:m.name};
  const sync=()=>{ if (presence.social({op:'sync'})) lastSync=Date.now(); };
  function send(op,data={}) {
    status.textContent='';
    if (!presence.social({op,...data})) status.textContent='Đang nối lại truyền âm…';
  }
  function inspect(person) {
    mode='loading';
    render();
    send('inspect',person.actor?{actor:person.actor}:{target:person.id});
  }
  function switchTo(key,person) {
    if (key==='dm') { unread=0; drawHud(); }
    if (channel!==key || target?.id!==person?.id) {
      input.value='';
      attachment=null;
    }
    channel=key;target=person;mode=null;
    status.textContent='';
    render();
  }
  function show(actor) {
    if (isDialogOpen() || !enabled() || fighting()) return;
    sync();
    openDialog(panel);
    if (actor) inspect({actor});
    else switchTo(channel,target);
    drawHud();
  }
  function drawHud() {
    const n=unread+requests();
    hud.replaceChildren(el('b','',n?'Truyền âm • '+n:'Truyền âm'));
    for (const m of lines.slice(-2)) {
      const brief=m.channel==='dm'?'Tin riêng · '+partner(m).name:
        (m.name?m.name:'Thiên hạ')+'  '+m.text+(m.item?' ['+itemName(m.item)+']':'');
      hud.append(el('span','s-'+m.channel,brief));
    }
  }
  function roster(list,empty,dm=false) {
    if (!list.length) body.append(el('p','s-muted',empty));
    for (const c of list) {
      const b=button(c.name,()=>dm?switchTo('dm',c):inspect(c),'s-person');
      b.append(el('small',c.online?'s-live':'',c.online?'● Trực tuyến':c.online===false?'Ngoại tuyến':'Nhắn tin'));
      const row=el('div','s-row');
      row.append(b);
      if (c.kind==='request') row.append(action('Nhận','accept',c),action('Từ chối','remove',c));
      if (c.kind==='block') row.replaceChildren(el('span','',c.name),action('Bỏ chặn','unblock',c));
      body.append(row);
    }
  }
  function action(label,op,c) {
    return button(label,()=>{
      send(op,{target:c.id});
      if (mode==='profile') switchTo('friends');
    });
  }
  function friends() {
    const groups=[
      ['Lời mời',contacts.filter(c=>c.kind==='request')],
      ['Hảo hữu',contacts.filter(c=>c.kind==='friend')],
      ['Cùng khu vực',nearby.filter(c=>!relation(c.id))],
      ['Đã gửi lời mời',contacts.filter(c=>c.kind==='invite')],
      ['Đã chặn',contacts.filter(c=>c.kind==='block')]
    ];
    for (const [title,list] of groups) if (list.length) {
      body.append(el('h3','',title+' · '+list.length));
      roster(list);
    }
    if (!body.childElementCount) body.append(el('p','s-muted','Chạm vào một đạo hữu trong khu vực hoặc tên trong chat để kết bạn.'));
  }
  function showProfile(c) {
    const info=el('article');
    const portrait=el('div','hud-portrait');
    portrait.append(el('span'));
    portrait.style.setProperty('--character-portrait','url("'+wardrobePreview(c).portrait+'")');
    info.append(portrait,el('strong','',c.name),el('span','',c.realm+'  ·  Chiến lực '+c.power));
    const roots=el('div','','Linh căn  ');
    for (const root of spiritRoots.filter(r=>c.roots.includes(r.id))) {
      const badge=el('b','',root.name+' ');
      badge.style.color=spiritRootColors[root.id];
      const icon=el('img');
      icon.alt='';
      icon.src=new URL('../../assets/ui/linh-can/'+root.id+'.png',import.meta.url).href;
      badge.prepend(icon);
      roots.append(badge);
    }
    if (!c.roots.length) roots.append('Chưa thức tỉnh');
    const row=el('div','s-row');
    const kind=relation(c.id);
    if (c.online) row.append(button('Nhắn tin',()=>switchTo('dm',c),'s-primary'));
    if (kind==='request') row.append(action('Đồng ý','accept',c));
    row.append(kind?action(({friend:'Hủy bạn',invite:'Rút lời mời',request:'Từ chối'})[kind],'remove',c):
      action('Kết bạn','invite',c),action('Chặn','block',c));
    info.append(roots,row);
    body.append(info,el('h3','','Trang bị đang mặc'));
    if (!c.gear.length) body.append(el('p','s-muted','Chưa trang bị'));
    for (const item of c.gear) body.append(itemCard(item,()=>detail(item)));
  }
  function detail(item) {
    const previous=mode;
    mode='item';
    form.hidden=true;
    body.replaceChildren(button('‹ Quay lại',()=>{mode=previous;render();},'s-back'));
    const gear=getEquipmentItem(item.id);
    body.append(itemCard(item,()=>body.firstChild.click()));
    for (const [key,value] of Object.entries(getEnhancedItemStats({},gear,item.level))) {
      if (value) body.append(el('p','s-live',(stats[key]??key)+'  +'+value));
    }
  }
  function render(scroll=true) {
    const top=body.scrollTop;
    const thread=channel==='dm' && target;
    const locked=channel==='world'&&!world;
    nav.replaceChildren();
    for (const [key,label] of Object.entries(channels)) {
      if (key==='news') continue;
      const b=button(label+(key==='friends'&&requests()?' • '+requests():key==='dm'&&unread?' • '+unread:''),()=>switchTo(key));
      b.setAttribute('aria-pressed',String(key===channel && !mode));
      nav.append(b);
    }
    find('header span').textContent=mode?'':thread?target.name:channels[channel];
    form.hidden=Boolean(mode || locked || channel==='friends' || (channel==='dm'&&!target));
    input.placeholder=attachment?'['+itemName(attachment)+']':'Nhắn '+(thread?target.name:channels[channel].toLowerCase())+'…';
    form.firstChild.textContent=attachment?'×':'＋';
    form.firstChild.setAttribute('aria-label',attachment?'Gỡ trang bị':'Đính kèm trang bị');
    body.replaceChildren();
    if (mode || thread) body.append(button(mode?'‹ Quay lại':'‹ Hội thoại',()=>mode?switchTo(channel,target):switchTo('dm'),'s-back'));
    if (mode==='profile') showProfile(profile);
    else if (mode==='loading') body.append(el('p','s-muted','Đang xem đạo hữu…'));
    else if (mode==='bag') {
      body.append(el('h3','','Chọn trang bị để chia sẻ'));
      const bag=player.equipment;
      for (const id of bag.inventory.filter(getEquipmentItem)) {
        const item={id,level:getEnhancementLevel(bag,id)};
        body.append(itemCard(item,()=>{attachment=item;mode=null;render();}));
      }
      if (!bag.inventory.length) body.append(el('p','s-muted','Túi chưa có trang bị.'));
    } else if (channel==='friends') friends();
    else if (channel==='dm'&&!thread) {
      const people=new Map();
      for (const m of [...lines].reverse()) if (m.channel==='dm') people.set(partner(m).id,partner(m));
      for (const c of contacts) if (c.kind==='friend') people.set(c.id,c);
      roster([...people.values()],'Chọn một đạo hữu để nhắn riêng.',true);
    } else {
      const visible=lines.filter(m=>(m.channel===channel || channel==='world'&&m.channel==='news') &&
        (!thread || partner(m).id===target.id));
      if (locked) body.append(el('p','s-muted','Mở gửi tin thế giới khi đạt Luyện Khí tầng 1.'));
      if (!visible.length && !locked) body.append(el('p','s-muted',channel==='party'?'Tin nhắn chỉ gửi tới thành viên tổ đội.':'Chưa có tin nhắn.'));
      for (const m of visible) {
        const row=el('div','s-line s-'+m.channel);
        const name=m.from===self?'Bạn':m.name;
        row.append(el('time','',new Date(m.at).toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'})),
          m.from && m.from!==self?button(name,()=>inspect({id:m.from}),'s-name'):el('b','',name??'Thiên hạ'),
          el('span','',m.text));
        if (m.item) row.append(button('['+itemName(m.item)+']',()=>detail(m.item),'s-link'));
        body.append(row);
      }
      body.scrollTop=scroll?body.scrollHeight:top;
    }
  }
  form.firstChild.onclick=()=>{ if (attachment) attachment=null; else mode='bag'; render(); };
  form.onsubmit=e=>{
    e.preventDefault();
    if (form.hidden || (!input.value.trim() && !attachment) || Date.now()-waiting<1200) return;
    waiting=Date.now();
    send('post',{channel,text:input.value,target:target?.id,item:attachment?.id});
  };
  find('header button').onclick=()=>panel.close();
  panel.addEventListener('keydown',e=>e.stopPropagation());
  panel.addEventListener('keyup',e=>e.stopPropagation());
  presence.onSocial(data=>{
    if (data.error) {
      if (mode==='loading') { mode=null; render(); }
      waiting=0;
      status.textContent=data.error;
      return;
    }
    if (data.refresh) { socialScene.clear(); return sync(); }
    if (data.profile && mode==='loading') {
      profile=data.profile; mode='profile';render();
    }
    if (data.contacts) {
      ({self,contacts,nearby,world}=data);
      const blocked=new Set(data.blocked);
      if (blocked.has(target?.id) || (mode==='profile' && blocked.has(profile?.id))) switchTo('friends');
      lines=[...lines.filter(m=>['map','party'].includes(m.channel)&&!blocked.has(m.from)),...data.recent].sort((a,b)=>a.at-b.at);
      if (panel.open && !mode) render(channel!=='friends');
    }
    const m=data.post;
    if (m) {
      lines.push(m);
      if (lines.length>240) lines.shift();
      if (m.from===self) {
        if (waiting && channel===m.channel && (channel!=='dm'||m.to===target?.id)) {
          input.value='';attachment=null;
        }
        waiting=0;
      } else if (m.channel==='dm' && (!panel.open || channel!=='dm' || target?.id!==m.from)) unread++;
      if (m.channel==='map' && !fighting()) socialScene.say(m.from===self?'self':m.actor,m.text||itemName(m.item));
      if (panel.open && !mode && (channel===m.channel || channel==='world'&&m.channel==='news')) render();
    }
    drawHud();
  });
  setInterval(()=>{
    const key=presence.me()?.id && presence.me().id+'/'+presence.map();
    if (connection!==key) {
      connection=key;
      socialScene.clear();
      lines=lines.filter(m=>m.channel!=='map');
      drawHud();
      if (key) sync();
    }
    socialScene.muted=fighting();
    if (panel.open && (!enabled() || fighting())) panel.close();
    hud.hidden=!key || !enabled() || isDialogOpen() || fighting();
    if (key && panel.open && channel==='friends' && !mode && Date.now()-lastSync>10000) sync();
  },250);
  drawHud();
  return {open:()=>panel.open,select(pixels) {
    const actor=socialScene.hit(pixels);
    if (!actor || !enabled() || fighting()) return false;
    show(actor);
    return true;
  }};
}
