import {getSpiritRoot} from '../characters/spirit-roots.js';
import {daoBarId, inFoundation} from '../characters/dao-co.js';
import {poolQuota, quota} from '../characters/offline-retreat.js';

const storageKey='luyen-kiem:controls-v2';
const read=()=>{try{return JSON.parse(localStorage.getItem(storageKey))??{};}catch{return {};}};
const save=state=>{try{localStorage.setItem(storageKey,JSON.stringify(state));}catch{}};

export function bindHuntSettings(camps,onChange) {
  const state=read();
  const panel=document.querySelector('#controls-panel');
  panel.insertAdjacentHTML('beforeend',`
    <fieldset class="settings-group phase-options" id="hunt-options">
      <legend>Auto săn quái</legend>
      <label>Bãi săn <select id="hunt-camp"></select></label>
      <label>Bán kính <select id="hunt-range"><option value="100">100 bước</option><option value="180" selected>180 bước</option><option value="320">320 bước</option></select></label>
      <label>Ưu tiên <select id="hunt-priority"><option value="near">Gần nhất</option><option value="elite">Tinh anh, biến dị</option><option value="weak">Ít máu nhất</option></select></label>
      <label>Thiền hồi máu <select id="hunt-heal"><option value="0">Tắt</option><option value="0.3" selected>Dưới 30%</option><option value="0.5">Dưới 50%</option></select></label>
      <small>Bật Auto trên bản đồ săn để áp dụng. Chỉ săn quái. Gần người chơi ở vùng PK, Auto chỉ dùng đòn thường. Nghỉ khi an toàn đến 90% máu. Di chuyển thủ công để tắt.</small>
    </fieldset>
    <fieldset class="settings-group phase-options">
      <legend>Bố trí nút · Điện thoại ngang</legend>
      <label>Nhóm <select id="touch-group"><option value="pad">Cần di chuyển</option><option value="skills">Kỹ năng</option><option value="actions">Nút chiến đấu</option></select></label>
      <label>Kích thước <input type="range" min="85" max="115" step="5" id="touch-scale"></label>
      <label>Dịch ngang <input type="range" min="-60" max="60" id="touch-x"></label>
      <label>Dịch dọc <input type="range" min="-50" max="50" id="touch-y"></label>
      <button type="button" id="touch-reset">Khôi phục bố trí</button>
    </fieldset>`);
  const find=id=>panel.querySelector('#'+id);
  const select=find('hunt-camp'), group=find('touch-group');
  const inputs=['scale','x','y'].map(key=>find('touch-'+key));
  function apply() {
    for (const id of ['pad','skills','actions']) {
      const [scale,x,y]=state[id]??[100,0,0];
      const css=document.documentElement.style;
      css.setProperty('--'+id+'-size',String(scale/100));
      css.setProperty('--'+id+'-x',x+'px');
      css.setProperty('--'+id+'-y',y+'px');
    }
  }
  function loadGroup() {
    inputs[1].min=group.value==='pad'?-2:-60;
    inputs[1].max={pad:60,skills:3,actions:2}[group.value];
    inputs[2].max=group.value==='skills'?12:2;
    const values=state[group.value]??[100,0,0];
    inputs.forEach((input,i)=>input.value=values[i]);
    apply();
  }
  group.onchange=loadGroup;
  find('touch-reset').onclick=()=>{
    for(const id of ['pad','skills','actions']) delete state[id];
    save(state);
    loadGroup();
  };
  inputs.forEach(input=>input.oninput=()=>{
    state[group.value]=inputs.map(el=>el.valueAsNumber);
    apply();
    save(state);
  });
  loadGroup();
  for(const el of panel.querySelectorAll('#hunt-options select')) {
    if (state[el.id] && el!==select) el.value=state[el.id];
    el.onchange=()=>{
      state[el===select?'camp-'+camps()[0]?.area:el.id]=el.value;
      save(state);
      onChange();
    };
  }
  function huntChoices() {
    return camps().flatMap(camp=>camp.sites?.map((site,index)=>({
      id:index ? camp.id+'@'+index : camp.id, name:site.name+' · '+camp.name,
      area:camp.area, points:site.spawns
    })) ?? [camp]);
  }
  return {
    refresh() {
      const list=huntChoices();
      select.replaceChildren(new Option('Tại chỗ','here'),new Option('Bãi gần nhất','nearest'),
        ...list.map(c=>new Option(c.name,c.id)));
      const choice=state['camp-'+list[0]?.area];
      if (choice) select.value=choice;
      select.disabled=!list.length;
    },
    policy(hero) {
      const list=huntChoices();
      if (!list.length) return;
      const distance=([x,y])=>Math.hypot(hero.x-x,hero.y-y);
      // Boss ngoài đồng chỉ săn khi người chơi tự chọn.
      const [x,y]=list.filter(c=>select.value==='nearest' ? !c.field : select.value===c.id)
        .flatMap(c=>c.points).sort((a,b)=>distance(a)-distance(b))[0]??[hero.x,hero.y];
      return {x,y,radius:Number(find('hunt-range').value),priority:find('hunt-priority').value,heal:Number(find('hunt-heal').value)};
    }
  };
}

// Thanh đã nhận: từng Linh căn ở Luyện Khí, tu vi của tầng hoặc hành đang dung hợp ở Trúc Cơ.
export function retreatBar(player,element) {
  if (element===daoBarId) return player.tier.label;
  const name=getSpiritRoot(element)?.name;
  if (!name) return '';
  return inFoundation(player) ? 'Dung hợp hành '+name : 'Linh căn '+name;
}

const percent=n=>(100*n).toLocaleString('vi-VN',{maximumFractionDigits:2})+'%';
export function spanText(ms) {
  const total=Math.floor(ms/1000), hours=Math.floor(total/3600), minutes=Math.floor(total/60)%60, seconds=total%60;
  return [hours && hours+' giờ', minutes && minutes+' phút', !hours && (seconds || !minutes) && seconds+' giây'].filter(Boolean).join(' ');
}

// Nội dung bảng tu offline. Hết giờ hay không nhận được gì vẫn nói rõ lý do và con số.
export function retreatSummary(player,{ms,away=ms,element,from,to,stop},left) {
  const fusing=inFoundation(player) && element!==daoBarId, unit=fusing?'dung hợp':'tu vi', bar=retreatBar(player,element);
  const spent=quota-left;
  const today=left>0 ? `Hôm nay đã dùng ${spanText(spent)}, còn ${spanText(left)} tu offline.`
    : `Hôm nay đã dùng hết 60 phút tu offline${ms ? '' : ' nên lần này không được tính'}. Đặt lại lúc 0 giờ.`;
  const reason=stop==='full' ? (fusing ? 'Dung hợp đã xong. Hành này đã nhập vào Đạo Cơ.' : 'Đã đầy tu vi. Mở Tu Vi để kiểm tra điều kiện tiến tầng.')
    : stop==='changed' ? 'Thanh tu vi đang chọn đã đổi so với lúc thoát nên không được tính.'
    : stop==='quota' && ms ? 'Phần còn lại không được tính vì mỗi ngày chỉ có 60 phút.'
    : '';
  return {title:ms ? 'Tu offline đã nhận' : stop==='quota' ? 'Hết giờ tu offline' : 'Tu offline không được tính',
    gain:`+${percent(to-from)} ${unit}`, change:`${percent(from)} → ${percent(to)}`,
    rows:[['Vắng mặt',spanText(away)],['Được tính',spanText(ms)],[bar,`${percent(from)} → ${percent(to)}`]],reason,today,to};
}

export const poolClosedText='Hôm nay đã tu đủ 3 giờ trong Linh Trì. 0 giờ đặt lại.';

// Vừa dùng hết 3 giờ online trong ngày: lượt vừa rồi tăng từ đâu tới đâu, và còn tu offline được không.
export function poolSummary(player,{element,from,to},offlineLeft) {
  const unit=inFoundation(player) && element!==daoBarId ? 'dung hợp' : 'tu vi';
  return {title:'Hết 3 giờ tu luyện hôm nay',gain:`+${percent(to-from)} ${unit}`,
    rows:[['Đã tu trong Linh Trì hôm nay',spanText(poolQuota)],[retreatBar(player,element),`${percent(from)} → ${percent(to)}`]],
    reason:offlineLeft>0 ? `Còn ${spanText(offlineLeft)} tu offline: cứ đứng trong nước Linh Trì rồi thoát game là được tính.` : 'Hôm nay cũng đã dùng hết 60 phút tu offline.',
    today:'0 giờ đặt lại, có 3 giờ mới.',to};
}

export function showRetreatReport(player,report,left,openDialog) {
  openReport(retreatSummary(player,report,left),!report.ms,openDialog);
}
export function showPoolReport(player,report,offlineLeft,openDialog) {
  openReport(poolSummary(player,report,offlineLeft),report.to<=report.from,openDialog);
}

function openReport({title,gain,rows,reason,today,to},empty,openDialog) {
  document.querySelector('#retreat-report')?.close();
  const dialog=document.createElement('dialog');
  dialog.id='retreat-report';
  dialog.className='hud-dialog';
  dialog.innerHTML=`<form method="dialog">
    <small>LINH TRÌ · NHẬP ĐỊNH</small><h2>${title}</h2>
    <strong data-empty="${empty}">${gain}</strong>
    <progress value="${to}" max="1"></progress>
    <dl>${rows.map(([name,value])=>`<div><dt>${name}</dt><dd>${value}</dd></div>`).join('')}</dl>
    ${reason?`<p>${reason}</p>`:''}
    <p>${today}</p>
    <button class="appearance-equip" autofocus>Tiếp tục</button></form>`;
  document.body.append(dialog);
  dialog.onclose=()=>dialog.remove();
  openDialog(dialog);
}
