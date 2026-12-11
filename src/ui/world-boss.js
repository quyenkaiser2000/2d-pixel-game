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

export function bindWorldBoss(dialog,{openDialog,boss,online,info,inside,enter,leave}) {
  let failure = '';
  const find = selector => dialog.querySelector(selector);
  const state = find('[data-wb-state]'), countdown = find('[data-wb-countdown]');
  const bar = find('[data-wb-hp]'), hpText = find('[data-wb-hp-text]'), fighters = find('[data-wb-fighters]');
  const contribution=find('[data-wb-contribution]');
  const action = find('[data-wb-action]'), message = find('[data-wb-message]'), schedule = find('[data-wb-schedule]');
  let timer, busy = false;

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
  dialog.addEventListener('close',()=>clearInterval(timer));

  return {open() {
    render();
    openDialog(dialog);
    clearInterval(timer);
    timer = setInterval(render,500);
  }};
}
