import {advancePreview,defaultGrades,foundationFailureBonusCap} from '../characters/intro-cultivation.js';
import {foundationTiers} from '../characters/cultivation-tiers.js';
import {pillGrades,pillQualities,qualityLabel,bestPillQuality,pillEffects} from '../characters/alchemy.js';
import {getSpiritRoot} from '../characters/spirit-roots.js';
import {foundationComparison} from '../characters/dao-preview.js';
import {spiritRootUnlockCost} from '../characters/spirit-roots.js';
import {fusionStages} from '../characters/dao-co.js';

const pct=n=>Number((100*n).toFixed(2)).toLocaleString('vi-VN')+'%';
const title=plan=>plan.kind==='root'?
  getSpiritRoot(plan.element).name+' · Luyện Khí '+(plan.next.level-1)+' → '+plan.next.level:plan.next.label;
const spent=grades=>pillQualities.map(q=>{
  const n=grades.filter(id=>q.id===id).length;
  return n?n+' '+q.label:'';
}).filter(Boolean).join(', ');

function sheet(plan,heading) {
  const dialog=document.createElement('dialog');
  dialog.className='hud-dialog rite-sheet';
  dialog.setAttribute('aria-label',heading);
  dialog.innerHTML=`<header><img alt="" src="./assets/ui/alchemy/${plan.pill.id}.png">
    <div><h2>${heading}</h2><span>${title(plan)}</span></div>
    <strong></strong></header><section></section><footer></footer>`;
  document.querySelector('#quiet-seat-dialog').after(dialog);
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  return dialog;
}

const risky=plan=>plan.kind==='foundation'||plan.falseCore;

// Trước khi lên Trúc Cơ với ít hơn năm hành: cho thấy sức mạnh đủ Ngũ hành và giá mở về sau.
function comparisonMarkup(player) {
  if (player.spiritRoots.rootIds.length>4) return '';
  const {now,full}=foundationComparison(player);
  const [first,last]=[fusionStages[0],fusionStages.at(-1)];
  const column=(label,{grade,stats,power})=>`<li><b>${label}</b><span>Đạo Cơ ${grade}</span><span>Lực chiến ${power}</span>
    <span>Máu ${stats.maxHp} · Công ${stats.attack} · Thủ ${stats.defense}</span></li>`;
  return `<div class="rite-compare"><p>Chỉ số tu vi khi vừa lên Trúc Cơ, chưa tính trang bị</p>
    <ul>${column('Đột phá bây giờ · '+now.count+' hành',now)}${column('Mở đủ 5 hành rồi đột phá',full)}</ul>
    <p>Lên Trúc Cơ vẫn mở thêm hành được và mạnh ngang nhau, nhưng tốn hơn: mỗi hành từ ${spiritRootUnlockCost} Mảnh Linh Căn thành ${first.fragments} Mảnh, ${first.pills} đan đúng hành và ${first.hours} giờ vận công, càng về sau càng đắt (tới ${last.fragments} Mảnh, ${last.pills} đan, ${last.hours} giờ).</p></div>`;
}

export function choosePills(player,plan,protect) {
  const dialog=sheet(plan,'Chọn đan đột phá');
  const choice={element:plan.element,target:plan.next.id,grades:defaultGrades(player,plan)};
  const foundation=plan.kind==='foundation';
  const body=dialog.querySelector('section');
  const options=(id,effect)=>pillQualities.map(({id:q,label})=>{
    const count=pillGrades(player,id)[q];
    return `<option value="${q}" ${count?'':'disabled'}>${label} ×${count} · +${pct(pillEffects[effect][q])}</option>`;
  }).join('');
  body.innerHTML=`<b>${plan.pill.name} × ${plan.cost}</b>
    ${foundation?comparisonMarkup(player):''}
    <div class="rite-slots">${choice.grades.map((q,i)=>`<label>Viên ${i+1}
      <select data-slot="${i}">${options(plan.pill.id,foundation?'foundation':'advance')}</select></label>`).join('')}</div>
    ${risky(plan)?`<label>Hộ Mạch Đan<select data-guard><option value="">Không dùng</option>${options('ho-mach','guard')}</select></label>`:''}
    <div class="rite-summary" aria-live="polite"></div>`;
  const footer=dialog.querySelector('footer');
  footer.innerHTML='<button>Quay lại</button><button class="appearance-equip">Đột phá</button>';
  const [back,submit]=footer.children;
  const slots=[...body.querySelectorAll('[data-slot]')];
  slots.forEach((select,i)=>select.value=choice.grades[i]);
  const guard=body.querySelector('[data-guard]');
  if (guard && protect) guard.value=bestPillQuality(player,'ho-mach')??'';
  function update() {
    choice.grades=slots.map(s=>s.value);
    choice.guardQuality=guard?.value||undefined;
    const preview=advancePreview(player,plan,choice,!!choice.guardQuality);
    const summary=body.querySelector('.rite-summary');
    submit.disabled=!preview;
    dialog.querySelector('strong').textContent=preview?pct(preview.total):'—';
    if (!preview) {
      summary.textContent='Không đủ số viên cùng phẩm đã chọn. Hãy đổi phẩm một viên.';
      return;
    }
    const parts=['Gốc '+pct(preview.base),(slots.length>1?'Đan trung bình +':'Đan +')+pct(preview.pill)];
    if (preview.persistence) parts.push('Tích lũy +'+pct(preview.persistence));
    if (preview.convergence) parts.push('Hội tụ +'+pct(preview.convergence));
    if (preview.guard) parts.push('Hộ mạch +'+pct(preview.guard));
    const risk=foundation?(choice.guardQuality?'Mất 1 Hộ Mạch Đan, giữ nguyên tu vi.':'Mọi linh căn còn 50% tu vi.'):
      plan.kind==='layer'?(choice.guardQuality?'Mất 1 Hộ Mạch Đan, giữ nguyên tu vi.':'Đạo Cơ còn '+(plan.falseCore?80:90)+'% tu vi, lần sau +5% tỷ lệ thành công.'):'Căn này còn 90% tu vi, lần sau +5% tỷ lệ thành công.';
    summary.innerHTML=`<b>Tỷ lệ thành công ${pct(preview.total)}</b> · ${parts.join(' · ')}
      <p>${foundation?'Mọi linh căn sẽ nhập thành một Đạo Cơ.':plan.falseCore?'Giả Đan là cảnh giới cao nhất hiện tại.':'Tu vi đầu tầng mới '+pct(preview.surplus)+'.'} Tiêu ${plan.cost} viên ${plan.pill.name}.</p>
      ${preview.total<1?`<p class="rite-risk">Thất bại · ${risk}</p>`:''}`;
  }
  update();
  body.onchange=update;
  return new Promise(resolve=>{
    back.onclick=()=>dialog.close();
    submit.onclick=()=>{update();if (!submit.disabled) dialog.close('confirm');};
    dialog.addEventListener('close',()=>resolve(dialog.returnValue==='confirm'?choice:undefined),{once:true});
    dialog.showModal();
  });
}

export function showRiteResult(plan,preview,success,progress,before,after) {
  const dialog=sheet(plan,success?'Đột phá thành công':'Đột phá thất bại');
  dialog.classList.toggle('rite-loss',!success);
  dialog.querySelector('strong').textContent=pct(preview.total);
  const lines=[['Tỷ lệ đã dùng',pct(preview.total)],['Đã dùng',plan.pill.name+' · '+spent(preview.grades)]];
  if (preview.guardQuality) lines.push(['Hộ Mạch Đan',qualityLabel(preview.guardQuality)+(success?' · Không tiêu hao':' · Đã dùng 1 viên')]);
  if (success) {
    lines.push([plan.kind==='root'?'Tầng mới của căn':'Cảnh giới mới',plan.next.label],...(plan.falseCore?[]:[['Tu vi đầu tầng',pct(progress)]]),
      ['Chỉ số',`Máu ${before.maxHp} → ${after.maxHp} · Công ${before.attack} → ${after.attack} · Thủ ${before.defense} → ${after.defense}`]);
  } else {
    const foundation=plan.kind==='foundation';
    const bonus=Math.min(foundation?foundationFailureBonusCap:1,preview.persistence+.05);
    lines.push(['Giữ nguyên tầng',foundation?'Luyện Khí 9':plan.kind==='layer'?foundationTiers[plan.next.level-2].label:'Luyện Khí '+(plan.next.level-1)],
      [foundation?'Tu vi mọi linh căn':plan.kind==='layer'?'Tu vi Đạo Cơ':'Tu vi căn đang luyện','100% → '+pct(progress)],
      ['Tích lũy lần sau','+'+pct(bonus)+' tỷ lệ thành công']);
  }
  dialog.querySelector('section').innerHTML=lines.map(([key,value])=>`<div class="rite-row"><span>${key}</span><b>${value}</b></div>`).join('');
  dialog.querySelector('footer').innerHTML='<button class="appearance-equip">Về Tu Vi</button>';
  dialog.querySelector('button').onclick=()=>dialog.close();
  dialog.showModal();
}
