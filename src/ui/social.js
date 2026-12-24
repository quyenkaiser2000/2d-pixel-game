import {bindPartyOffer} from './party-offer.js';
import {bindPlayerTarget} from './player-target.js';
import {face,faces,richText} from './chat-faces.js';
import {getEquipmentItem,getEnhancedItemStats,getEnhancementLevel} from '../characters/equipment.js';
import {spiritRoots,spiritRootColors} from '../characters/spirit-roots.js';
import {showItemImage} from './equipment-panel.js';
import {wardrobePreview} from '../characters/heroine-previews.js';
import {socialScene} from './social-scene.js';

function bindPartyRoster(state,count) {
  const template=document.querySelector('#party-row');
  const numbers=new Intl.NumberFormat('vi-VN');
  let previous;
  return (team,self,message)=>{
    // Movement also publishes party snapshots. Keep existing rows on position changes.
    const signature=JSON.stringify([message,self,team?.leader,team?.members.map(
      c=>[c.id,c.name,c.appearance,c.skin,c.online,c.hp,c.max])]);
    if (signature===previous) return;
    previous=signature;
    if(count)count.textContent=team ? team.members.length+'/3' : '';
    state.parentElement.classList.toggle('has-party',!!team);
    if (!team) {
      state.textContent=message;
      return;
    }
    const rows=team.members.map(c=>{
      const row=template.content.firstElementChild.cloneNode(true);
      const face=row.querySelector('.party-face');
      const leader=c.id===team.leader;
      row.classList.toggle('is-leader',leader);
      if (c.appearance==='male' || c.appearance==='female') {
        face.style.backgroundImage='url("'+wardrobePreview(c).portrait+'")';
      } else face.textContent=Array.from(c.name)[0] ?? '';
      row.querySelector('b').textContent=c.name;
      row.title=c.name+(leader?' · Đội trưởng':'');
      row.querySelector('small').textContent=[leader && 'Đội trưởng',c.id===self && 'Bạn'].filter(Boolean).join(' · ');
      row.querySelector('small').dataset.short=(leader?'◆ ':'')+(c.id===self?'Bạn':'');
      const known=c.online && c.max>0 && Number.isFinite(c.hp);
      const max=Math.ceil(c.max);
      const hp=known ? Math.min(max,Math.max(0,Math.ceil(c.hp))) : 0;
      const percent=known ? Math.min(hp===max?100:99,Math.ceil(100*hp/max)) : 0;
      row.dataset.health=!known?'off':percent<=25?'low':'ok';
      row.querySelector('em').textContent=known ? percent+'%' : '';
      row.querySelector('i').style.width=percent+'%';
      row.querySelector('.party-life span').textContent=known ? numbers.format(hp)+' / '+numbers.format(max)
        : c.online?'Đang cập nhật':'Ngoại tuyến';
      return row;
    });
    state.replaceChildren(...rows);
  };
}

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

export function bindSocial({presence,showStatus,openLobby,player,getHero,openDialog,isDialogOpen,enabled,fighting,maps,approach,refreshMap}) {
  const hud=el('div','social-hud');
  const openChat=button('',()=>show(),'chat-open');
  const foldChat=button('−',()=>{
    const folded=hud.classList.toggle('chat-folded');
    foldChat.setAttribute('aria-expanded',String(!folded));
    foldChat.title=folded?'Hiện chat nhỏ':'Thu gọn chat';
    foldChat.setAttribute('aria-label',foldChat.title);
  },'chat-fold');
  foldChat.setAttribute('aria-expanded','true');
  foldChat.title='Thu gọn chat';
  foldChat.setAttribute('aria-label',foldChat.title);
  hud.hidden=true;

  let pendingPulse=false;
  function notifyHud() {
    hud.classList.add('has-new');
    openChat.setAttribute('aria-label','Mở Truyền âm, có tin mới');
    pendingPulse=true;
  }
  function acknowledgeHud() {
    hud.classList.remove('has-new','s-pulse');
    openChat.setAttribute('aria-label','Mở Truyền âm');
    pendingPulse=false;
  }
  openChat.setAttribute('aria-label','Mở Truyền âm');
  const panel=el('dialog');
  panel.id='social';
  panel.setAttribute('aria-label','Truyền âm');
  panel.innerHTML=`<header><strong>Truyền âm</strong><span></span>
    <button class="s-settings" type="button">Bộ lọc</button>
    <button class="s-close" type="button" aria-label="Đóng">×</button></header>
    <nav></nav><section></section><aside role="status"></aside>
    <form><button type="button" aria-label="Đính kèm trang bị">＋</button>
    <button class="s-emoji" type="button" aria-label="Biểu cảm"></button>
    <input maxlength="160" autocomplete="off" aria-label="Nội dung tin nhắn">
    <button>Gửi</button></form>`;
  document.querySelector('.game-shell').append(hud,panel);
  const find=s=>panel.querySelector(s);
  const nav=find('nav'),body=find('section'),form=find('form'),input=find('input'),status=find('aside');
  let self,contacts=[],nearby=[],lines=[],channel='world',target,mode,attachment,profile;
  let filters=new Set(),admin=false,results,queryText='',reported,queue,reading;
  const unread=id=>lines.filter(m=>m.unread && m.to===self && (!id || m.from===id)).length;
  const filterKey=()=>'truyen-am:an:'+self;
  const stamp=t=>new Date(t).toLocaleString('vi-VN',{dateStyle:'short',timeStyle:'short'});
  function markThread() {
    if (!panel.open || document.hidden || mode || channel!=='dm' || !target) return;
    const last=lines.findLast(m=>m.from===target.id && m.to===self && m.unread);
    if (last && reading!==last.key && presence.social({op:'read',target:target.id,key:last.key})) reading=last.key;
  }
  document.addEventListener('visibilitychange',markThread);
  function tools() {
    body.append(el('h3','','Kênh hiện ở khung chat thu gọn'),
      el('p','s-hint','Bạn vẫn có thể đọc các kênh đã ẩn trong Truyền âm.'));
    const grid=el('div','s-filters');
    body.append(grid);
    for (const key of ['map','world','party','dm','news']) {
      const b=button('',()=>{
        if (filters.has(key)) filters.delete(key); else filters.add(key);
        try {localStorage.setItem(filterKey(),JSON.stringify([...filters]));} catch {}
        if (key==='map') socialScene.clear();
        refresh();drawHud();
      },'s-person');
      const refresh=()=>{
        b.setAttribute('aria-pressed',String(!filters.has(key)));
        b.replaceChildren(el('small','',filters.has(key)?'Ẩn':'◆ Hiện'),key==='news'?'Thông báo thiên hạ':channels[key]);
      };
      refresh();
      grid.append(b);
    }
    if (admin) grid.append(button('Kiểm duyệt',()=>send('review'),'s-primary'));
  }
  function evidence(m) {
    const box=el('article','s-evidence');
    box.append(el('strong','',m.name+' · '+channels[m.channel]),el('small','',stamp(m.at)),
      richText(m.text+(m.item?' ['+itemName(m.item)+']':'')));
    return box;
  }
  function report() {
    body.append(el('h3','','Báo cáo tin nhắn'),evidence(reported),
      el('p','s-hint','Chọn lý do để gửi tin này cho quản trị viên xem xét.'));
    for (const reason of ['Spam','Xúc phạm','Lừa đảo','Nội dung không phù hợp'])
      body.append(button(reason,()=>send('report',{key:reported.key,reason}),'s-choice'));
  }
  function review() {
    body.append(el('h3','','Chờ xử lý · '+queue.reports.length));
    for (const {message,reason,reporter} of queue.reports) {
      const row=el('div','s-row');
      row.append(el('b','',reason));
      for (const [decision,title] of [['dismiss','Bỏ qua'],['hour','Khóa 1 giờ'],['day','Khóa 24 giờ']])
        row.append(button(title,()=>send('resolve',{decision,reporter,key:message.key})));
      body.append(evidence(message),row);
    }
    body.append(el('h3','','Đang khóa chat · '+queue.muted.length));
    for (const m of queue.muted) {
      const row=el('div','s-row');
      row.append(el('span','',m.name+' · đến '+stamp(m.until)),button('Mở khóa',()=>send('unmute',{target:m.id})));
      body.append(row);
    }
  }
  function emoji() {
    body.append(el('h3','','Biểu cảm linh miêu'));
    const grid=el('div','s-faces');
    faces.forEach((name,i)=>{
      const b=button('',()=>{
        const code='['+name+']';
        const start=input.selectionStart,end=input.selectionEnd;
        if(input.value.length+code.length-end+start>160) {status.textContent='Tin nhắn tối đa 160 ký tự.';return;}
        input.setRangeText(code,start,end,'end');
        mode=channel==='party'?'chat':null;render();input.focus();
      });
      b.append(face(i),el('small','',name));
      grid.append(b);
    });
    body.append(grid);
  }
  let connection,world=false,lastSync=0,waiting=0;
  const relation=id=>contacts.find(c=>c.id===id)?.kind;
  const requests=()=>contacts.filter(c=>c.kind==='request').length;
  const partner=m=>m.from===self?{id:m.to,name:m.recipient}:{id:m.from,name:m.name};
  const sync=()=>{ if (presence.social({op:'sync'})) lastSync=Date.now(); };
  let team,canParty=false,markers=[];
  function updatePartyHud() {
    const others=self && team ? team.members.filter(c=>c.id!==self) : [];
    markers=others.filter(c=>c.online && c.x!=null && c.y!=null)
      .map(c=>({kind:'ally',map:c.map,x:c.x,y:c.y,leader:c.id===team.leader}));
    refreshMap();
  }
  let invites=[],fromDungeon=false;
  const offer=bindPartyOffer({maps,openDialog,presence});
  function syncOffer(){
    offer.show(enabled() && !fighting() ? invites[0] : undefined);
  }
  const member=id=>team?.members.find(m=>m.id===id);
  const field=(action,extra={})=>send('field',{action,...extra});
  const lead=()=>team?.leader===self;
  const canInvite=c=>canParty && c.online && !member(c.id) && (!team || lead() && team.members.length<3);
  function inviteButton(c) {
    return button('Mời đội',()=>field('invite',{target:c.id,fromDungeon}),'s-primary');
  }
  const partyOpen = document.querySelector('#party-open');
  const partyState = document.querySelector('#party-state');
  const partyTab = document.querySelector('#party-tab');
  const partyQuick = document.querySelector('#party-quick');
  const journey = document.querySelector('#journey');
  const renderRoster = bindPartyRoster(partyState,document.querySelector('#party-count'));
  const trial = document.querySelector('#trial-progress');
  const trialTab = document.querySelector('#trial-party-tab');
  const trialCount = document.querySelector('#trial-party-count');
  const trialOpen = document.querySelector('#trial-party-open');
  const renderTrialRoster = bindPartyRoster(document.querySelector('#trial-party-state'));
  partyQuick.onclick = partyOpen.onclick = trialOpen.onclick = () => {
    show(null,'party');
  };
  function refreshPartySummary() {
    const connected = Boolean(presence.me()?.id);
    const inTrial=!trial.hidden;
    partyQuick.hidden = inTrial || !connected || !journey.hidden || !enabled() || fighting();
    partyTab.toggleAttribute('data-invite', connected && invites.length > 0);
    if(inTrial){
      const count=connected && team ? team.members.length+'/3' : '';
      if(trialCount.textContent!==count)trialCount.textContent=count;
      trialTab.toggleAttribute('data-invite',connected && invites.length>0);
      if(trialTab.getAttribute('aria-pressed')!=='true')return;
    }else if (partyState.parentElement.hidden) return;
    const message = !connected ? (inTrial?'Đang kết nối lại…':'Đăng nhập để lập đội cùng đạo hữu.')
      : invites.length ? invites[0].name + ' mời bạn vào đội.'
      : team ? ''
      : inTrial ? 'Bạn đang đi bí cảnh một mình.'
      : canParty ? 'Chưa có đội · Tối đa 3 người' : 'Mở từ Luyện Khí tầng 5.';
    const render=inTrial?renderTrialRoster:renderRoster;
    const open=inTrial?trialOpen:partyOpen;
    render(message ? null : team, self, message);
    open.hidden = !connected;
    open.disabled = fighting() || !enabled();
    const label = fighting() ? 'Đang chiến đấu' : invites.length ? 'Xem lời mời' : team ? 'Quản lý đội' : 'Mở tổ đội';
    if (open.textContent !== label) open.textContent = label;
  }
  partyTab.addEventListener('click', refreshPartySummary);
  trialTab.addEventListener('click', refreshPartySummary);
  function partyPanel() {
    const header=el('div','s-row s-party-title');
    header.append(el('strong','',team?'Đồng hành · '+team.members.length+'/3':'Tổ đội săn yêu'));
    if (canParty && !team) header.append(button('Lập đội',()=>field('create'),'s-primary'));
    if (canParty && (!team || lead() && team.members.length<3))
      header.append(button('Mời đạo hữu',()=>switchTo('friends')));
    if (team) header.append(button(lead()?'Giải tán':'Rời đội',()=>confirmParty('leave')));
    body.append(header);
    if (!canParty && !team) return body.append(el('p','s-muted','Tổ đội mở từ Luyện Khí tầng 5.'));
    for (const invite of invites) {
      const row=el('div','s-row s-invitation');
      row.append(el('span','',invite.name+' mời bạn vào đội'),
        button('Gia nhập',()=>field('join',{token:invite.token}),'s-primary'),
        button('Từ chối',()=>field('decline',{token:invite.token})));
      body.append(row);
    }
    if (team) {
      const grid=el('div','s-members');
      for (const c of team.members) {
        const card=el('div','s-member');
        card.classList.toggle('is-leader',c.id===team.leader);
        card.append(el('span','s-role',c.id===team.leader?'◆ Đội trưởng':'Thành viên'));
        card.append(el('strong','',c.name+(c.id===self?' · Bạn':'')),
          el('small','',c.online?(maps.get(c.map)?.name??c.map):'Ngoại tuyến'));
        const hp=el('div','s-party-hp');
        hp.append(el('i'),el('b'));
        hp.dataset.member=String(c.id);
        card.append(hp);
        const actions=el('div','s-row');
        if (c.id!==self) {
          if (c.x!=null && !c.inDungeon) actions.append(button('Đến gần',()=>{
            const m=member(c.id);
            if (m?.x==null || m.map!==presence.map()) return;
            panel.close();approach(m);
          }));
          if (lead() && c.online) actions.append(button('Nhường đội',()=>confirmParty('transfer',c)));
          if (lead()) actions.append(button('Mời rời',()=>confirmParty('kick',c)));
        } else actions.append(button('Chat đội',()=>{mode='chat';render();}));
        card.append(actions);grid.append(card);
      }
      for (let i=team.members.length;i<3;i++) {
        const slot=el('div','s-vacant');
        if (lead() && canParty) slot.append(button('＋ Mời đạo hữu',()=>switchTo('friends')));
        else slot.textContent='Vị trí trống';
        grid.append(slot);
      }
      body.append(grid);
      updateBars();
    }
    body.append(el('p','s-hint','Cùng săn quái vùng hoặc Tuyết Lang Vương với người kết liễu. Góp ít nhất 10% máu mục tiêu và ở gần để nhận phần riêng. Côn Tổ và bí cảnh giữ điều kiện thưởng hiện có.'));
  }
  function confirmParty(action,c) {
    status.replaceChildren(el('span','',action==='transfer'?'Chuyển quyền trưởng đội cho '+c.name+'?':c?'Mời '+c.name+' rời đội?':lead()?'Giải tán tổ đội?':'Rời tổ đội?'),
      button('Đồng ý',()=>field(action,{target:c?.id})),button('Hủy',()=>status.replaceChildren()));
  }
  function updateBars() {
    for (const hp of body.querySelectorAll('[data-member]')) {
      const c=member(Number(hp.dataset.member));
      hp.firstChild.style.width=(c?.max?100*c.hp/c.max:0)+'%';
      hp.lastChild.textContent=c?.online?c.hp+' / '+c.max:'—';
    }
  }
  function partyEvent(data) {
    if ('team' in data) {
      const shape=t=>t?.members.map(c=>[c.id,c.name,c.map,c.online,c.x!=null].join('/')).join(',');
      const changed=team?.leader!==data.team?.leader || shape(team)!==shape(data.team) || canParty!==data.canParty || team?.id!==data.team?.id;
      if (team?.id!==data.team?.id) {
        lines=lines.filter(m=>m.channel!=='party');
        if (channel==='party') {input.value='';attachment=null;mode=null;}
      }
      team=data.team;canParty=data.canParty;
      updatePartyHud();
      if (team) {invites=[];syncOffer();}
      refreshPartySummary();
      if (!invites.length) nav.children[2]?.replaceChildren(channels.party);
      socialScene.allies=new Set(team?.members.map(c=>c.actor).filter(Boolean));
      if (panel.open && channel==='party' && mode==='chat' && changed) render(false);
      else if (panel.open && channel==='party' && !mode) {
        if (changed) render(); else updateBars();
      } else if (changed && panel.open && (channel==='friends' || mode==='profile') && !find('.s-search input:focus')) render(false);
      drawHud();
      return true;
    }
    if (data.inviteSize) {
      const invite=invites.find(i=>i.token===data.inviteSize.token);
      if (invite) invite.size=data.inviteSize.size;
      syncOffer();
      return true;
    }
    if (data.partyInvite || data.cancelInvite) {
      if (data.partyInvite) invites.push({...data.partyInvite,expires:Date.now()+60000});
      else {
        if (data.reason && invites.some(i=>i.token===data.cancelInvite)) showStatus?.(data.reason);
        invites=invites.filter(i=>i.token!==data.cancelInvite);
      }
      syncOffer();
      if (panel.open && channel==='party' && !mode) render();
      else if (panel.open) nav.children[2].textContent=channels.party+(invites.length?' • '+invites.length:'');
      drawHud();
      return true;
    }
    if (data.partyNote) {status.textContent=data.partyNote;status.classList.add('s-live');return true;}
    return false;
  }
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
    if (key!=='friends') { results=undefined; queryText=''; }
    if (channel!==key || target?.id!==person?.id) {
      input.value='';
      attachment=null;
    }
    channel=key;target=person;mode=null;
    status.textContent='';
    render();
  }
  const selection=bindPlayerTarget({presence,getHero,openDialog,relation,canInvite,stats,chat:person=>show(person)});
  function show(person,initialChannel='world',dungeon=false) {
    if (isDialogOpen() || !enabled() || fighting()) return;
    fromDungeon=dungeon;
    sync();
    openDialog(panel);
    if (panel.open) acknowledgeHud();
    switchTo(person?'dm':initialChannel,person ?? undefined);
    drawHud();
  }
  const previewResize=new ResizeObserver(() => {
    if (!hud.hidden && !hud.classList.contains('chat-folded')) drawHud();
  });
  previewResize.observe(hud);
  function drawHud() {
    const n=invites.length+(filters.has('dm')?0:unread())+requests();
    hud.toggleAttribute('data-unread',n>0);
    hud.replaceChildren(el('b','',n?'Truyền âm • '+n:'Truyền âm'),openChat,foldChat);
    if (invites.length) hud.append(el('span','s-news',invites[0].name+' mời vào đội'));
    const desktop = matchMedia('(min-width:861px) and (min-height:541px) and (orientation:landscape)').matches;
    const count = 3;

    for (const m of lines.filter(m=>!filters.has(m.channel)).slice(-count)) {
      const line=el('span','s-preview s-'+m.channel);
      const message=[m.text,m.item && '['+itemName(m.item)+']'].filter(Boolean).join(' ');
      const content=richText(message);
      content.className='s-snippet';
      line.append(el('strong','s-channel','['+channels[m.channel]+']'),
        el('span','s-author',m.name||'Hệ thống'),': ',content);
      hud.append(line);
    }
    if (desktop && !hud.hidden && !hud.classList.contains('chat-folded')) {
      const previews = [...hud.querySelectorAll('.s-preview')];
      const bottom = hud.getBoundingClientRect().bottom - 12;
      // Shorten older previews first, keeping all three messages visible.
      for (const preview of previews) {
        if (previews.at(-1).getBoundingClientRect().bottom <= bottom) break;
        preview.style.webkitLineClamp = '1';
      }
    }
  }
  function roster(list,empty,dm=false) {
    if (!list.length) body.append(el('p','s-muted',empty));
    for (const c of list) {
      const b=button(c.name,()=>dm?switchTo('dm',c):inspect(c),'s-person');
      b.append(el('small',c.online?'s-live':'',c.online?'● Trực tuyến':c.online===false?'Ngoại tuyến':'Nhắn tin'));
      if (dm && unread(c.id)) b.append(el('b','s-count',unread(c.id)));
      const row=el('div','s-row');
      row.append(b);
      if (!dm && canInvite(c) && c.kind!=='request') row.append(inviteButton(c));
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
    const search=el('form','s-search');
    const field=el('input');
    field.placeholder='Tên đạo hữu · có thể gõ không dấu';
    field.setAttribute('aria-label','Tên đạo hữu');
    field.maxLength=24;field.value=queryText;
    field.oninput=()=>{queryText=field.value;};
    const go=el('button','','Tìm');
    search.append(field,go);
    search.onsubmit=e=>{e.preventDefault();send('search',{name:field.value});};
    if (results) search.append(button('Xóa',()=>{queryText='';results=undefined;render();}));
    body.append(search);
    if (results) {
      body.append(el('h3','','Kết quả · '+results.length));
      roster(results,'Không tìm thấy đạo hữu.');
      return;
    }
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
    if (body.childElementCount===1) body.append(el('p','s-muted','Chạm vào một đạo hữu trong khu vực hoặc tên trong chat để kết bạn.'));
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
    info.querySelector('strong').append(el('small',c.online?'s-live':'',c.online?'  ● Trực tuyến':'  · Ngoại tuyến'));
    row.append(button('Nhắn tin',()=>switchTo('dm',c),'s-primary'));
    if (canInvite(c)) row.append(inviteButton(c));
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
      const b=button(label+(key==='party'&&invites.length?' • '+invites.length:key==='friends'&&requests()?' • '+requests():key==='dm'&&unread()?' • '+unread():''),()=>switchTo(key));
      b.setAttribute('aria-pressed',String(key===channel && (!mode || mode==='chat')));
      nav.append(b);
    }
    find('header span').textContent=mode==='chat' && team ? 'Tổ đội · '+team.members.length+'/3' : mode?'':thread?target.name:channels[channel];
    const chatting=channel==='party' && mode==='chat' && team;
    form.hidden=Boolean((mode && !chatting) || (channel==='party' && !chatting) || locked || channel==='friends' || (channel==='dm'&&!target));
    input.placeholder=attachment?'['+itemName(attachment)+']':'Nhắn '+(thread?target.name:channels[channel].toLowerCase())+'…';
    form.firstChild.textContent=attachment?'×':'＋';
    form.firstChild.setAttribute('aria-label',attachment?'Gỡ trang bị':'Đính kèm trang bị');
    body.replaceChildren();
    body.scrollTop=0;
    if (mode || thread) body.append(button(chatting?'‹ Thành viên':mode?'‹ Quay lại':'‹ Hội thoại',()=>{
      if (mode && ['emoji','bag'].includes(mode) && channel==='party') {mode='chat';render();return;}
      if (mode) switchTo(channel,target); else switchTo('dm');
    },'s-back'));
    panel.toggleAttribute('data-team-chat',Boolean(chatting));
    panel.dataset.channel=channel;
    if (channel==='party' && !mode) partyPanel();
    else if (mode==='tools') tools();
    else if (mode==='report') report();
    else if (mode==='review') review();
    else if (mode==='emoji') emoji();
    else if (mode==='profile') showProfile(profile);
    else if (mode==='loading') body.append(el('p','s-muted','Đang xem đạo hữu…'));
    else if (mode==='bag') {
      body.append(el('h3','','Chọn trang bị để chia sẻ'));
      const bag=player.equipment;
      for (const id of bag.inventory.filter(getEquipmentItem)) {
        const item={id,level:getEnhancementLevel(bag,id)};
        body.append(itemCard(item,()=>{attachment=item;mode=channel==='party'?'chat':null;render();}));
      }
      if (!bag.inventory.length) body.append(el('p','s-muted','Túi chưa có trang bị.'));
    } else if (channel==='friends') friends();
    else if (channel==='dm'&&!thread) {
      const people=new Map();
      for (const m of [...lines].reverse()) if (m.channel==='dm') people.set(partner(m).id,partner(m));
      for (const c of contacts) if (c.kind==='friend') people.set(c.id,c);
      roster([...people.values()].sort((a,b)=>unread(b.id)-unread(a.id)),'Chọn một đạo hữu để nhắn riêng.',true);
    } else {
      const visible=lines.filter(m=>(m.channel===channel || channel==='world'&&m.channel==='news') &&
        (!thread || partner(m).id===target.id));
      if (locked) body.append(el('p','s-muted','Mở gửi tin thế giới khi đạt Luyện Khí tầng 1.'));
      if (!visible.length && !locked) body.append(el('p','s-muted',channel==='party'?'Tin nhắn chỉ gửi tới thành viên tổ đội.':'Chưa có tin nhắn.'));
      for (const m of visible) {
        const row=el('div','s-line s-'+m.channel);
        const name=m.from===self?'Bạn':m.name;
        if (m.from && m.from!==self && m.key) {
          const flag=button('⚑',()=>{reported=m;mode='report';render();},'s-flag');
          flag.title='Báo cáo tin nhắn'; flag.setAttribute('aria-label',flag.title);
          row.append(flag);
        }
        row.append(el('time','',new Date(m.at).toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'})),
          m.from && m.from!==self?button(name,()=>inspect({id:m.from}),'s-name'):el('b','',name??'Thiên hạ'),
          richText(m.text));
        if (m.recruit && openLobby) row.append(button('Xem phòng',()=>{panel.close();openLobby(m.recruit,m.dungeon);},'s-link'));
        if (m.item) row.append(button('['+itemName(m.item)+']',()=>detail(m.item),'s-link'));
        body.append(row);
      }
      body.scrollTop=scroll?body.scrollHeight:top;
      markThread();
    }
  }
  form.firstChild.onclick=()=>{ if (attachment) attachment=null; else mode='bag'; render(); };
  form.onsubmit=e=>{
    e.preventDefault();
    if (form.hidden || (!input.value.trim() && !attachment) || Date.now()-waiting<1200) return;
    waiting=Date.now();
    send('post',{channel,text:input.value,target:target?.id,item:attachment?.id});
  };
  find('.s-close').onclick=()=>panel.close();
  hud.addEventListener('animationend',e=>{
    if (e.animationName==='transmission-glow') hud.classList.remove('s-pulse');
  });
  panel.addEventListener('close',()=>{openChat.blur();});
  find('.s-settings').onclick=()=>{mode=mode==='tools'?null:'tools';status.textContent='';render();};
  find('.s-emoji').append(face(0));
  find('.s-emoji').onclick=()=>{mode='emoji';render();};
  panel.addEventListener('keydown',e=>e.stopPropagation());
  panel.addEventListener('keyup',e=>e.stopPropagation());
  presence.onSocial(data=>{
    if (data.ranking || selection.receive(data)) return;
    if (partyEvent(data)) return;
    if (data.results && channel==='friends' && !mode) {results=data.results;render();return;}
    if (data.notice) {mode=null;render();status.textContent=data.notice;return;}
    if (data.reports) {queue=data;mode='review';render();return;}
    if (data.read) {
      reading=null;
      const end=lines.findIndex(m=>m.key===data.read);
      for (const m of lines.slice(0,end+1)) if (m.from===data.target && m.to===self) delete m.unread;
      if (panel.open && !mode && channel==='dm') render(false);
    }
    if (data.error) {
      status.classList.remove('s-live');
      if (mode==='loading') { mode=null; render(); }
      waiting=0;
      reading=null;
      status.textContent=data.error+(data.until?' Hết hạn '+stamp(data.until):'');
      return;
    }
    if (data.refresh) { results=undefined; socialScene.clear(); return sync(); }
    if (data.profile && mode==='loading') {
      profile=data.profile; mode='profile';render();
    }
    if (data.contacts) {
      ({self,contacts,nearby,world,moderator:admin}=data);
      updatePartyHud();
      reading=null;
      try { filters=new Set(JSON.parse(localStorage.getItem(filterKey())||'[]')); } catch {}

      const blocked=new Set(data.blocked);
      if (blocked.has(target?.id) || (mode==='profile' && blocked.has(profile?.id))) switchTo('friends');
      lines=[...lines.filter(m=>['map','party'].includes(m.channel)&&!blocked.has(m.from)),...data.recent].sort((a,b)=>a.at-b.at);
      if (panel.open && !mode && document.activeElement!==find('.s-search input')) render(channel!=='friends');
    }
    const m=data.post;
    if (m) {
      if (m.key && lines.some(line=>line.key===m.key)) return;
      if (!panel.open && !filters.has(m.channel) && (m.channel==='news' || m.from!==self)) notifyHud();
      lines.push(m);
      const bucket=lines.filter(line=>line.channel===m.channel);
      if (bucket.length>60) lines.splice(lines.indexOf(bucket[0]),1);
      if (m.from===self) {
        if (waiting && channel===m.channel && (channel!=='dm'||m.to===target?.id)) {
          input.value='';attachment=null;
        }
        waiting=0;
      }
      if (m.channel==='map' && !filters.has('map') && !fighting()) socialScene.say(m.from===self?'self':m.actor,m.text||itemName(m.item));
      if (panel.open && (!mode || mode==='chat') && (channel===m.channel || channel==='world'&&m.channel==='news')) render();
      else if (m.unread) nav.children[3].textContent=channels.dm+' • '+unread();
    }
    drawHud();
  });
  setInterval(()=>{
    const key=presence.me()?.id && presence.me().id+'/'+presence.map();
    if (connection!==key) {
      connection=key;
      markers=[];
      refreshMap();
      socialScene.clear();
      lines=lines.filter(m=>m.channel!=='map');
      drawHud();
      if (key) sync();
    }
    if (invites.some(i=>i.expires<=Date.now())) {
      invites=invites.filter(i=>i.expires>Date.now());
      drawHud();
      if (panel.open && channel==='party' && !mode) render();
    }
    if (invites.length || offer.open()) syncOffer();
    refreshPartySummary();
    socialScene.muted=fighting();
    selection.tick(key && enabled() && !fighting(),isDialogOpen());
    if (panel.open && (!enabled() || fighting())) panel.close();
    hud.hidden=!key || !enabled() || isDialogOpen() || fighting();
    if (pendingPulse && !hud.hidden) {
      pendingPulse=false;
      if (!hud.classList.contains('s-pulse')) hud.classList.add('s-pulse');
    }
    if (key && panel.open && channel==='friends' && !mode && Date.now()-lastSync>10000) sync();
  },250);
  drawHud();
  return {showMember:selection.showMember,markers:map=>markers.filter(m=>m.map===map),open:()=>panel.open || selection.open() || offer.open(),invite(){show(null,'friends',true);},select(pixels) {
    const actor=socialScene.hit(pixels);
    if (!actor || !enabled() || fighting()) return false;
    selection.select(actor);
    return true;
  }};
}
