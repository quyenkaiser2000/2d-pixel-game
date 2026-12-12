import {countdownText} from './skill-hotbar.js';
import {setText} from './hud.js';
import {craneSkills} from '../characters/crane.js';
import {groundBranches} from '../characters/mount-stable.js';

const mountSkills=[...craneSkills,...groundBranches.flatMap(branch=>branch.skills)];

function bindEffect(panel) {
  const timer=panel.querySelector('.hud-skill-timer');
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
      panel.setAttribute('aria-label',skill.name);
    }
    setText(timer,countdownText(left));
    const sweep=Math.min(100,Math.ceil(left/effect.duration*100))+'%';
    if (panel.style.getPropertyValue('--crane-sweep')!==sweep) panel.style.setProperty('--crane-sweep',sweep);
  };
}

export function bindMountSupportStatus(panel) {
  const second=panel.cloneNode(true);
  second.removeAttribute('id');
  panel.after(second);
  const showFirst=bindEffect(panel),showSecond=bindEffect(second);
  return view=>{
    const now=performance.now();
    const effects=[view?.craneSupport,view?.deerSupport,view?.tigerSupport,view?.kunSupport,view?.secondSupport].filter(move=>move?.effect);
    showFirst(effects[0],now);
    showSecond(effects[1],now);
  };
}
