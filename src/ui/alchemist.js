import {materialIcon} from './loot-icons.js';
import {ingredient} from './material-catalog.js';
import {inspect,pinButton} from './material-guide.js';
import {ordersPage} from './alchemy-orders.js';
import {skillTree,specialties} from './alchemy-study.js';
import {alchemyStudy, activeFurnace, furnaceInfo, furnaces, alchemistProfile, alchemistRanks, alchemistTrial, brewOdds, commonRecipes, pillQualities,
  qualityLabel, recipeMastery, successCap, alchemyMaterials, alchemyMaterialSources, effectText} from '../characters/alchemy.js';
import {canStartAlchemyTraining} from '../quests/chapter-one.js';

const pct=n=>Number((n*100).toFixed(1))+'%';
const bar=(value,max)=>`<progress value="${Math.min(value,max)}" max="${max}"></progress>`;
const icon=id=>`<img src="./assets/ui/alchemy/${id}.png" alt="">`;
const row=(label,value)=>`<div class="dan-row"><span>${label}</span><strong>${value}</strong></div>`;
const unlocked=p=>p.cultivation.initiation.learned && canStartAlchemyTraining(p);

function overview(p,profile) {
  const {grade,label,xp,next,nextLabel}=profile;
  const list=commonRecipes.map(r=>recipeMastery(p,r.id));
  const floor=alchemistRanks[grade].xp;
  const trial=alchemistTrial(p);
  const study=alchemyStudy(p);
  return `<div class="dan-banner">
    <div><small>${study.school?.name ?? 'Phẩm cấp hiện tại'} · ${study.points} điểm Đan Đạo</small><h3>${label}</h3>
    ${row('Kinh nghiệm',next ? xp+' / '+next : xp)}
    ${next ? bar(xp-floor,next-floor) : bar(1,1)}
    <small>${next ? 'Kế tiếp · '+nextLabel : 'Đã đạt phẩm cấp cao nhất'}</small></div>
  </div>
  <div class="dan-columns">
    <section><h4>Đan đạo</h4>
      ${row('Tổng số mẻ',list.reduce((n,m)=>n+m.brews,0))}
      ${row('Đã luyện',list.filter(m=>m.brews).length+' / '+list.length+' loại')}
      ${row('Đạt Tinh thông trở lên',list.filter(m=>m.level>=3).length+' loại')}
    </section>
    <section><h4>Hiệu quả phẩm cấp</h4>
      ${row('Tỷ lệ luyện thành','+'+pct(grade*.03))}
      ${row('Tỷ lệ bạo đan','+'+pct(grade*.025))}
      ${row('Tỷ lệ Thượng phẩm', '+'+pct(grade*.035))}
    </section>
  </div>
  <div class="dan-next">${!unlocked(p)?'Hoàn thành bài học nhập môn để bắt đầu luyện đan.':
    trial ? (trial.ready?'Đã đủ điều kiện thăng phẩm.':`Cần ${trial.types} loại đan từ ${qualityLabel(pillQualities[trial.quality].id)} trở lên · ${trial.passed.length}/${trial.types}`) : 'Đã hoàn tất mọi khảo hạch.'}
    <button data-go="trial">Khảo hạch ›</button></div>`;
}

function recipes(p) {
  return `<h3>Thành thạo đan phương</h3><p>Chọn một đan phương để xem tỷ lệ, công dụng và nguồn nguyên liệu.</p>`+
    commonRecipes.map(r=>{
      const m=recipeMastery(p,r.id), odds=brewOdds(p,r.id);
      return `<details name="dan-recipe"><summary>${icon(r.id)}<b>${r.name}</b>
        <span>${m.label}<small>${m.brews}${m.next?'/'+m.next:''} mẻ</small></span></summary>
        <div class="dan-detail">
        ${r.price?row('Dược vụ',p.cultivation.initiation.alchemy.orders?.known.includes(r.id)?'Đã học':r.price+' cống hiến · Linh Dược Các'):''}
        ${r.tutorial?'Luôn thành công · Chỉ mẻ đầu nhận kinh nghiệm nghề.':
          row('Luyện thành',pct(odds.success)+' · tối đa '+pct(successCap(r)))+row('Bạo đan khi thành công',pct(odds.burst))+
          (odds.effects.refine ? row('Tinh luyện (đã tính bên dưới)',pct(odds.effects.refine/100)):'')+
          row('Tốt nhất tự luyện',m.best?qualityLabel(m.best):'Chưa ghi nhận')+
          pillQualities.map(q=>row(q.label+' · '+pct(odds.quality[q.id]),effectText(r.effect,q.id)||'Hiệu quả cơ bản')).join('')}
        <h4>Nguyên liệu một mẻ</h4>
        ${Object.entries(r.costs).map(([id,n])=>row(alchemyMaterials[id]+' × '+n,alchemyMaterialSources[id])).join('')}
        </div></details>`;
    }).join('');
}

function exams(p,{grade,xp},selected,busy) {
  const exam=alchemistTrial(p,selected);
  const done=grade>=selected, current=selected===grade+1;
  return `<h3>Khảo hạch thăng phẩm</h3>
    <div class="dan-ranks">${alchemistRanks.slice(1).map(({label},i)=>
      `<button data-rank="${i+1}" aria-pressed="${i+1===selected}">${i<grade?'✓ ':''}${label.replace(' Đan Sư','')}</button>`).join('')}</div>
    <section class="dan-exam"><h4>${exam.label}</h4>
    ${row('Kinh nghiệm nghề',xp+' / '+exam.xp)}
    ${bar(xp,exam.xp)}
    ${done?'<p>Đã đạt phẩm cấp này.</p>':`
      ${row('Tự luyện đan từ '+pillQualities[exam.quality].label+' trở lên',exam.passed.length+' / '+exam.types+' loại')}
      <div class="dan-pills">${commonRecipes.filter(r=>!r.tutorial && !r.price).map(r=>
        `<span class="${exam.passed.includes(r)?'passed':''}">${icon(r.id)}${r.name.replace('Luyện Khí Đan · ','')}${exam.passed.includes(r)?' ✓':''}</span>`).join('')}</div>
      <p>Tính từ khi có khảo hạch. Không trừ đan hoặc kinh nghiệm.</p>`}
    ${row('Mỗi lần thăng phẩm','+3% luyện thành · +2,5% bạo đan')}
    </section>
    <div class="dan-next"><span role="status"></span>${done?'':`<button data-promote ${!current || !exam.ready || !unlocked(p) || busy?'disabled':''}>${busy?'Đang xét…':!current?'Cần đạt '+alchemistRanks[selected-1].label:'Thăng phẩm'}</button>`}</div>`;
}

function furnacePage(p,id,busy) {
  const f=furnaceInfo(p,id);
  const disabled=busy || !unlocked(p) || !f.unlocked;
  const operation=f.owned?'upgrade':'craft';
  const controls=furnaces.map(spec=>{
    const pot=furnaceInfo(p,spec.id);
    return `<button data-pot="${pot.id}" aria-pressed="${id===pot.id}">
      <i data-vessel="${pot.id}"></i><span>${pot.name}<small>${!pot.unlocked?'Chưa mở':pot.active?'Đang dùng':pot.owned?'Đã có':'Chưa chế tạo'}${pot.owned?' +'+pot.level:''}</small></span></button>`;
  }).join('');
  const costs=Object.entries(f.cost??{}).map(([key,n])=>{
    const stones=key==='stones';
    const have=stones?p.currency.linhThach:p.cultivation.initiation.alchemy.materials[key];
    return `<div class="dan-row" data-furnace-cost="${ingredient(key,true)}" title="${stones?'Linh thạch':alchemyMaterialSources[key]}">
      <span>${stones?'Linh thạch':alchemyMaterials[key]}</span>
      <strong class="${have<n?'dan-missing':''}">${have} / ${n}</strong></div>`;
  }).join('');
  const action=(op,text,locked)=>`<button data-operation="${op}" ${disabled||locked?'disabled':''}>${text}</button>`;
  return `<div class="dan-pots">${controls}</div>
    <div class="dan-pot-view">
      <div class="dan-stage"><i data-vessel="${id}"></i><b>${f.tier} phẩm</b></div>
      <section><h3>${f.name}${f.owned?' +'+f.level:''}</h3>
        ${row(f.effect,'+'+f.bonus+'%'+(f.owned && f.cost?' → +'+(f.bonus+1)+'%':''))}
        ${!f.unlocked?'<p>Đạt Nhất phẩm Đan Sư để nhận Thanh Đồng Lô và mở chế tạo.</p>':''}
        ${f.cost?`<h4>${f.owned?'Nâng cấp lên +'+(f.level+1):'Chế tạo'} · Nguyên liệu</h4>${costs}`:f.unlocked?'<p>Đã đạt cấp tối đa +5.</p>':''}
        <div class="dan-pot-actions">
          ${f.owned?action(f.active?'remove':'equip',f.active?'Tháo lò':'Trang bị'):''}
          ${f.cost && f.unlocked?action(operation,f.owned?'Nâng cấp':'Chế tạo',!f.affordable):''}
        </div>
      </section>
    </div>
    <p role="status">${busy?'Đang xử lý…':f.id==='jade'?'Trư Vương Đởm từ Hàn Sơn Trư Vương · Hàn tinh từ Hàn Băng Huyền Thú.':
    'Chỉ lò đang trang bị có hiệu lực. Không áp dụng cho Nhập Môn Đan và vật tư.'}</p>`;
}

export function bindAlchemist(dialog,{getPlayer,openDialog,promote,furnace,study,nearElder,order,orderTime}) {
  const body=dialog.querySelector('.dan-body');
  const pages=dialog.querySelectorAll('[data-page]');
  let busy=false, shop=false, page, selected, pot, art='fire', choice;
  function show(name,rank,message='') {
    const p=getPlayer(),profile=alchemistProfile(p);
    if (name!==page) choice=undefined;
    page=name;
    selected=rank ?? Math.min(profile.grade+1,alchemistRanks.length-1);
    for (const button of pages) button.setAttribute('aria-pressed',button.dataset.page===page);
    // Only static catalog labels and numeric game data are rendered here.
    const disabled=busy || !unlocked(p);
    body.innerHTML=page==='orders'?ordersPage(p,nearElder(),shop,disabled,orderTime()):
      page==='arts'?skillTree(p,art,disabled):
      page==='schools'?specialties(p,choice,disabled):
      page==='furnace'?furnacePage(p,pot,busy):page==='profile'?overview(p,profile):page==='recipes'?recipes(p):exams(p,profile,selected,busy);
    if(page==='furnace'){
      const f=furnaceInfo(p,pot),nodes=body.querySelectorAll('[data-furnace-cost]');
      nodes.forEach(node=>{
        const key=node.dataset.furnaceCost;
        node.firstElementChild.prepend(materialIcon(key));
        inspect(node,key);
      });
      if(nodes.length)pinButton(nodes[0].previousElementSibling,{page:'furnace',id:pot,name:f.name,costs:Object.fromEntries(Object.entries(f.cost).map(([k,n])=>[ingredient(k,true),n]))});
    }
    body.scrollTop=0;
    if (message) {
      const status=body.querySelector('[role=status]');
      status.textContent=message;
      status.scrollIntoView({block:'nearest'});
    }
  }
  dialog.querySelector('.hud-dialog-close').onclick=()=>dialog.close();
  dialog.addEventListener('click',async event=>{
    const button=event.target.closest('button');
    if (!button) return;
    const {page:to,go,rank}=button.dataset;
    if (button.dataset.ledger) {
      shop=button.dataset.ledger==='shop';
      return show('orders');
    }
    if (button.dataset.order && !busy) {
      const player=getPlayer(),{order:action,id,day,grade}=button.dataset;
      busy=true;
      show(page);
      let message;
      try { message=await order({action,id,day:Number(day),grade}); }
      catch { message='Chưa thể cập nhật dược vụ.'; }
      finally { busy=false; }
      if (dialog.open && getPlayer()===player && page==='orders') show(page,selected,message);
      return;
    }
    if (button.dataset.art) {
      art=button.dataset.art;
      return show('arts');
    }
    if (button.dataset.school || button.hasAttribute('data-cancel-school')) {
      choice=button.dataset.school;
      show('schools');
      body.querySelector('[data-confirm-school]')?.scrollIntoView({block:'nearest'});
      return;
    }
    if (!busy && (button.hasAttribute('data-learn') || button.hasAttribute('data-confirm-school'))) {
      const player=getPlayer(),source=page;
      const command=page==='arts'?{kind:'art',id:art,level:Number(button.dataset.learn)}:{kind:'school',id:choice};
      choice=undefined;
      busy=true;
      show(page);
      let message;
      try { message=await study(command); }
      catch { message='Chưa thể cập nhật Đan Đạo. Hãy thử lại.'; }
      finally { busy=false; }
      if (dialog.open && getPlayer()===player) show(page,selected,page===source?message:'');
      return;
    }
    if (button.dataset.pot) {
      pot=button.dataset.pot;
      return show('furnace');
    }
    if (button.dataset.operation && !busy) {
      const player=getPlayer(), id=pot, level=furnaceInfo(player,id).level;
      busy=true;
      show('furnace');
      let message;
      try { message=await furnace({id,operation:button.dataset.operation,level}); }
      catch { message='Chưa thực hiện được. Vui lòng thử lại.'; }
      finally { busy=false; }
      if (dialog.open && getPlayer()===player) show(page,selected,page==='furnace' && id===pot?message:'');
      return;
    }
    if (to || go) return show(to || go);
    if (rank) return show('trial',Number(rank));
    if (!button.hasAttribute('data-promote') || busy) return;
    busy=true;
    const target=selected,player=getPlayer();
    let message;
    show('trial',target);
    try { message=await promote(target); }
    catch { message='Chưa thể thăng phẩm. Hãy thử lại.'; }
    finally { busy=false; }
    if (dialog.open && getPlayer()===player && page!=='recipes') show(page,selected,page==='trial'?message:'');
  });
  return (name='profile',use=false,focus)=>{shop=use;pot=focus??activeFurnace(getPlayer())?.id ?? 'bronze';show(name);openDialog(dialog);};
}
