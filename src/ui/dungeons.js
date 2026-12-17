import {dungeons} from '../maps/dungeons.js';

function element(tag,text) {
  const node=document.createElement(tag);
  if (text) node.textContent=text;
  return node;
}

function artwork(src) {
  const img=element('img');
  img.src=src;
  img.alt='';
  return img;
}

export function bindDungeons(dialog,{openDialog,inviteDialog,invite,activeMap,online,load,updateParty,enter,leave}) {
  const find=selector=>dialog.querySelector(selector);
  const list=find('[data-dungeons-list]'), banner=find('[data-dungeon-banner]');
  const count=find('[data-dungeon-count]'), rewards=find('[data-dungeon-rewards]');
  const action=find('[data-dungeon-enter]'), message=find('[data-dungeon-status]');
  const title=find('[data-party-title]'), roster=find('[data-party-members]');
  const partyPanel=find('[data-dungeon-party]');
  const partyButtons=[...partyPanel.querySelectorAll('[data-party-action]')];
  const cards=new Map();
  let party, polling;
  let selected=dungeons.values().next().value, visits=new Map(), busy=false, loadError;

  for (const dungeon of dungeons.values()) {
    const button=element('button');
    button.type='button';
    const label=element('span'), summary=element('small');
    label.append(element('strong',dungeon.name),summary);
    button.append(artwork(dungeon.thumbnail),label);
    button.addEventListener('click',()=>{
      selected=dungeon;
      updateContents();
      if (!loadError) say(entryNotice());
      render();
    });
    list.append(button);
    cards.set(dungeon.id,{button,summary});
  }

  function say(text='') {
    message.textContent=text;
    message.hidden=!text;
  }

  function updateContents() {
    banner.style.setProperty('--dungeon-banner',`url("${selected.banner}")`);
    find('[data-dungeon-name]').textContent=selected.name;
    find('[data-dungeon-boss]').textContent=selected.boss;
    find('[data-dungeon-boss-art]').src=selected.bossArt;
    find('[data-dungeon-mode]').textContent=selected.partyOnly ? 'Tổ đội' : '';
    rewards.replaceChildren(...selected.rewards.map(({image,name})=>{
      const item=element('li');
      item.append(artwork(image),element('span',name));
      return item;
    }));
  }

  function entryNotice() {
    if (online() && selected.partyOnly && !party && activeMap()!==selected.id) return 'Cần lập tổ đội (tối đa 3 người) để vào.';
    return online() ? '' : 'Đăng nhập để xem lượt và vào bí cảnh.';
  }

  function render() {
    for (const [id,{button,summary}] of cards) {
      const visit=visits.get(id);
      button.setAttribute('aria-pressed',String(id===selected.id));
      summary.textContent=visit ? `${visit.used}/${visit.limit} lượt hôm nay` : '';
    }
    const visit=visits.get(selected.id);
    const inside=activeMap()===selected.id;
    const exhausted=visit && visit.used>=visit.limit && !visit.active;
    const members=party?.members ?? [];
    const canStart=party?.leader && members.length>=1 && members.length<=3 && members.every(member=>member.ready);
    count.textContent=`${visit?.used??'—'} / ${visit?.limit??selected.dailyLimit}`;
    action.textContent=busy ? 'Đang tải…' : inside ? 'Rời bí cảnh' : loadError ? 'Thử lại' :
      visit?.active ? 'Vào phòng của đội' : exhausted ? 'Hết lượt hôm nay' : 'Mở bí cảnh';
    action.disabled=busy || (!inside && (!online() || (!loadError && (!visit || exhausted || (!visit.active && !canStart)))));
    dialog.setAttribute('aria-busy',String(busy));

    title.textContent=party ? 'Tổ đội · '+members.length+'/3' : 'Tổ đội';
    partyPanel.hidden=!selected.partyOnly;
    roster.replaceChildren(...members.map(member=>{
      const row=element('li');
      row.append(element('strong',member.name+(member.leader?' · Trưởng đội':'')),
        element('span',member.ready?'Sẵn sàng':'Chưa sẵn sàng'));
      return row;
    }));
    for (const button of partyButtons) {
      const command=button.dataset.partyAction;
      button.hidden=command==='create' ? Boolean(party) : !party;
      button.disabled=busy || !online() || (command!=='create' && Boolean(visit?.active));
    }
  }

  function apply(data) {
    visits=new Map(data.items.map(item=>[item.id,item]));
    party=data.party;
    loadError=undefined;
  }

  async function refresh(showLoading=true) {
    if (busy || !online()) { render(); return; }
    busy=true;
    if (showLoading) render();
    try {
      apply(await load());
      if (showLoading) say(entryNotice());
    } catch (error) {
      loadError=error;
      if (showLoading) say(error.message);
    } finally {
      busy=false;
      if (dialog.open) render();
    }
  }

  async function perform(operation) {
    if (busy) return;
    busy=true;
    say('');
    render();
    try {
      const data=await operation();
      if (data) apply(data);
    } catch (error) {
      say(error.message);
    } finally {
      busy=false;
      render();
    }
  }

  action.addEventListener('click',()=>{
    if (activeMap()===selected.id) return perform(leave);
    if (loadError) return refresh();
    return perform(()=>enter(selected.id));
  });
  for (const button of partyButtons) {
    button.addEventListener('click',()=>perform(()=>updateParty(button.dataset.partyAction)));
  }
  find('[data-party-invite]').addEventListener('click',()=>{
    if (!online() || !invite) return openDialog(inviteDialog);
    dialog.close();
    invite();
  });
  inviteDialog.querySelector('.hud-dialog-close').addEventListener('click',()=>inviteDialog.close());
  dialog.addEventListener('close',()=>clearInterval(polling));

  find('.hud-dialog-close').addEventListener('click',()=>dialog.close());
  return {open(id) {
    selected=dungeons.get(id) ?? selected;
    visits.clear();
    party=undefined;
    say(entryNotice());
    updateContents();
    render();
    openDialog(dialog);
    void refresh();
    clearInterval(polling);
    polling=setInterval(()=>void refresh(false),4000);
  }};
}
