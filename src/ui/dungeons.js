import {bindDungeonCheck} from './dungeon-check.js';
import {gradeMaterial} from './material-grade.js';
import {materialIconUrl} from './loot-icons.js';
import {trialModes} from '../maps/trials.js';
import {icePlan} from '../maps/dong-bang-mach/pack-rules.js';
import {pointsLabel} from '../skills/skill-grades.js';
import {bindLobby} from './dungeon-lobby.js';
import {dungeons,difficultyModes,bossHpScale,dungeonDrops,dungeonMinutes} from '../maps/dungeons.js';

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

export function bindDungeons(dialog,{points=()=>11,presence,showStatus,showMember,openDialog,inviteDialog,invite,activeMap,online,load,updateParty,enter,leave}) {
  bindDungeonCheck(document.querySelector('#dungeon-check'),{presence,openDialog,showStatus,updateParty});
  const find=selector=>dialog.querySelector(selector);
  const list=find('[data-dungeons-list]'), banner=find('[data-dungeon-banner]');
  const count=find('[data-dungeon-count]'), rewards=find('[data-dungeon-rewards]');
  const action=find('[data-dungeon-enter]'), message=find('[data-dungeon-status]');
  const title=find('[data-party-title]'), roster=find('[data-party-members]');
  const partyPanel=find('[data-dungeon-party]');
  const partyButtons=[...partyPanel.querySelectorAll('[data-party-action]')];
  const cards=new Map();
  list.hidden=dungeons.size<2;
  let mode=0;
  const modes=difficultyModes.map((rule,index)=>{
    const button=element('button');
    button.type='button';
    button.append(element('strong',rule.name),element('small'));
    button.addEventListener('click',()=>{
      const visit=visits.get(selected.id);
      if(visit?.active || busy) return;
      if(party?.leader && (index===0 || visit?.cleared.includes(index-1)) && index!==visit.mode)
        return perform(()=>updateParty('mode',selected.id,index));
      delete message.dataset.error;
      mode=index;
      say('');
      render();
    });
    find('[data-modes]').append(button);
    return button;
  });
  let party, polling;
  let selected=dungeons.values().next().value, visits=new Map(), busy=false, loadError;

  for (const dungeon of dungeons.values()) {
    const button=element('button');
    button.type='button';
    const label=element('span'), summary=element('small');
    label.append(element('strong',dungeon.name),summary);
    button.append(artwork(dungeon.thumbnail),label);
    button.addEventListener('click',()=>selectDungeon(dungeon));
    list.append(button);
    cards.set(dungeon.id,{button,summary});
  }

  async function selectDungeon(dungeon) {
    if(busy || selected===dungeon || cards.get(dungeon.id).button.disabled)return;
    if(party?.leader){
      // Commit the destination only once the server accepts the change.
      await perform(()=>updateParty('mode',dungeon.id,0));
      if(message.dataset.error)return message.textContent;
      return;
    }
    selected=dungeon;
    mode=0;
    updateContents();
    if(!loadError)say(entryNotice());
    render();
  }

  function say(text='') {
    message.textContent=text;
    message.hidden=!text;
  }

  function updateContents() {
    banner.style.setProperty('--dungeon-banner',`url("${selected.banner}")`);
    for(const el of dialog.querySelectorAll('[data-drop-source]'))el.hidden=el.dataset.dropSource!==selected.id;
    find('[data-dungeon-name]').textContent=selected.name;
    find('[data-dungeon-boss]').textContent=selected.boss;
    const bossArt=find('[data-dungeon-boss-art]');
    bossArt.hidden=!selected.bossArt;
    if(selected.bossArt)bossArt.src=selected.bossArt;
  }

  // Đồ hiếm nào cũng ghi tỷ lệ của độ khó đang chọn.
  function showRewards() {
    const key=selected.id+':'+mode;
    if(rewards.dataset.shown===key)return;
    rewards.dataset.shown=key;
    rewards.replaceChildren(...dungeonDrops(selected.id,mode).map(({id,name,count,odds,foundation})=>{
      const item=element('li'), label=name+(count>1?' ×'+count:''), text=element('span',label);
      // Bí cảnh vốn chỉ mở từ Trúc Cơ thì không cần nhắc lại điều kiện.
      const chance=(odds===undefined?'Luôn có':odds.toLocaleString('vi-VN')+'%')+(foundation && !(selected.level>9)?' · cần Trúc Cơ':'');
      text.append(element('small',chance));
      item.append(artwork(materialIconUrl(id)),text);
      item.title=label+' · '+chance;
      return gradeMaterial(item,id,'row');
    }));
  }

  function entryNotice() {

    return online() ? '' : 'Đăng nhập để xem lượt và vào bí cảnh.';
  }

  function render() {
    for (const [id,{button,summary}] of cards) {
      const visit=visits.get(id);
      button.setAttribute('aria-pressed',String(id===selected.id));
      const level=dungeons.get(id).level??5;
      button.disabled=busy || !!party && (!party.leader || points()<level || [...visits.values()].some(v=>v.active)) && id!==party.destination;
      summary.textContent=visit?.active?'Đang mở':(points()<level?'Khóa · ':'')+pointsLabel(level);
    }
    const visit=visits.get(selected.id);
    const inside=activeMap()===selected.id;
    const exhausted=visit && !visit.unlimited && visit.used>=visit.limit;
    const cleared=visit?.cleared??[];
    const low=points()<(selected.level??5);
    find('.dungeon-banner-copy small').textContent=pointsLabel(selected.level??5)+' · 1–3 người'+(selected.minutes?' · '+dungeonMinutes(selected,mode)+' phút':'');
    const config={...difficultyModes[mode],...(selected.level?trialModes[mode]:{})},locked=low || mode>0 && !cleared.includes(mode-1);
    find('[data-lobby]').disabled=points()<5;
    const preview=visit && (mode!==visit.mode || party && party.destination!==selected.id);
    const members=party?.members ?? [];
    // Trưởng đội mở hộp xác nhận trước. Máy chủ chỉ tạo phòng khi cả đội đồng ý.
    const canRequestEntry=party?.leader && members.length>=1 && members.length<=3;
    count.textContent=visit?.unlimited?'Không giới hạn':`${visit?visit.limit-visit.used:'—'} / ${visit?.limit??selected.dailyLimit}`;
    modes.forEach((button,index)=>{
      button.setAttribute('aria-pressed',String(index===mode));
      button.disabled=busy || Boolean(visit?.active || party && !party.leader);
      button.lastChild.textContent=!visit?'—':cleared.includes(index)?'Đã vượt':index && !cleared.includes(index-1)?'Chưa mở':'Có thể vào';
    });
    showRewards();
    const metrics=[['Máu thủ lĩnh',Math.round((selected.level?config.hp*(1+.35*Math.max(0,members.length-1)):bossHpScale(mode,members.length||1))*100)+'%'],
      ['Sát thương',Math.round(config.damage*100)+'%'],['Hồi sinh chung',visit?.unlimited?'∞':visit?.revives??config.revives],
      ['Đồ hiếm','×'+config.rare.toLocaleString('vi-VN')]];
    find('[data-stats]').replaceChildren(...metrics.map(([label,value])=>{
      const node=element('span',label);
      node.append(element('strong',String(value)));
      return node;
    }));
    find('[data-hint]').textContent=selected.level?'Diệt đủ '+selected.counts.join(' / ')+' quái thường, tinh anh và boss phụ. '+selected.hint:'Diệt đủ '+icePlan.counts.slice(0,3).join(' / ')+' quái thường, tinh anh, boss phụ và 3 dơi băng. '+config.hint;
    find('[data-first-clear]').textContent=!visit?'Đăng nhập để xem thưởng lần đầu':exhausted?'Hỗ trợ · Không nhận vật phẩm':cleared.includes(mode)?
      'Đã nhận thưởng vượt lần đầu':'Vượt lần đầu  +'+config.first+' Linh Thạch';
    for(const label of dialog.querySelectorAll('[data-ice-odds]'))
      label.textContent=(Number(label.dataset.iceOdds)*config.rare).toLocaleString('vi-VN')+'%';
    action.textContent=busy ? 'Đang tải…' : inside ? 'Rời bí cảnh' : loadError ? 'Thử lại' :
      visit?.active ? 'Vào phòng đội' : locked ? 'Chưa mở' : !party?'Vào một mình':party.leader?'Mở bí cảnh':'Chờ trưởng đội';
    action.disabled=busy || (!inside && (!online() || (!loadError && (!visit || (!visit.active && (locked || party && (!canRequestEntry || preview)))))));
    dialog.setAttribute('aria-busy',String(busy));

    title.textContent=party ? 'Tổ đội · '+members.length+'/3' : 'Tổ đội';
    partyPanel.hidden=!selected.partyOnly;
    const inviteButton=find('[data-party-invite]');
    inviteButton.hidden=!party?.leader || members.length>=3 || !!visit?.active;
    inviteButton.disabled=busy;
    roster.replaceChildren(...members.map(member=>{
      const row=element('li');
      row.append(element('strong',member.name),element('span',member.leader?'Trưởng đội':'Đội viên'));
      return row;
    }));
    if(!party)roster.append(element('li','Vào một mình hoặc lập đội để mời thêm đạo hữu.'));
    for (const button of partyButtons) {
      const command=button.dataset.partyAction;
      button.hidden=command==='create' ? Boolean(party) : !party;
      if(command==='leave') button.textContent=party?.leader?'Giải tán':'Rời đội';
      button.disabled=busy || !online() || Boolean(visit?.active);
    }
    if(!loadError && !busy && !message.dataset.error && online()){
      say(inside?'Rời bí cảnh sẽ tự rời đội và không thể vào lại phòng này.':
        low?'Cần '+pointsLabel(selected.level??5)+' để vào.':locked?'Cần vượt mức '+difficultyModes[mode-1].name+' để mở.' :
        exhausted?'Đã hết lượt thưởng. Bạn vẫn có thể hỗ trợ đội.' :
        visit?.unlimited?'Admin local · Không giới hạn lượt thưởng và hồi sinh.':
        visit?.active?'Đội còn '+visit.revives+' lượt hồi sinh chung. Gục sẽ trở về Tông Môn.':
        party && !canRequestEntry ? 'Chờ trưởng đội mở bí cảnh.':'');

    }
  }

  function apply(data) {
    visits=new Map(data.items.map(item=>[item.id,item]));
    party=data.party;
    if(party && party.destination && party.destination!==selected.id){
      selected=dungeons.get(party.destination);
      updateContents();
      lobby.sync();
    }
    const visit=visits.get(selected.id);
    if(party || visit?.active) mode=visit?.mode??0;
    loadError=undefined;
  }

  async function refresh(showLoading=true) {
    if (busy || !online()) { render(); return; }
    busy=true;
    if (showLoading) render();
    try {
      const data=await load();
      const previous=visits.get(selected.id)?.mode;
      const preview=mode;
      apply(data);
      // Keep the leader's locked preview until the server changes the team's selection.
      if(!showLoading && party?.leader && !visits.get(selected.id)?.active && previous===mode && preview!==previous) mode=preview;
      if (showLoading) say(entryNotice());
    } catch (error) {
      loadError=error;
      say(error.message);
    } finally {
      busy=false;
      if (dialog.open) render();
    }
  }

  async function perform(operation) {
    if (busy) return;
    delete message.dataset.error;
    busy=true;
    say('');
    render();
    try {
      const data=await operation();
      if (data) apply(data);
    } catch (error) {
      message.dataset.error="1";
      say(error.message);
    } finally {
      busy=false;
      render();
    }
  }

  action.addEventListener('click',()=>{
    if (activeMap()===selected.id) return perform(leave);
    if (loadError) return refresh();
    return perform(async()=>{
      if(!party && !visits.get(selected.id)?.active){
        const target=mode;
        const destination=selected.id;
        apply(await updateParty('create'));
        selected=dungeons.get(destination);updateContents();
        if(target || selected.id!==party.destination) apply(await updateParty('mode',selected.id,target));
        return enter(selected.id,target,true);
      }
      if (visits.get(selected.id)?.active) return enter(selected.id,mode);
      const data=await updateParty('open',selected.id,mode);
      dialog.close();
      return data;
    });
  });
  for (const button of partyButtons) {
    button.addEventListener('click',()=>perform(async()=>{
      const command=button.dataset.partyAction;
      if(command==='create' && (!mode || visits.get(selected.id)?.cleared.includes(mode-1))){
        const target=mode;
        const destination=selected.id;
        apply(await updateParty('create'));
        selected=dungeons.get(destination);updateContents();
        return updateParty('mode',selected.id,target);
      }
      return updateParty(command,selected.id,mode);
    }));
  }
  function inviteMember(){
    if (!online() || !invite) return openDialog(inviteDialog);
    dialog.close();
    invite();
  }
  find('[data-party-invite]').addEventListener('click',inviteMember);
  inviteDialog.querySelector('.hud-dialog-close').addEventListener('click',()=>inviteDialog.close());
  const lobby=bindLobby(dialog,{presence,showStatus,online,dungeon:()=>selected,refresh:()=>refresh(false),
    invite:inviteMember,showMember,selectDungeon,points,
    canSelect:id=>!cards.get(id).button.disabled,
    async changeDifficulty(level){
      apply(await updateParty('mode',selected.id,level));
      render();
    },
    async start(level,active){
      if(activeMap()===selected.id){dialog.close();return;}
      const result=active ? await enter(selected.id,level) : await updateParty('open',selected.id,level);
      if(result)apply(result);
      dialog.close();
    }});
  dialog.addEventListener('close',()=>{clearInterval(polling);lobby.hide();});

  find('.hud-dialog-close').addEventListener('click',()=>dialog.close());
  function open(id) {
    selected=dungeons.get(id) ?? selected;
    visits.clear();
    mode=0;
    delete message.dataset.error;
    party=undefined;
    say(entryNotice());
    updateContents();
    render();
    openDialog(dialog);
    void refresh();
    clearInterval(polling);
    polling=setInterval(()=>{void refresh(false);lobby.poll();},4000);
  }
  return {open,lobby(key,id){open(id);lobby.show(key);}};
}
