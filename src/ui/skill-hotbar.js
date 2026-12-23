import { bindMeter, setText } from './hud.js';
import {keyBindings} from '../engine/key-bindings.js';
import {swordIntent, swordIntentMax} from '../skills/sword-intent.js';
import {swordUltimate} from '../skills/sword-forms.js';
import {swordAimProfile} from '../skills/sword-aim.js';
import {swordQiCost} from '../skills/sword-study.js';
import {convergence,fiveElements,hasAwakenedConvergence} from '../skills/five-elements.js';

const seconds=new Intl.NumberFormat('vi-VN',{maximumFractionDigits:1});
export const countdownText=ms=>`${seconds.format(Math.ceil(ms/100)/10)}s`;

function createSkillButton(slot, skill) {
  const button = document.createElement('button');
  const art = document.createElement('span');
  const timer = document.createElement('small');
  const key = document.createElement('kbd');
  button.type = 'button';
  button.className = 'hud-skill';
  button.dataset.castSlot = String(slot);
  button.setAttribute('aria-keyshortcuts', keyBindings.slotLabel(slot));
  button.setAttribute('aria-label', `Ô ${slot}, ${skill.name}`);
  art.className = 'hud-skill-art';
  art.dataset.skillIcon = skill.icon ?? '';
  art.setAttribute('aria-hidden', 'true');
  timer.className = 'hud-skill-timer';
  timer.setAttribute('aria-hidden', 'true');
  timer.hidden = true;
  key.dataset.keyFor = `slot${slot}`;
  key.textContent = keyBindings.slotLabel(slot);
  key.setAttribute('aria-hidden', 'true');
  button.append(art, timer, key);
  return {button, timer};
}

export function bindSwordIntent(panel, bar) {
  const row = panel.querySelector('.hud-intent');
  const meter = bindMeter(row.querySelector('#sword-intent'), row.querySelector('#sword-intent-value'));
  return (hero, visible) => {
    if (row.hidden === visible) row.hidden = !visible;
    const amount = visible ? swordIntent(hero.player) : 0;
    const ready = amount === swordIntentMax;
    row.toggleAttribute('data-ready', ready);
    bar.toggleAttribute('data-sword-ready', ready);
    if (visible) meter(amount, swordIntentMax);
  };
}

export function bindSkillHotbar(bar, remaining, primaryButton) {
  const slots = Array.from(bar.querySelectorAll('[data-hotbar-slot]'), cell => ({
    cell, slot:Number(cell.dataset.hotbarSlot), emptyKey:cell.querySelector(':scope > kbd'),
    comboButton:cell.querySelector('#strike'), skill:null, controls:null
  }));
  const dash=bar.ownerDocument.getElementById('dash');
  const jump=bar.ownerDocument.getElementById('jump');
  const primaryArt = primaryButton.querySelector('.hud-skill-art');
  const primaryLabel = primaryButton.querySelector('.hud-action-label');
  const primaryControls = {button:primaryButton, timer:primaryButton.querySelector('.hud-skill-timer')};

  return function showSkillHotbar(hero, book = hero.player.skillBook, {returnSkill, aimedSkill, powered = [], seals = 0, queued, defense} = {}) {
    dash?.toggleAttribute('data-queued',queued==='dash');
    jump?.toggleAttribute('data-queued',queued==='jump');
    const {player} = hero;
    const ready = bar.hasAttribute('data-sword-ready');
    for (const binding of slots) {
      const {cell, slot, emptyKey, comboButton} = binding;
      const skill = book.skillAt(slot);
      const isPrimary = slot === 1;
      if (comboButton) comboButton.toggleAttribute('data-queued',queued==='basic-attack');
      if (binding.skill !== skill) {
        binding.skill = skill;
        binding.controls = skill && skill.action !== 'basic-attack' ? createSkillButton(slot, skill) : null;
        const button = binding.controls?.button ?? comboButton ?? emptyKey;
        cell.replaceChildren(button);
        if (skill) cell.removeAttribute('aria-label');
        else cell.setAttribute('aria-label', `Ô ${slot} trống`);
        if (isPrimary) {
          const label = skill?.action === 'basic-attack' ? 'Chém' : 'Ô 1';
          primaryButton.hidden = !skill;
          primaryButton.setAttribute('aria-label', skill ? `${label} · ${skill.name}` : label);
          primaryArt.dataset.skillIcon = skill?.icon ?? '';
          setText(primaryLabel, label);
        }
      }
      if (!binding.controls && !(isPrimary && skill)) continue;

      const time = remaining(player, skill.id);
      const releasing = defense==='ban-thach-kiem-the' && skill.id===defense;
      const cooling = time > 0 && skill !== returnSkill && !releasing;
      const cost = swordQiCost(player, skill);
      const lowQi = !releasing && skill !== returnSkill && hero.qi < cost;
      const lowSeals = seals < (skill.minimumSeals ?? 0);
      const unavailable = String(cooling || lowQi || lowSeals);
      const empowered = ready && Boolean(swordUltimate(skill.id));
      const hint = skill === returnSkill ? 'Về điểm đặt phù'
        : releasing ? `${skill.name} · Bấm lại để thu thế`
        : lowSeals ? `${skill.name} · Cần ${skill.minimumSeals} Long Ấn`
        : lowQi ? `${skill.name} · Cần ${cost} Chân khí`
        : skill.action==='rift-slash' ? `${skill.name} · Giữ phím ${keyBindings.slotLabel(slot)} để tụ lực, kéo chọn hướng rồi thả để lướt`
        : swordAimProfile(skill.action) ? `${skill.name} · Giữ phím ${keyBindings.slotLabel(slot)} hoặc kéo để ngắm` : skill.name;
      const title = empowered ? `${hint} · Tự tay tung tuyệt kỹ tiêu ${swordIntentMax} Kiếm Ý. Auto giữ lại Kiếm Ý.` : hint;
      const controls = isPrimary ? [primaryControls, binding.controls] : [binding.controls];
      for (const control of controls) {
        if (!control) continue;
        const {button, timer} = control;
        button.toggleAttribute('data-queued',Boolean(queued && queued===skill.action));
        button.toggleAttribute('data-skill-aiming', skill === aimedSkill);
        button.toggleAttribute('data-skill-return', skill === returnSkill || releasing);
        button.toggleAttribute('data-skill-powered', powered.includes(skill));
        button.toggleAttribute('data-sword-empowered', empowered);
        timer.hidden = !cooling;
        if (cooling) setText(timer, countdownText(time*1000));
        if (button.getAttribute('aria-disabled') !== unavailable) button.setAttribute('aria-disabled', unavailable);
        if (button.title !== title) button.title = title;
      }
    }
  };
}

const convergenceIcons={
  moc:'thanh-moc-hoi-nguyen',hoa:'liet-hoa-chuong',tho:'thach-giap-quyet',
  kim:'kim-phong-tram',thuy:'han-thuy-an'
};

export function bindHotbarPassives(list) {
  const skills=[{id:'quy-nguyen',name:'Ngũ Hành Quy Nguyên',color:'#ffe3a2',
    effect:`${convergence.damage*100}% Công kích · Hồi ${convergence.cooldownMs/1000} giây`,
    icon:new URL('../../assets/effects/ngu-hanh/ngu-hanh-icon.webp',import.meta.url)},...fiveElements.map(element=>({
      ...element,icon:new URL(`../../assets/ui/skills/${convergenceIcons[element.id]}.webp`,import.meta.url)
    }))];
  const controls=skills.map(({id,name,color,effect,icon})=>{
    const item=document.createElement('li');
    const art=document.createElement('span');
    const timer=document.createElement('small');
    const label=`${name} · ${effect}`;
    item.dataset.convergencePassive=id;
    item.style.setProperty('--element',color);
    item.setAttribute('aria-label',label);
    item.title=label;
    art.className='hud-convergence-art';
    art.style.backgroundImage=`url("${icon.href}")`;
    art.setAttribute('aria-hidden','true');
    timer.className='hud-skill-timer';
    timer.hidden=true;
    timer.setAttribute('aria-hidden','true');
    item.append(art,timer);
    return {item,timer,label};
  });
  // Icon Quy Nguyên đếm số hành đã tích, đủ năm thì nổ.
  const [{item:total,label:totalLabel}]=controls;
  const counter=document.createElement('b');
  counter.className='hud-convergence-count';
  counter.hidden=true;
  counter.setAttribute('aria-hidden','true');
  total.append(counter);
  let counted=0;
  list.replaceChildren(...controls.map(({item})=>item));

  return hero=>{
    const visible=hasAwakenedConvergence(hero.player.spiritRoots);
    if (list.hidden===visible) list.hidden=!visible;
    if (!visible) return;
    const now=performance.now();
    const cooldown=(hero.ngCooldownUntil??0)-now;
    const count=cooldown>0?0:Math.min(hero.ngCount??0,fiveElements.length);
    if (count!==counted) {
      counter.hidden=!count;
      setText(counter,String(count));
      total.dataset.count=count;
      total.setAttribute('aria-label',count?`${totalLabel} · Đã tích ${count}/${fiveElements.length}`:totalLabel);
      if (count>counted) counter.animate?.([{transform:'scale(1.7)'},{transform:'none'}],{duration:220,easing:'ease-out'});
      counted=count;
    }
    for (const [index,{item,timer}] of controls.entries()) {
      const active=index>0?(hero.ngEffectUntil?.[index-1]??0)-now:0;
      const time=active>0?active:cooldown;
      const state=active>0?'active':cooldown>0?'cooldown':
        index===0 || index-1===(hero.ngCount??0)?'ready':'waiting';
      if (item.dataset.state!==state) item.dataset.state=state;
      if (timer.hidden===(time>0)) timer.hidden=!(time>0);
      if (time>0) setText(timer,countdownText(time));
    }
  };
}
