import {lootSources} from '../characters/loot-catalog.js';
import {worldBossSchedule,worldBossWindows} from '../maps/bac-minh/boss-schedule.js';

const pad = value => String(value).padStart(2,'0');
const clock = ms => {
  const total = Math.max(0,Math.ceil(ms/1000));
  return `${pad(Math.floor(total/3600))}:${pad(Math.floor(total%3600/60))}:${pad(total%60)}`;
};
// Giờ trong ngày theo giờ Việt Nam, không phụ thuộc múi giờ máy.
const vietnamTime = ms => {
  const date = new Date(ms+7*3600*1000);
  return `${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}`;
};

const formatDamage=new Intl.NumberFormat('vi-VN',{maximumFractionDigits:2});
const vietnamDate=new Intl.DateTimeFormat('vi-VN',{dateStyle:'short',timeStyle:'medium',timeZone:'Asia/Ho_Chi_Minh'});

function cell(tag,text) {
  const node=document.createElement(tag);
  node.textContent=text;
  return node;
}

function bindLiveRanking(panel) {
  const find=selector=>panel.querySelector(selector);
  const name=find('[data-boss-rank-name]');
  const status=find('[data-boss-rank-status]');
  const list=find('[data-boss-rank-list]');
  const body=find('[data-boss-rank-rows]');
  const own=find('[data-boss-rank-own]');
  let shownBoss, shownBoard;

  return function render(boss,board) {
    if (shownBoss===boss && shownBoard===board) return;
    if (shownBoss!==boss) list.scrollTop=0;
    shownBoss=boss;
    shownBoard=board;
    panel.hidden=!boss;
    if (!boss) return;
    name.textContent=boss.name;
    const rows=board?.rows??[];
    status.hidden=Boolean(rows.length);
    status.textContent=board?.status==='live' ? 'Chưa có ai gây sát thương.' : 'Đang tải bảng xếp hạng…';
    list.hidden=!rows.length;
    const player=rows[board?.ownIndex];
    own.textContent=player ? `#${player.rank} · ${formatDamage.format(player.damage)}` : '—';
    const scrollTop=list.scrollTop;
    body.replaceChildren(...rows.map(({rank,name,damage},index)=>{
      const row=document.createElement('tr');
      const fighter=cell('th',name);
      fighter.scope='row';
      row.toggleAttribute('data-own',index===board.ownIndex);
      if (rank<=3) row.dataset.podium=rank;
      row.style.setProperty('--damage-share',`${100*damage/rows[0].damage}%`);
      row.append(cell('td',`#${rank}`),fighter,cell('td',formatDamage.format(damage)));
      return row;
    }));
    list.scrollTop=scrollTop;
  };
}

function bindKunRanking(dialog,read,watch,online) {
  const controls=[...dialog.querySelectorAll('[data-kun-view]')];
  const status=dialog.querySelector('[data-kun-ranking-status]');
  const own=dialog.querySelector('[data-kun-own-rank]');
  const top=dialog.querySelector('[data-kun-ranking-top]');
  const list=dialog.querySelector('[data-kun-ranking-list]');
  const body=dialog.querySelector('[data-kun-ranking-rows]');
  let view='current', shown, painted=false;

  function render() {
    const board=read();
    if (painted && shown===board) return;
    painted=true;
    shown=board;
    const rows=board?.rows??[];
    const messages={
      loading:'Đang tải bảng xếp hạng…',
      empty:'Chưa có kết quả trận Côn Tổ.',
      closed:'Biển Bắc Minh đang đóng.',
      settling:'Côn Tổ đã bị hạ · Đang chốt kết quả.',
      live:rows.length ? `${rows.length} người đã gây sát thương · Đang cập nhật` : 'Chưa có ai gây sát thương.',
      final:board?.at ? `Đã chốt lúc ${vietnamDate.format(board.at)} (giờ Việt Nam) · ${rows.length} người tham gia` : 'Đã chốt kết quả.'
    };
    const nextMessage=!board && !online() ? 'Bảng xếp hạng có trên máy chủ trực tuyến.' : messages[board?.status??'loading'];
    if (status.textContent!==nextMessage) status.textContent=nextMessage;

    const player=rows[board?.ownIndex];
    own.textContent=player ? `Hạng của bạn #${player.rank} · ${formatDamage.format(player.damage)} sát thương`
      : !board || board.status==='loading' ? '' : 'Bạn chưa có sát thương trong trận này.';
    own.hidden=!own.textContent || !online();
    top.hidden=list.hidden=!rows.length;
    top.replaceChildren(...rows.slice(0,3).map(({rank,name,damage})=>{
      const item=document.createElement('li');
      item.append(cell('span',`#${rank}`),cell('strong',name),cell('span',formatDamage.format(damage)));
      return item;
    }));
    const scrollTop=list.scrollTop;
    body.replaceChildren(...rows.map(({rank,name,damage},index)=>{
      const row=document.createElement('tr');
      const number=cell('td',`#${rank}`);
      const fighter=cell('th',name);
      fighter.scope='row';
      if (index===board.ownIndex) {
        row.dataset.own='';
        fighter.append(cell('small','Bạn'));
      }
      row.append(number,fighter,cell('td',formatDamage.format(damage)));
      return row;
    }));
    list.scrollTop=scrollTop;
  }

  function select(next) {
    if (view!==next) list.scrollTop=0;
    view=next;
    for (const control of controls) control.setAttribute('aria-pressed',String(control.dataset.kunView===view));
    watch(view);
    painted=false;
    render();
  }
  for (const control of controls) control.addEventListener('click',()=>select(control.dataset.kunView));
  return {open:()=>select('current'),close:()=>watch(undefined),render};
}

export function bindWorldBoss(dialog,{openDialog,boss,online,info,inside,enter,leave,ranking,watchRanking,rankingHud}) {
  let failure = '';
  const find = selector => dialog.querySelector(selector);
  const state = find('[data-wb-state]'), countdown = find('[data-wb-countdown]');
  const bar = find('[data-wb-hp]'), hpText = find('[data-wb-hp-text]'), fighters = find('[data-wb-fighters]');
  const contribution=find('[data-wb-contribution]');
  const action = find('[data-wb-action]'), message = find('[data-wb-message]'), schedule = find('[data-wb-schedule]');
  let timer, busy = false, dialogView, hudBoss;
  const renderHud=bindLiveRanking(rankingHud);
  function syncRanking() {
    watchRanking(dialogView ?? (hudBoss ? 'current' : undefined));
  }
  const leaderboard=bindKunRanking(dialog,ranking,view=>{
    dialogView=view;
    syncRanking();
  },online);

  find('[data-wb-name]').textContent = boss.name;
  if (worldBossWindows) find('[data-wb-note]').textContent = 'Mở theo khung giờ cố định (giờ Việt Nam). Boss bị hạ nằm yên đến hết khung, khung sau quay lại đầy máu. Hết giờ, mọi người được mời ra khỏi Biển Bắc Minh.';
  find('[data-wb-art]').src = boss.art;
  for (const {hour,minute,minutes} of worldBossWindows ?? []) {
    const item = document.createElement('li');
    const start = hour*60+minute, end = start+minutes;
    item.textContent = `${pad(Math.floor(start/60))}:${pad(start%60)} – ${pad(Math.floor(end/60)%24)}:${pad(end%60)}`;
    item.dataset.start = start;
    schedule.append(item);
  }

  // Ưu tiên giờ máy chủ gửi xuống; chưa nhận được thì tự tính từ lịch chung.
  function current() {
    const server = info();
    const now = Date.now()+(server?.offset ?? 0);
    const local = worldBossSchedule(now);
    const open = server ? (server.closesAt ?? Infinity)>now && server.open : local.open;
    return {now,open,closesAt:server?.closesAt ?? local.closesAt,opensAt:server?.opensAt ?? local.opensAt ?? local.nextStart,
      hp:server?.hp ?? boss.maxHp,defeated:Boolean(server?.defeated),respawnAt:server?.respawnAt,fighters:server?.fighters ?? 0,damage:server?.damage};
  }

  function render() {
    leaderboard.render();
    const status = current();
    const here = inside();
    const phase = !status.open ? 'closed' : status.defeated ? 'defeated' : 'open';
    dialog.dataset.phase = phase;
    state.textContent = phase === 'closed' ? 'Chưa mở' : phase === 'defeated' ? 'Đã bị hạ' : 'Đang mở';
    countdown.textContent = phase === 'closed' ? `Mở sau ${clock(status.opensAt-status.now)} · ${vietnamTime(status.opensAt)} giờ VN`
      : phase === 'defeated' ? (status.respawnAt ? `Hồi sinh sau ${clock(status.respawnAt-status.now)}` : 'Chờ khung giờ sau')
      : status.closesAt ? `Đóng sau ${clock(status.closesAt-status.now)}` : 'Mở cửa 24/24';
    const ratio = phase === 'open' ? Math.max(0,Math.min(1,status.hp/boss.maxHp)) : phase === 'defeated' ? 0 : 1;
    bar.style.width = `${ratio*100}%`;
    hpText.textContent = phase === 'closed' ? 'Chờ mở cửa' : `${Math.ceil(status.hp).toLocaleString('vi-VN')} / ${boss.maxHp.toLocaleString('vi-VN')}`;
    fighters.textContent = phase === 'open' ? `${status.fighters} người đang giao chiến` : '';
    const required=lootSources['kun-boss'].minDamage;
    contribution.hidden=!online() || status.damage===undefined;
    contribution.textContent=contribution.hidden?'':`Đóng góp trận này · ${status.damage.toLocaleString('vi-VN')} / ${required} sát thương`;
    const minutes = new Date(status.now+7*3600*1000);
    const nowMinute = minutes.getUTCHours()*60+minutes.getUTCMinutes();
    schedule.hidden = !worldBossWindows;
    for (const item of schedule.children) {
      const start = Number(item.dataset.start);
      item.toggleAttribute('data-live',status.open && nowMinute>=start && nowMinute<start+60);
    }
    action.textContent = busy ? 'Đang chuyển…' : here ? 'Rời biển Bắc Minh'
      : !online() ? 'Đăng nhập để tham gia' : phase === 'closed' ? 'Chưa mở cửa'
      : phase === 'defeated' ? 'Đã bị hạ · chờ hồi sinh' : 'Tiến vào Biển Bắc Minh';
    action.disabled = busy || (!here && (!online() || phase !== 'open'));
    // Giữ lại lỗi của lần bấm trước cho tới khi bấm lại; render chạy mỗi 0,5 giây.
    message.textContent = !online() && !here ? 'Cần đăng nhập tài khoản để vào.' : failure;
  }

  async function perform(operation) {
    if (busy) return;
    busy = true;
    failure = '';
    render();
    try { await operation(); }
    catch (error) { failure = error.message; }
    finally { busy = false; render(); }
  }

  action.addEventListener('click',()=>perform(inside() ? leave : enter));
  find('.hud-dialog-close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>{
    if (dialog.open) return;
    clearInterval(timer);
    leaderboard.close();
  });

  return {updateHud(mapBoss) {
    const server=info();
    hudBoss=mapBoss?.damageRanking && online() && server?.open && !server.defeated &&
      (server.closesAt ?? Infinity)>Date.now()+(server.offset ?? 0) ? mapBoss : undefined;
    syncRanking();
    const board=hudBoss && ranking();
    const liveBoard=board?.view==='current' ? board : undefined;
    const finished=['settling','final','closed'].includes(liveBoard?.status);
    renderHud(finished ? undefined : hudBoss,finished ? undefined : liveBoard);
  }, open() {
    leaderboard.open();
    render();
    openDialog(dialog);
    clearInterval(timer);
    timer = setInterval(render,500);
  }};
}
