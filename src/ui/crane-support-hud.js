import {craneSkills} from '../characters/crane.js';
import {groundBranches} from '../characters/mount-stable.js';
import {setText} from './hud.js';

const mountSkills=[...craneSkills,...groundBranches.flatMap(branch=>branch.skills)];
const seconds=new Intl.NumberFormat('vi-VN',{maximumFractionDigits:1});
const timeLabel=ms=>seconds.format(Math.ceil(ms/100)/10)+'s';

function bindEffect(panel) {
  const name=panel.querySelector('[data-crane-status-name]');
  const timer=panel.querySelector('[data-crane-status-time]');
  let last, since=0;
  return (snapshot,now)=>{
    const effect=snapshot?.effect;
    if (effect!==last) { last=effect; since=now; }
    const left=(effect?.remaining??0)-(now-since);
    const skill=left>0 && mountSkills.find(move=>move.id===effect.id);
    if (!skill) { if (!panel.hidden) panel.hidden=true; return; }
    if (panel.hidden) panel.hidden=false;
    if (panel.dataset.skill!==skill.id) {
      panel.dataset.skill=skill.id;
      panel.dataset.state=snapshot.returning?'returning':'active';
      setText(name,skill.name);
    }
    const sweep=Math.min(100,Math.ceil(left/effect.duration*100))+'%';
    if (panel.style.getPropertyValue('--crane-sweep')!==sweep) panel.style.setProperty('--crane-sweep',sweep);
    const label=snapshot.returning?'Về':effect.shield?'Khiên '+effect.shield:
      'Tốc độ +'+Math.round(((skill.boost??1.15)-1)*100)+'%';
    setText(timer,label+' · '+timeLabel(left));
  };
}

export function bindMountSupportStatus(panel) {
  const second=panel.cloneNode(true);
  second.removeAttribute('id');
  panel.after(second);
  const showFirst=bindEffect(panel),showSecond=bindEffect(second);
  return view=>{
    const now=performance.now();
    const effects=[view?.craneSupport,view?.deerSupport,view?.tigerSupport,view?.secondSupport].filter(move=>move?.effect);
    showFirst(effects[0],now);
    showSecond(effects[1],now);
  };
}
