import {craneSkills} from '../characters/crane.js';
import {groundBranches} from '../characters/mount-stable.js';
import {setText} from './hud.js';

const mountSkills=[...craneSkills,...groundBranches.flatMap(branch=>branch.skills)];
const seconds=new Intl.NumberFormat('vi-VN',{maximumFractionDigits:1});
const timeLabel=ms=>seconds.format(Math.ceil(ms/100)/10)+'s';

export function bindMountSupportStatus(panel) {
  const name=panel.querySelector('[data-crane-status-name]');
  const timer=panel.querySelector('[data-crane-status-time]');
  const cooldown=panel.querySelector('[data-crane-status-cooldown]');
  let last, since=0;

  return function show(snapshot,touch) {
    const hidden=!snapshot;
    if (panel.hidden!==hidden) panel.hidden=hidden;
    if (hidden) { last=undefined; return; }

    const now=performance.now();
    if (snapshot!==last) { last=snapshot; since=now; }
    const elapsed=now-since;
    const effect=snapshot.effect;
    const effectLeft=Math.max(0,(effect?.remaining??0)-elapsed);
    const cooldownLeft=Math.max(0,snapshot.remaining-elapsed);
    const state=effectLeft>0 ? (effect.id==='dan-phong'?'returning':'active') : cooldownLeft>0?'cooldown':'ready';
    const skill=mountSkills.find(move=>move.id===(effectLeft>0?effect.id:snapshot.id));
    if (!skill) return;
    const full=cooldownLeft>0?snapshot.duration:effect?.duration;
    const left=cooldownLeft || effectLeft;
    const charge=full>0?Math.max(0,Math.min(100,Math.round(left/full*100))):0;
    const sweep=`${charge}%`;

    if (panel.dataset.skill!==skill.id) panel.dataset.skill=skill.id;
    if (panel.dataset.state!==state) panel.dataset.state=state;
    if (panel.style.getPropertyValue('--crane-sweep')!==sweep) panel.style.setProperty('--crane-sweep',sweep);
    setText(name,skill.name);
    if (state==='returning') setText(timer,(snapshot.blocked?'Choáng · ':'Về ngay · ')+timeLabel(effectLeft));
    else if (state==='active') {
      const label=effect.shield?'Khiên '+effect.shield:skill.boost?'Tốc độ +'+Math.round((skill.boost-1)*100)+'%':'Hiệu lực';
      setText(timer,label+' · '+timeLabel(effectLeft));
    }
    else if (state==='cooldown') setText(timer,'Hồi · '+timeLabel(cooldownLeft));
    else setText(timer,snapshot.blocked?'Đang choáng':touch?'Sẵn sàng':'Sẵn sàng · G');

    const showCooldown=effectLeft>0 && cooldownLeft>0;
    if (cooldown.hidden===showCooldown) cooldown.hidden=!showCooldown;
    if (showCooldown) setText(cooldown,'Hồi · '+timeLabel(cooldownLeft));
  };
}
