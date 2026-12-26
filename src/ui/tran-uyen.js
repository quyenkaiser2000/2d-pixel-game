import {roster} from '../maps/tran-uyen/enemies.js';
import {rallyPoints} from '../maps/tran-uyen/layout.js';
import {vietnamTime} from '../maps/bac-minh/boss-schedule.js';
import {tideId} from '../maps/tran-uyen/event.js';
import {lootSources} from '../characters/loot-catalog.js';
import {bindOutcome,clock} from './tide-outcome.js';
const phase={closed:'Chưa mở',ready:'Đang mở',gather:'Tập kết',running:'Giao chiến',won:'Đã giữ vững',lost:'Thất thủ'};
const details={
  'huyet-nga':'Né ngang khi Ma Khuyển lao tới để tránh bị hút máu.',
  'nhiep-hon':'Rời vòng Quỷ Hỏa trước khi lửa bùng lên.',
  'thiet-giap':'Thoát khỏi vòng Chấn Địa để tránh choáng.',
  'do-hon':'Né nhát bổ rồi lùi khỏi đòn xoay tiếp theo.',
  'ma-quan':'Hạ viện binh ở mốc 70% và 30% máu. Tránh các ấn tím.'
};
// Lấy thẳng từ bảng rơi đồ, đổi tỷ lệ ở đó là dòng này đổi theo.
export function winGifts() {
  const {guaranteed,bonus}=lootSources[tideId];
  return 'Thắng trận · '+[...guaranteed.map(({name,count})=>count+' '+name),
    ...bonus.map(({odds,gift})=>odds.toLocaleString('vi-VN')+'% nhận '+gift.count+' '+gift.name)].join(', ');
}
export function bindTide({presence,inside,issue,enter,openDialog,go}){
  const dialog=document.querySelector('#tide-dialog'),hud=document.querySelector('#tide-hud');
  const button=document.querySelector('#tide-button'),join=dialog.querySelector('.ty-join');
  const find=sel=>dialog.querySelector(sel);
  let busy=false;
  dialog.querySelector('.hud-dialog-close').onclick=()=>dialog.close();
  for(const [id,m] of Object.entries(roster)){
    const item=document.createElement('button');
    item.type='button';item.title=item.ariaLabel=m.name;
    item.style.backgroundImage='url("./assets/maps/tran-uyen/'+id+'.webp")';
    item.onclick=()=>{
      for(const el of item.parentElement.children)el.setAttribute('aria-pressed',String(el===item));
      find('.ty-tip b').textContent=m.name;find('.ty-tip span').textContent=details[id];
    };
    find('.ty-enemies').append(item);
  }
  find('.ty-enemies button:last-child').click();
  find('.ty-gifts span').textContent=winGifts();
  const lanes=[...hud.querySelectorAll('nav button')];
  const rankButton=hud.querySelector('.ty-rank'),board=hud.querySelector('#ty-board');
  let previous;
  rankButton.onclick=()=>{
    board.hidden=!board.hidden;
    rankButton.setAttribute('aria-expanded',String(!board.hidden));
    rankButton.blur();
    update();
  };
  function leaderboard(state){
    rankButton.textContent='⚔ '+state.kills+' hạ  ·  Hạng '+(state.rank??'—')+(board.hidden?'  ▸':'  ◂');
    if(board.hidden)return;
    const key=JSON.stringify(state.top);
    if(previous===key)return;
    previous=key;
    board.querySelector('p').hidden=!!state.top.length;
    board.querySelector('ol').replaceChildren(...state.top.map(({rank,name,kills})=>{
      const row=document.createElement('li');
      for(const text of ['#'+rank,name,kills]){
        const col=document.createElement('span');
        col.textContent=text;row.append(col);
      }
      return row;
    }));
  }
  lanes.forEach((b,i)=>b.onclick=()=>{b.blur();go(...rallyPoints[i]);});
  const outcome=bindOutcome({openDialog,enter,join:()=>button.click()});
  function update(){
    const here=inside(),state=(here?presence.tide():presence.worldBossInfo()?.tide);
    const {count=0,status='closed',wave=0,opensAt}=state??{};
    const offset=here?state?.offset:presence.worldBossInfo()?.offset;
    const remaining=Math.max(0,(state?.deadline??0)-Date.now()-(offset??0));
    outcome(state,here,remaining);
    const ended=status==='won'||status==='lost';
    button.toggleAttribute('data-live',status==='running'||status==='gather');
    if(dialog.open){
      find('.ty-state').textContent=phase[status]+(status==='running'?' · Đợt '+wave+'/10':'')+' · '+count+' người'+(remaining?' · '+clock(remaining):'');
      const reason=here?'':issue()||(opensAt?'Trận kế tiếp lúc '+vietnamTime(opensAt)+' (giờ Việt Nam)':'');
      find('.ty-note').textContent=reason||(status==='ready'?'Đã qua giờ tập kết · Vào là khai chiến ngay':'Luyện Khí 5 trở lên · Có thể tiếp viện giữa trận');
      join.disabled=busy||!!reason;
      join.textContent=busy?'Đang chuyển…':here?'Rời chiến trường':status==='running'?'Tiếp viện':'Tham chiến';
    }
    hud.hidden=!here||!state;
    if(hud.hidden)return;
    leaderboard(state);
    hud.querySelector('strong').textContent=ended?phase[status]:status==='gather'?'Tập kết':'Đợt '+wave+' / 10';
    hud.querySelector('time').textContent=clock(remaining);
    hud.querySelector('i').style.width=state.hp/120+'%';
    hud.querySelector('b').textContent='Tế đàn · '+state.hp.toLocaleString('vi-VN')+' / 12.000';
    lanes.forEach((b,i)=>{b.querySelector('span').textContent=state.lanes[i];});
    hud.querySelector('small').textContent=count+' người · '+state.score.toLocaleString('vi-VN')+' sát thương';
    hud.querySelector('em').textContent=ended?'Hết giờ sẽ về Tông Môn':
      [state.stun?'Choáng':'',state.bleed?'Chảy máu':'',state.slow?'Làm chậm':'',state.burn?'Thiêu đốt':'',state.mark?'Ma Ấn':''].filter(Boolean).join(' · ')||(state.waiting?'Chờ xuất trận · '+state.waiting+' / '+state.total:'Chọn tuyến để dẫn đường');
  }
  join.onclick=async()=>{
    if(busy)return;
    busy=true;update();
    try{dialog.close();await enter();}finally{busy=false;update();}
  };
  setInterval(update,250);
  return ()=>{openDialog(dialog);update();};
}
