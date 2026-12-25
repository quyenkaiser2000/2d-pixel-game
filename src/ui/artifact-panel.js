import {inspect,pinButton} from './material-guide.js';
import { cultivationBaseStats } from '../characters/spirit-root-stats.js';
import {drawArtifactSkill,loadArtifactArt} from '../effects/artifact-skill-fx.js';
import {mirrorId as iceId} from '../effects/ice-mirror-fx.js';
import {icePreviewSeconds,prepareIcePreview} from './ice-mirror-preview.js';
import {playCombatCue} from '../effects/combat-sound.js';
import {drawLotusFlight,lotusStyles} from '../effects/lotus-flight.js';
import {drawWindSword,windStyles} from '../effects/wind-sword.js';
import {drawMirror,mirrorStyles} from '../effects/ancient-mirror.js';
import {flightAppearance,mirrorId,lotusId,activeArtifact, flightGear, artifacts, artifactStats, maxArtifactLevel, previewArtifact} from '../characters/artifacts.js';
import {collectEquipmentStats, equipmentMaterials} from '../characters/equipment.js';
import {getSpiritStones} from '../characters/currency.js';
import {artifactSkill} from '../skills/artifact-combat.js';
import {foundationStats} from '../skills/foundation-skills.js';
import {calculateCombatPower} from '../skills/combat-stats.js';
import {materialIconUrl} from './loot-icons.js';

const sprite=id=>new URL(`../../assets/ui/artifacts/${id}.png`,import.meta.url).href;
const statName={speed:'Tốc độ bay',attack:'Tấn công', defense:'Phòng ngự', maxHp:'Máu', maxQi:'Chân khí', maxStamina:'Thể lực'};
const materials=new Map(equipmentMaterials.map(item=>[item.id,item]));
materials.set('linh-thach',{label:'Linh Thạch',source:'Điểm danh, Nhật Vụ, săn Tuyết Lang'});
const number=new Intl.NumberFormat('vi-VN').format;
function lookName(id,level) {
  return id===mirrorId ? mirrorStyles[level-1] : (id===lotusId?lotusStyles:windStyles)[level-1].name;
}

function lookColor(id,level) {
  if (id===mirrorId) return ['#899cff','#58e7dc','#c194ff','#94eaff','#ffdc78'][level-1];
  return (id===lotusId?lotusStyles:windStyles)[level-1].light;
}

function paintFlight(canvas,id,level,time,moving=false) {
  const ctx=canvas.getContext('2d');
  const sword=id!==mirrorId && id!==lotusId;
  const draw=sword?drawWindSword:id===mirrorId?drawMirror:drawLotusFlight;
  const scale=canvas.width/(sword?88:124);
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.save();
  ctx.translate(canvas.width/2,canvas.height/2);
  ctx.scale(scale,scale);
  draw(ctx,sword && !moving?4:1,time,level,moving);
  ctx.restore();
}

const steps=['','I','II','III','IV','V'];

// Small sigils stay distinct even when the item list collapses to icons.
const sigils={
  [mirrorId]:'M10 1a9 9 0 1 1 0 18a9 9 0 1 1 0-18M10 3a7 7 0 1 0 0 14a7 7 0 1 0 0-14M10 4L12 9L16 10L12 11L10 16L8 11L4 10L8 9Z',
  'thanh-phong-kiem':'M2 17L6 13L3 10L5 9L7 11L16 2L19 1L18 5L9 13L11 15L10 17L7 14L3 19Z',
  'thanh-lien':'M10 2Q4 8 10 14Q16 8 10 2M2 6Q2 15 9 15Q5 11 6 8ZM18 6Q18 15 11 15Q15 11 14 8ZM2 14L10 17L18 14L15 18H5Z',
  'huyen-chung':'M10 1L17 5V10L15 14L10 19L5 14L3 10V5ZM10 4L5 7V10L10 16L15 10V7ZM10 6L13 9L10 13L7 9Z',
  'xich-ho-lo':'M9 1Q12 8 5 10L4 6Q-1 17 9 19Q5 15 11 10Q10 14 14 15L12 19Q20 16 17 7L15 10Q16 5 9 1',
  'bang-kinh':'M9 1H11V6L15 4H18L15 8L12 10L15 12L18 16H15L11 14V19H9V14L5 16H2L5 12L8 10L5 8L2 4H5L9 6ZM10 7L7 10L10 13L13 10Z',
  'loi-an':'M11 1H17L11 8H17L5 19L8 12H3Z',
  'nhat-nguyet':'M9 1A9 9 0 1 0 19 11A8 8 0 0 1 9 1M14 1L15 5L19 6L15 7L14 11L13 7L9 6L13 5Z',
  passive:'M10 1L13 6L19 10L13 14L10 19L7 14L1 10L7 6ZM10 5L5 10L10 15L15 10ZM10 7L12 10L10 13L8 10Z'
};

function halo() {
  const petals=Array.from({length:12},(_,i)=>`<g transform="rotate(${i*30})">
    <path d="M-27-104Q-7-119 0-139Q7-119 27-104M-13-123L0-146L13-123"/>
    <path fill="currentColor" d="M0-142L4-133L0-125L-4-133Z"/>
    <path d="M-7-112L0-119L7-112L0-108ZM-22-132L-20-124M22-132L20-124"/>
  </g>`).join('');
  return `<svg class="bao-halo" viewBox="-160 -160 320 320" aria-hidden="true" fill="none" stroke="currentColor">
    <circle r="148" opacity=".4"/><circle r="153" stroke-width="2" stroke-dasharray="1 9.014"/>
    <circle r="136" stroke-dasharray="29 6.6" opacity=".75"/>
    <circle r="121" opacity=".55"/><circle r="106"/><circle r="101" stroke-dasharray="1 4" stroke-width="3"/>
    ${petals}
  </svg>`;
}

function previewPower(player,slot,id,level) {
  const {equipped,enhancements,artifacts,flightGear}={
    ...player.equipment,[slot]:{active:id,levels:{[id]:level}}
  };
  const stats=collectEquipmentStats(player.tier,equipped,enhancements,artifacts,cultivationBaseStats(player),flightGear);
  return calculateCombatPower(foundationStats(stats,player.skillBook?.hasLearned('co-ban-boi-nguyen')?['co-ban-boi-nguyen']:[]),player.spiritRoots);
}

export function bindArtifactPanel(panel,act,slot='artifacts') {
  const flight=slot==='flightGear';
  const catalog=flight?flightGear:artifacts;
  const noun=flight?'pháp khí':'pháp bảo';
  const unit=stat=>stat==='speed'?'%':'';
  let player, selected, busy=false;
  panel.classList.toggle('flight-panel',flight);
  panel.innerHTML=`
    <div class="bao-top">
      <button type="button" data-bao-back>‹ Trang bị</button>
      <span class="bao-current"></span>
      <b class="bao-wallet"><img alt="" src="${materialIconUrl('linh-thach')}"><span></span></b>
    </div>
    <div class="bao-layout">
      <nav class="bao-list" aria-label="Chọn ${noun}"></nav>
      <section class="bao-stage">
        <svg class="bao-hills" aria-hidden="true"><use href="#daily-summit" width="100%" height="100%"/></svg>
        <div class="bao-astral" aria-hidden="true">
          ${halo()}
          <canvas class="bao-sample" width="480" height="400"></canvas>
          <div class="bao-glow"></div>
          ${flight?'':'<img alt="" class="bao-sprite">'}
          <i></i><i></i><i></i><i></i>
        </div>
        <div class="bao-plinth" aria-hidden="true"></div>
        <div class="bao-caption"><h3></h3><div class="bao-level"></div><p></p>
          ${flight?'<div class="flight-looks" role="group" aria-label="Chọn ngoại hình theo tầng"></div>':''}
          <button type="button" class="bao-play">${flight?'Xem phi hành':'Xem chiêu'}</button>
        </div>
      </section>
      <div class="bao-switch" role="group" aria-label="Xem chi tiết ${noun}">
        <button type="button" data-bao-view="arts" aria-pressed="true">Kỹ năng &amp; nội tại</button>
        <button type="button" data-bao-view="stats" aria-pressed="false">Thuộc tính</button>
      </div>
      <section class="bao-arts" aria-label="Kỹ năng và nội tại"></section>
      <section class="bao-info" aria-label="Thuộc tính và luyện hóa">
        <div class="bao-values"></div>
        <div class="bao-cost"></div>
        <div class="bao-actions"></div>
      </section>
    </div>
    <p class="bao-notice" role="status"></p>`;
  const find=selector=>panel.querySelector(selector);
  if (flight) find('[data-bao-back]').hidden=true;
  const list=find('.bao-list'), notice=find('.bao-notice'), stage=find('.bao-stage');
  const canvas=find('.bao-sample'), play=find('.bao-play');
  let previewFrame, pendingPreview, movingUntil=0;
  function flightPreview(id,look) {
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const icons=buttons.map((button,i)=>{
      const key=catalog[i].id;
      return {canvas:button.querySelector('canvas'),key,
        tier:flightAppearance(player,key,player.equipment.flightGear.levels[key]||1)};
    });
    let last=-Infinity, lastIcon=-Infinity;
    function animate(now) {
      if (!stage.getClientRects().length) return;
      if (now-last>=50) {
        last=now;
        paintFlight(canvas,id,look,reduced?0:now/1000,now<movingUntil);
        if (now-lastIcon>=350) {
          for (const icon of icons) paintFlight(icon.canvas,icon.key,icon.tier,0);
          lastIcon=now;
        }
      }
      previewFrame=requestAnimationFrame(animate);
    }
    previewFrame=requestAnimationFrame(animate);
  }
  function stopPreview() {
    cancelAnimationFrame(previewFrame);
    pendingPreview=undefined;
    movingUntil=0;
    stage.classList.remove('is-previewing','is-ice-preview');
  }
  play.addEventListener('click',async ()=>{
    if (flight) { movingUntil=performance.now()+1800; return; }
    stopPreview();
    const id=selected, level=previewArtifact(player,id).level||1;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ctx=canvas.getContext('2d');
    let paintIce;
    if (id===iceId) {
      const pending=pendingPreview=prepareIcePreview(player,level);
      try { paintIce=await pending; }
      catch {
        if (pending===pendingPreview) notice.textContent='Không tải được hình ảnh Băng Tâm Kính. Hãy thử lại.';
        return;
      }
      if (pending!==pendingPreview || !stage.getClientRects().length) return;
      stage.classList.add('is-ice-preview');
    }
    const start=performance.now();
    stage.classList.add('is-previewing');
    playCombatCue('bao-'+id);
    loadArtifactArt(id);
    function animate(now) {
      const age=(now-start)/1000;
      if (age>=(paintIce ? icePreviewSeconds : 1.6) || !stage.getClientRects().length) return stopPreview();
      ctx.clearRect(0,0,canvas.width,canvas.height);
      if (paintIce) paintIce(ctx,age,reduced);
      else {
        ctx.setTransform(2,0,0,2,0,0);
        drawArtifactSkill(ctx,{id,level,x:id==='xich-ho-lo'?28:120,y:156,tx:120,ty:156,age,alone:true},reduced);
        ctx.resetTransform();
      }
      previewFrame=requestAnimationFrame(animate);
    }
    previewFrame=requestAnimationFrame(animate);
  });
  const views=panel.querySelectorAll('[data-bao-view]');
  for (const view of views) view.addEventListener('click',()=>{
    for (const button of views) button.setAttribute('aria-pressed',String(view===button));
  });

  function showArts(id,level,look) {
    const skill=id===mirrorId ? {
      name:'Ngự kính phi hành',description:lookName(id,look)+' · Đứng trên mặt kính. Thu kính khi thiền hoặc ra đòn.',
      passive:'Tinh quang',passiveDescription:'Tăng tốc độ bay thêm '+artifactStats(flightGear.find(item=>item.id===id),level).speed+'% tốc độ đi bộ.'
    } : id===lotusId ? {
      name:'Liên hoa phi hành',description:lookName(id,look)+' · Ngồi trên đài sen. Thu đài khi thiền hoặc ra đòn.',
      passive:'Liên bộ',passiveDescription:'Tăng tốc độ bay thêm '+artifactStats(flightGear.find(item=>item.id===id),level).speed+'% tốc độ đi bộ.'
    } : flight ? {
      name:'Ngự kiếm phi hành',description:'Kiếm khí '+lookName(id,look)+' · Tự bay theo hướng di chuyển. Thu kiếm khi thiền hoặc ra đòn.',
      passive:'Đạp phong',passiveDescription:'Tăng tốc độ bay thêm '+artifactStats(catalog[0],level).speed+'% tốc độ đi bộ.'
    } : artifactSkill(id,level);
    const arts=find('.bao-arts');
    arts.setAttribute('aria-label','Kỹ năng và nội tại tầng '+steps[level]);
    arts.innerHTML=[
      [id===lotusId?'thanh-lien':id,skill.name,flight?'Tự động':'Hồi '+number(skill.cooldown)+' giây',skill.description],
      ['passive',skill.passive,'Nội tại',skill.passiveDescription]
    ].map(([glyph,title,label,description])=>`
      <article>
        <svg viewBox="0 0 20 20" aria-hidden="true" fill="currentColor" fill-rule="evenodd"><path d="${sigils[glyph]}"/></svg>
        <div><h4>${title}<small>${label}</small></h4><p>${description}</p></div>
      </article>`).join('')+`<p class="bao-duel">${flight?'Có thể mang cùng Pháp Bảo':'Tự kích hoạt khi đánh trúng · Hiệu lực còn 50% trong PvP'}</p>`;
  }

  const buttons=catalog.map(item=>{
    const button=document.createElement('button');
    button.type='button';
    button.dataset.artifact=item.id;
    button.style.setProperty('--gem',item.color);
    button.innerHTML=`${flight?'<canvas width="144" height="104" aria-hidden="true"></canvas>':`<img alt="" src="${sprite(item.id)}">`}<span><b>${item.name}</b><small></small></span>`;
    button.addEventListener('click',()=>{
      selected=item.id;
      render();
    });
    list.append(button);
    return button;
  });

  function render(message='') {
    stopPreview();
    const {equipment}=player;
    const active=activeArtifact(equipment,slot);
    const {item,level,equipped,unlocked,maxed,stones,costs,chance,canImprove}=previewArtifact(player,selected);
    const look=flight ? flightAppearance(player,selected,level||1) : level;
    panel.style.setProperty('--gem',flight?lookColor(selected,look):item.color);
    panel.style.setProperty('--gleam',item.light);
    panel.setAttribute('aria-busy',String(busy));
    find('.bao-wallet span').textContent=number(getSpiritStones(player))+' Linh Thạch';
    find('.bao-current').textContent=active?'Đang mang · '+active.name+' '+steps[active.level]:'Chỉ có thể mang một '+noun;
    buttons.forEach((b,i)=>{
      const id=catalog[i].id, view=previewArtifact(player,id);
      b.setAttribute('aria-pressed',String(id===selected));
      b.classList.toggle('is-worn',view.equipped);
      b.classList.toggle('is-locked',!view.unlocked);
      b.disabled=busy;
      const mark=view.level?'Tầng '+steps[view.level]:!view.unlocked?'Chưa mở':view.canImprove?'Có thể luyện':'Chưa sở hữu';
      const iconLook=flight && view.level && flightAppearance(player,id,view.level);
      if (flight) b.style.setProperty('--gem',lookColor(id,iconLook||1));
      const label=mark+(iconLook && iconLook!==view.level?' · Ngoại hình '+steps[iconLook]:'');
      b.querySelector('small').textContent=label;
      b.setAttribute('aria-label',view.item.name+' · '+label+(view.equipped?' · Đang mang':''));
    });
    if (flight) {
      const choices=find('.flight-looks');
      choices.replaceChildren();
      if (level) {
        for (let n=1;n<=maxArtifactLevel;n++) {
          const option=document.createElement('button');
          option.type='button';
          option.textContent=steps[n];
          option.dataset.look=n;
          option.title='Ngoại hình '+steps[n]+' · '+lookName(selected,n)+(n>level?' (chưa mở)':'');
          option.setAttribute('aria-label',option.title);
          option.setAttribute('aria-pressed',String(n===look));
          option.disabled=busy || n>level;
          option.addEventListener('click',()=>{ if (n!==look) run('appearance',n); });
          choices.append(option);
        }
      }
      flightPreview(selected,look);
    } else find('.bao-sprite').src=sprite(selected);
    find('.bao-caption h3').textContent=item.name;
    find('.bao-level').innerHTML=Array.from({length:maxArtifactLevel},(_,i)=>`<i class="${i<level?'lit':''}"></i>`).join('');
    find('.bao-caption p').textContent=level?(equipped?'Đang mang':'Đã sở hữu')+' · Tầng '+steps[level]+' / V':item.minimumTier.label;
    if (flight && level) {
      find('.bao-caption p').textContent='Ngoại hình '+steps[look]+' · '+lookName(selected,look);
      find('.bao-level').textContent='Đột phá tầng '+steps[level]+' / V';
    }
    showArts(item.id,level||1,look);
    const current=artifactStats(item,level||1);
    const next=level&&!maxed ? artifactStats(item,level+1) : current;
    const delta=unlocked ? previewPower(player,slot,selected,level||1)-
      (flight && equipped ? previewPower(player,slot,selected,0) : calculateCombatPower(player.stats,player.spiritRoots)) : 0;
    const power=!unlocked?'Chưa mở':equipped&&!flight?'Đang mang':(delta>0?'+':'')+number(delta)+' chiến lực';
    const [key,value]=Object.entries(item.bonus)[0];
    find('.bao-values').innerHTML=`
      <h4>${level?'Thuộc tính':'Thuộc tính tầng I'}<span class="${delta<0?'short':''}">${power}</span></h4>
      ${Object.entries(next).map(([stat,n])=>`<div class="bao-stat"><span>${statName[stat]}</span><b>+${current[stat]??0}${unit(stat)}</b>${n!==(current[stat]??0)?`<em>→ +${n}${unit(stat)}</em>`:''}</div>`).join('')}
      <p class="bao-seal"><b>✧ ${item.seal}</b> · Tầng III và V mỗi tầng thêm ${value}${unit(key)} ${statName[key].toLowerCase()}.</p>`;
    const cost=find('.bao-cost');
    const entries=[['linh-thach',stones],...Object.entries(costs)];
    cost.innerHTML=maxed?'<h4>Viên mãn</h4><p>Đã mở trọn hai mốc linh ấn.</p>':
      `<h4>${level?'Đột phá tầng '+steps[level+1]:'Nguyên liệu luyện hóa'}${flight?'<span>Thành công '+chance+'%</span>':''}</h4>`+
      entries.map(([id,need])=>{
        const held=id==='linh-thach'?getSpiritStones(player):equipment.materials[id]??0;
        const {label,source}=materials.get(id);
        return `<div class="bao-ingredient" title="${source}"><img alt="" src="${materialIconUrl(id)}"><span>${label}<small>${source}</small></span><b class="${held<need?'short':''}">${number(held)}/${need}</b></div>`;
      }).join('');
    if(!maxed){
      cost.querySelectorAll('.bao-ingredient').forEach((node,i)=>inspect(node,entries[i][0]));
      pinButton(cost.querySelector('h4'),{page:slot,id:selected,name:item.name+' '+steps[level+1],costs:Object.fromEntries(entries)});
    }
    if (flight && !maxed) cost.insertAdjacentHTML('beforeend',
      '<p class="bao-risk">Thất bại mất Linh Thạch và nguyên liệu, giữ nguyên tầng.</p>');
    const actions=find('.bao-actions');
    actions.replaceChildren();
    function add(action,label,enabled,primary) {
      const button=document.createElement('button');
      button.type='button';
      button.textContent=label;
      button.dataset.baoAction=action;
      button.disabled=busy||!enabled;
      if (primary) button.className='bao-gold';
      button.addEventListener('click',()=>run(action));
      actions.append(button);
    }
    if (level) add(equipped?'unequip':'equip',equipped?'Tháo xuống':active?'Đổi '+noun:'Trang bị',equipped||unlocked,!equipped);
    if (!maxed) add(level?'upgrade':'craft',level?'Đột phá':'Luyện hóa',canImprove,!level||equipped);
    notice.textContent=message||(!unlocked?'Mở khi đạt '+item.minimumTier.label+'.':
      flight&&!maxed?(canImprove?'Thành công '+chance+'% · '+(level?'Đột phá để tăng thuộc tính.':'Luyện hóa rồi trang bị để phi hành.'):'Chưa đủ nguyên liệu hoặc Linh Thạch.'):
      !level&&!canImprove?'Thu thập đủ nguyên liệu để luyện hóa.':!level?'Luyện hóa thành công 100%. Trang bị sau khi luyện để kích hoạt.':
      !equipped?'Trang bị để kích hoạt thuộc tính. Đổi '+noun+' không mất tầng.':
      maxed?'Đã đạt tầng cao nhất.':'Đột phá thành công 100%. Chỉ số mới áp dụng ngay khi đang mang.');
  }

  async function run(action,look) {
    if (busy) return;
    const id=selected;
    busy=true;
    stage.classList.remove('is-awakened');
    render('Đang thực hiện…');
    let message;
    try {
      const result=await act({action,id,look});
      if (!result) message='Chưa thể thực hiện. Hãy kiểm tra nguyên liệu và thử lại.';
      else if (action==='appearance') message='Đã chọn '+lookName(id,look)+' · Thuộc tính giữ ở tầng '+steps[result.level]+'.';
      else if (result.status==='failure') {
        message=action==='craft'?'Luyện hóa thất bại. Đã tiêu hao nguyên liệu và Linh Thạch.':
          'Đột phá thất bại · Giữ nguyên tầng '+steps[result.level]+'. Đã tiêu hao nguyên liệu và Linh Thạch.';
      } else {
        message={equip:'Đã trang bị.',unequip:'Đã tháo '+noun+'.',craft:'Luyện hóa thành công! Chọn Trang bị để kích hoạt.',upgrade:'Đột phá thành công · Tầng '+steps[result.level]}[action];
        if (action!=='unequip') stage.classList.add('is-awakened');
      }
    } catch (error) { message=error.message; }
    finally {
      busy=false;
      render(message);
      if(!panel.hidden && panel.closest('dialog')?.open) find(action==='appearance'?'.flight-looks [aria-pressed=true]':'.bao-actions button:enabled')?.focus({preventScroll:true});
    }
  }

  return (hero,focus)=>{
    player=hero.player;
    if (!busy) selected=catalog.find(row=>row.id===focus)?.id??activeArtifact(player.equipment,slot)?.id??catalog[0].id;
    stage.classList.remove('is-awakened');
    render();
  };
}
