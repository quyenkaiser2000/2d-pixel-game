import {dungeons,difficultyModes} from '../maps/dungeons.js';

export function bindDungeonCheck(dialog,{presence,openDialog,showStatus,updateParty}) {
  const find=selector=>dialog.querySelector(selector);
  const ready=find('[data-ready]'), decline=find('[data-decline]'), error=find('[data-error]');
  let current, end, timer, sending, closed=0;

  function close(message) {
    clearInterval(timer);
    closed=Math.max(closed,current.deadline);
    current=undefined;
    dialog.close();
    if (message) showStatus(message);
  }
  function tick() {
    const left=Math.max(0,end-performance.now());
    find('progress').value=left;
    find('[data-seconds]').textContent=Math.ceil(left/1000)+' giây';
    if (!left) close('Hết giờ xác nhận. Đội chưa vào bí cảnh.');
  }
  function buttons() {
    const accepted=current.members[current.index].ready;
    ready.textContent=accepted?'Đã sẵn sàng':'Sẵn sàng';
    ready.disabled=accepted || sending===current.deadline;
    decline.disabled=sending===current.deadline;
  }
  async function respond(action) {
    if (!current || sending===current.deadline) return;
    const {dungeon,mode,deadline}=current;
    sending=deadline;
    error.hidden=true;
    buttons();
    try {
      await updateParty(action,dungeon,mode,deadline);
    } catch (e) {
      if (current?.deadline!==deadline) return;
      error.textContent=e.message;
      error.hidden=false;
    } finally {
      if (sending===deadline) sending=undefined;
      if (current) buttons();
    }
  }
  ready.onclick=()=>respond('ready');
  decline.onclick=()=>respond('decline');
  dialog.oncancel=e=>{e.preventDefault();void respond('decline');};

  presence?.onSocial(({dungeonCheck:check})=>{
    if (!check || check.deadline<=closed || check.deadline<current?.deadline) return;
    if (check.started || check.cancelled) {
      closed=check.deadline;
      if (current) close(check.cancelled);
      return;
    }
    const first=current?.deadline!==check.deadline;
    current=check;
    const {dungeon,mode,members,index,remaining}=check;
    const count=members.filter(m=>m.ready).length;
    end=performance.now()+remaining;
    find('h2').textContent=dungeons.get(dungeon).name+' · '+difficultyModes[mode].name;
    find('[data-summary]').textContent=count+'/'+members.length+' sẵn sàng · Đủ đội sẽ tự động vào';
    find('ul').replaceChildren(...members.map((m,i)=>{
      const row=document.createElement('li'), name=document.createElement('span'), status=document.createElement('b');
      name.textContent=(m.leader?'★ ':'')+m.name+(index===i?' (Bạn)':'');
      status.textContent=m.ready?'✓ Sẵn sàng':'Đang chờ';
      row.classList.toggle('accepted',m.ready);
      row.append(name,status);
      return row;
    }));
    buttons();
    if (first) {
      error.hidden=true;
      clearInterval(timer);
      timer=setInterval(tick,50);
      if (!dialog.open) openDialog(dialog);
      ready.focus();
    }
    tick();
  });
}
