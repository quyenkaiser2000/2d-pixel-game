import {swordAimProfile} from '../skills/sword-aim.js';
import {groundPoint} from '../skills/ground-aim.js';
import {directions} from '../characters/directions.js';
import {setText} from './hud.js';

const holdMs=155, dragThreshold=7;

// Drag relative to the skill button on touchscreens. Cap travel at the
// screen edge so even a button near the bottom can aim down at full range.
function thumbVector(start,x,y) {
  const dx=x-start.x, dy=y-start.y;
  const length=Math.hypot(dx,dy);
  if (length<dragThreshold) return;
  const ux=dx/length, uy=dy/length;
  const edgeX=ux>0 ? innerWidth-start.x : start.x;
  const edgeY=uy>0 ? innerHeight-start.y : start.y;
  const travel=Math.max(16,Math.min(start.radius,edgeX/Math.abs(ux)-3,edgeY/Math.abs(uy)-3));
  const fraction=Math.min(1,length/travel);
  return {x:ux*fraction,y:uy*fraction};
}

// A pending press owns exactly one pointer or key. Movement and the other
// practice paths keep their original handlers. Only release can spend qi.
export function bindSwordAim({view,hint,canvasPixels,mousePixels,allowed,renderHotbar,cast,ready}) {
  const cancel=document.querySelector('#sword-aim-cancel');
  const stick=document.querySelector('#sword-aim-stick');
  const instruction=hint.querySelector('.sword-aim-instruction');
  let press;

  function clear() {
    if (!press) return false;
    const old=press;
    press=undefined;
    clearTimeout(old.timer);
    if (old.button?.hasPointerCapture(old.pointerId)) old.button.releasePointerCapture(old.pointerId);
    if (old.visible) {
      old.session.setSkillAim();
      hint.hidden=cancel.hidden=stick.hidden=true;
      delete hint.dataset.sword;
      delete cancel.dataset.hover;
      view.removeAttribute('data-aiming');
      renderHotbar();
    }
    return true;
  }

  function current() {
    if (!press) return false;
    if (allowed(press)) return true;
    clear();
    return false;
  }

  function worldPoint(pixels) {
    const {session}=press;
    const map=pixels && session.pointAt(pixels.x,pixels.y);
    return map && groundPoint(session.world,map);
  }

  function point() {
    const {hero,profile,thumb,button,pixels}=press;
    if (thumb) {
      // Round-off at the outer edge must not make a valid point flicker red.
      const extent=profile.range-.01;
      return {x:hero.x+thumb.x*extent,y:hero.y+thumb.y*extent};
    }
    return worldPoint(button ? pixels : mousePixels());
  }

  function preview() {
    if (!press || press.canceling) return;
    const {hero,profile,session,skill}=press;
    const facing=directions[hero.direction] ?? directions[2];
    const center=point() ?? {x:hero.x+facing.x*profile.range*.58,y:hero.y+facing.y*profile.range*.58};
    return {sword:session.previewSwordAim(skill.action,center)};
  }

  function show() {
    if (!current() || press.visible) return;
    press.visible=true;
    const {skill,profile,session,placing,touch}=press;
    const pick=profile.kind==='target' ? 'Chọn mục tiêu' : 'Chọn điểm';
    press.help=placing ? pick+' · Bấm lại để hủy'
      : touch ? 'Kéo để ngắm · Thả để tung chiêu' : 'Thả để tung chiêu · Esc để hủy';
    setText(hint.querySelector('strong'),skill.name);
    setText(instruction,press.help);
    hint.dataset.sword=profile.kind;
    hint.hidden=cancel.hidden=false;
    if (touch && !placing) {
      stick.hidden=false;
      const shell=view.parentElement.getBoundingClientRect();
      const {start}=press;
      stick.style.left=(start.x-shell.left)*100/shell.width+'%';
      stick.style.top=(start.y-shell.top)*100/shell.height+'%';
      stick.style.width=start.radius*2*view.parentElement.clientWidth/shell.width+'px';
      stick.style.setProperty('--aim-x','0%');
      stick.style.setProperty('--aim-y','0%');
    }
    view.setAttribute('data-aiming','');
    session.setSkillAim(preview);
    renderHotbar();
  }

  function waitForPoint(state) {
    if (!ready(state)) return;
    press={...state,placing:true,visible:false,button:undefined,code:undefined,pointerId:undefined};
    show();
  }

  function tap(state) {
    if (state.profile.kind==='direction') return cast(state);
    const aim=state.session.quickSwordAim(state.skill.action);
    if (aim?.valid) cast(state,aim);
    else waitForPoint(state);
  }

  function start(state,event,button) {
    const profile=swordAimProfile(state.skill.action);
    const repeat=press?.placing && press.skill===state.skill;
    clear();
    if (!profile) return false;
    if (repeat || !allowed(state)) return true;
    const next={...state,profile};
    if (!event) {
      tap(next); // Accessible keyboard activation of a focused HUD button.
      return true;
    }
    press=next;
    if (button) {
      next.button=button;
      next.pointerId=event.pointerId;
      next.touch=event.pointerType==='touch';
      next.start={x:event.clientX,y:event.clientY,radius:Math.min(74,Math.max(48,button.getBoundingClientRect().width*1.5))};
      button.setPointerCapture(event.pointerId);
    } else next.code=event.code;
    next.timer=setTimeout(show,holdMs);
    return true;
  }

  function move(event) {
    if (!press?.button || event.pointerId!==press.pointerId || !current()) return;
    const {start,touch}=press;
    const {clientX:x,clientY:y}=event;
    if (!press.visible && Math.hypot(x-start.x,y-start.y)<dragThreshold) return;
    show();
    const box=cancel.getBoundingClientRect();
    press.canceling=x>=box.left && x<=box.right && y>=box.top && y<=box.bottom;
    cancel.toggleAttribute('data-hover',press.canceling);
    setText(instruction,press.canceling ? 'Thả để hủy' : press.help);
    if (touch) {
      press.thumb=thumbVector(start,x,y);
      stick.style.setProperty('--aim-x',(press.thumb?.x ?? 0)*50+'%');
      stick.style.setProperty('--aim-y',(press.thumb?.y ?? 0)*50+'%');
    } else press.pixels=canvasPixels(event);
  }

  function release() {
    if (!current()) return;
    const state=press;
    const center=state.visible && !state.canceling && point();
    clear();
    if (state.canceling) return;
    if (!state.visible) return tap(state);
    if (!center) {
      if (state.touch && state.profile.kind!=='direction') waitForPoint(state);
      return;
    }
    const aim=state.session.previewSwordAim(state.skill.action,center);
    if (aim?.valid) cast(state,aim);
  }

  function place(center) {
    if (!current() || !press.placing || !center) return;
    const state=press;
    const aim=state.session.previewSwordAim(state.skill.action,center);
    clear();
    if (aim?.valid) cast(state,aim);
  }

  window.addEventListener('pointermove',move);
  window.addEventListener('pointerup',event=>{
    if (!press?.button || event.pointerId!==press.pointerId) return;
    move(event);
    release();
  });
  for (const type of ['pointercancel','lostpointercapture']) {
    window.addEventListener(type,event=>{
      if (press?.button && event.pointerId===press.pointerId) clear();
    });
  }
  window.addEventListener('keyup',event=>{
    if (press?.code===event.code) release();
  });
  cancel.addEventListener('click',()=>{ clear(); cancel.blur(); });
  return {start,clear,place,current,get skill(){return press?.visible ? press.skill : undefined;}};
}
