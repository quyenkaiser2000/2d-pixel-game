import {formulas,orderView} from '../characters/alchemy-orders.js';
import {canUseFormula} from '../characters/alchemy-service.js';
import {bestPillQuality,effectText,pillCount,qualityLabel} from '../characters/alchemy.js';

export function ordersPage(p,near,shop,disabled,now) {
  const {day,accepted,jobs,merit,known,buff,grade}=orderView(p,now);
  const button=(action,label,id='',locked=false,q='')=>
    `<button data-order="${action}" data-id="${id}" data-day="${day}" data-grade="${q}"
      ${disabled||locked||(!near && action!=='use')?'disabled':''}>${label}</button>`;
  const heading=`<div class="dan-elder">
    <img src="./assets/npcs/dan-elder.webp" alt="">
    <div><h3>Trưởng lão Đan Phòng</h3>
    <small>${near?'Linh Dược Các · Tông Môn':'Đến Linh Dược Các ở Tông Môn để nhận việc, lĩnh thưởng và học đan phương.'}</small></div>
    <strong>${merit} cống hiến</strong></div>
    <div class="dan-ledger">
      <button data-ledger="jobs" aria-pressed="${!shop}">Dược vụ hằng ngày</button>
      <button data-ledger="shop" aria-pressed="${shop}">Học & dùng đan</button>
    </div><p role="status"></p>`;
  if (!shop) return heading+jobs.map(({id,name,detail,progress,goal,reward},i)=>
    `<div class="dan-job">
      <img src="./assets/ui/alchemy/${['herb','so-ky','ho-mach'][i]}.png" alt="">
      <div><b>${name}</b> · +${reward} cống hiến<small>${detail}</small></div>
      ${progress===-1?'<strong>Đã lĩnh</strong>':progress===goal?button('claim','Lĩnh thưởng',id):
        `<strong>${progress} / ${goal}</strong>`}
    </div>`).join('')+`<div class="dan-job-foot"><small>Làm mới lúc 0 giờ Việt Nam · Lĩnh thưởng trước khi đổi ngày.</small>
    ${!accepted?button('accept','Nhận cả 3 việc'):''}</div>`;
  return heading+`<p>${buff?effectText(buff,grade)+' · ':''}Dùng viên phẩm cao nhất trước. Mẻ Nhập Môn không tiêu hiệu ứng.</p>`+
    formulas.map(item=>{
      const {id,name,description,price,effect}=item;
      const q=bestPillQuality(p,id),owned=known.includes(id);
      return `<div class="dan-job">
        <img src="./assets/ui/alchemy/${id}.png" alt="">
        <div><b>${name}</b> · ${owned?'Đã học':price+' cống hiến'}
        <small>${description}</small>${q?`<small>${qualityLabel(q)} · ${effectText(effect,q)}</small>`:''}</div>
        ${q?
          button('use','Dùng ×1 / '+pillCount(p,id),id,!canUseFormula(p,item),q):owned?'<strong>Chưa có đan</strong>':''}
        ${!owned?button('learn','Học · '+price,id,merit<price):''}
      </div>`;
    }).join('');
}
