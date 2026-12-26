import {dailyChests,difficultyModes,dungeons} from '../maps/dungeons.js';
import {bossFallMs} from '../maps/boss-poses.js';
import {materialIconUrl} from './loot-icons.js';

const pad=n=>String(n).padStart(2,'0');
export const clockText=ms=>{ const total=Math.max(0,Math.ceil(ms/1000)); return pad(Math.floor(total/60))+':'+pad(total%60); };

const headings={
  cleared:['Vượt bí cảnh thành công','win'],
  timeout:['Bí cảnh thất bại','loss'],
  wiped:['Bí cảnh thất bại','loss']
};
const reasons={
  timeout:'Đã hết giờ mà chưa hạ được boss.',
  wiped:'Cả đội đã gục và hết lượt hồi sinh.'
};
// Vì sao không có rương boss, khi lượt đã thắng.
const chestNotes={
  limited:`Hôm nay đã dùng hết ${dailyChests} lượt rương nên không có rương boss.`,
  out:'Bạn đã bị loại trước khi boss gục nên không có rương boss.',
  idle:'Bạn chưa gây sát thương lên quái nên không có rương boss.'
};

// Nội dung bảng kết toán, chỉ gồm phần của chính người xem.
export function resultSummary(data,mapName=id=>id) {
  const {dungeon,mode=0,outcome,elapsed,gifts=[],chest,left,first,team,inside,returnMap,exact,preview}=data;
  const [title,tone]=headings[outcome], won=outcome==='cleared';
  const notes=[];
  if (preview) notes.push('Phòng thử boss không có phần thưởng.');
  else if (won && chest!=='given') notes.push(chestNotes[chest]);
  else if (won && first) notes.push('Đã gồm thưởng Linh Thạch lần đầu vượt độ khó này.');
  if (!won) notes.push('Thất bại không trừ lượt rương trong ngày.');
  if (Number.isFinite(left)) notes.push(`Hôm nay còn ${left}/${dailyChests} lượt rương.`);
  return {title,tone,reason:reasons[outcome]??'',
    facts:[['Bí cảnh',dungeons.get(dungeon)?.name??dungeon],['Độ khó',difficultyModes[mode].name],['Thời gian',clockText(elapsed)]],
    gifts,empty:gifts.length ? '' : 'Không nhận được vật phẩm nào.',notes,
    exit:inside ? `Rời bí cảnh sẽ về ${mapName(returnMap)}${exact ? ', đúng chỗ bạn đứng lúc vào' : ''}${team ? '. Tổ đội được giữ nguyên' : ''}.` : '',
    button:inside ? 'Rời bí cảnh' : 'Đóng'};
}

export function bindDungeonResult({dialog,openDialog,busy,leave,mapName}) {
  const find=selector=>dialog.querySelector(selector);
  const list=find('ul'),leaveButton=find('[data-leave]'),closeButton=find('.hud-dialog-close'),timer=find('time');
  let shown,deadline,ticking,opening;

  const forced=()=>Boolean(shown?.inside && shown.outcome!=='cleared');
  function text(tag,value) { const node=document.createElement(tag); node.textContent=value; return node; }

  function render() {
    const view=resultSummary(shown,mapName);
    dialog.dataset.tone=view.tone;
    dialog.style.setProperty('--dungeon-art',`url("${dungeons.get(shown.dungeon)?.banner??''}")`);
    find('h2').textContent=view.title;
    find('[data-reason]').textContent=view.reason;
    find('[data-reason]').hidden=!view.reason;
    find('dl').replaceChildren(...view.facts.map(([name,value])=>{ const row=document.createElement('div'); row.append(text('dt',name),text('dd',value)); return row; }));
    list.replaceChildren(...view.gifts.map(({id,name,count})=>{
      const row=document.createElement('li'),icon=new Image();
      icon.src=materialIconUrl(id);
      icon.alt='';
      row.append(icon,text('span',name),text('b','+'+count.toLocaleString('vi-VN')));
      return row;
    }));
    list.hidden=!view.gifts.length;
    find('[data-empty]').textContent=view.empty;
    find('[data-empty]').hidden=!view.empty;
    find('[data-notes]').replaceChildren(...view.notes.map(note=>text('p',note)));
    find('[data-exit]').textContent=view.exit;
    leaveButton.textContent=view.button;
    // Thất bại thì phòng đã đóng: chỉ còn rời đi. Thắng thì có thể đóng bảng để ở lại xem.
    closeButton.hidden=forced();
    tick();
  }

  function tick() {
    const left=deadline-performance.now();
    timer.hidden=!forced();
    if (forced()) timer.textContent='Tự rời sau '+clockText(left);
  }

  function open() {
    clearTimeout(opening);
    if (!shown) return;
    // Bảng khác đang mở hoặc đang chuyển cảnh thì chờ, không chen ngang.
    if (!dialog.open && busy()) { opening=setTimeout(open,400); return; }
    render();
    if (!dialog.open) openDialog(dialog);
    clearInterval(ticking);
    ticking=setInterval(tick,250);
  }

  function hide() {
    clearTimeout(opening);
    clearInterval(ticking);
    shown=undefined;
    if (dialog.open) dialog.close();
  }

  dialog.addEventListener('cancel',event=>{ if (forced()) event.preventDefault(); });
  closeButton.addEventListener('click',()=>dialog.close());
  leaveButton.addEventListener('click',async()=>{
    if (!shown?.inside) return hide();
    // Bảng nằm trên mọi lớp nên phải đóng ngay, nếu không nó che mất màn hình chuyển bản đồ. Rời không được thì mở lại.
    dialog.close();
    if (await leave()) hide();
    else open();
  });

  return {
    receive(data) {
      // Máy chủ gửi lại sau khi nối lại mạng: bảng này đã hiện rồi thì thôi.
      if (shown?.run===data.run) return;
      shown=data;
      deadline=performance.now()+(data.closesIn??0);
      clearTimeout(opening);
      // Chờ cảnh boss gục hoặc cảnh mình gục xong rồi mới mở bảng.
      opening=setTimeout(open,data.outcome==='cleared' && data.inside ? bossFallMs+700 : 900);
    },
    // Đã ra khỏi phòng bằng đường khác (hết giờ chờ, hồi sinh): bảng ở lại để đọc, nút chỉ còn đóng.
    outside() {
      if (!shown?.inside) return;
      shown={...shown,inside:false};
      if (dialog.open) render();
    },
    hide,
    get pending() { return Boolean(shown); }
  };
}
