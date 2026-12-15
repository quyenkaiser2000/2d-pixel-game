import {getArtifact} from '../characters/artifact-catalog.js';
import {artifactSkill} from '../skills/artifact-combat.js';

export function bindArtifactBadge(panel) {
  const badge=document.createElement('div');
  badge.className='bao-badge';
  badge.hidden=true;
  badge.innerHTML='<img alt=""><b></b><small></small>';
  panel.querySelector('.hud-portrait').append(badge);
  const [icon,clock,shield]=badge.children;
  let selected, rank, skill, step;
  return hero=>{
    const state=hero.player.equipment?.artifacts;
    const id=state?.active;
    const level=state?.levels?.[id];
    if (selected!==id || rank!==level) {
      selected=id;
      rank=level;
      skill=artifactSkill(id,level);
      badge.hidden=!skill;
      if (!skill) return;
      icon.src=new URL('../../assets/ui/artifacts/'+id+'.png',import.meta.url).href;
      badge.style.setProperty('--bao-color',getArtifact(id).color);
      badge.title=skill.name+' · '+skill.description+' '+skill.passive+' · '+skill.passiveDescription;
      step=undefined;
    }
    if (!skill) return;
    const [ms,ward]=hero.artifactStatus??[0,0];
    const progress=Math.max(0,100-Math.ceil(ms/(skill.cooldown*10)));
    if (step!==progress) {
      step=progress;
      badge.style.setProperty('--bao-charge',progress+'%');
      badge.classList.toggle('is-charging',ms>0);
    }
    const left=ms>0 ? String(Math.ceil(ms/1000)) : '';
    if (clock.textContent!==left) clock.textContent=left;
    const amount=ward>0 ? String(Math.ceil(ward)) : '';
    if (shield.textContent!==amount) shield.textContent=amount;
  };
}
