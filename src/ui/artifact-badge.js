import {keyBindings} from '../engine/key-bindings.js';
import {activeArtifact,canUseArtifact} from '../characters/artifact-catalog.js';
import {artifactSkill} from '../skills/artifact-combat.js';

// Slot 9 sits apart from the eight shared skill slots. It shows the worn
// treasure, its cooldown sweep, an armed glow and the remaining shield.
export function bindArtifactSlot(button) {
  const icon=button.querySelector('.hud-artifact-art');
  const clock=button.querySelector('.hud-artifact-timer');
  const shield=button.querySelector('.hud-artifact-ward');
  let key, skill, step, armed;
  return hero=>{
    const relic=activeArtifact(hero.player.equipment);
    const usable=relic && canUseArtifact(hero.player.tier,relic);
    const next=relic ? relic.id+':'+relic.level+':'+Boolean(usable) : '';
    if (key!==next) {
      key=next;
      skill=relic && artifactSkill(relic.id,relic.level);
      step=armed=undefined;
      button.toggleAttribute('data-empty',!skill);
      button.toggleAttribute('data-locked',Boolean(skill && !usable));
      icon.hidden=!skill;
      if (skill) {
        icon.src=new URL('../../assets/ui/artifacts/'+relic.id+'.png',import.meta.url).href;
        button.style.setProperty('--bao-color',relic.color);
        const how=skill.instant ? 'Bấm để thi triển ngay.' : 'Bấm để vận, đòn đánh trúng kế tiếp trong 5 giây sẽ phát động.';
        button.title='Phím '+keyBindings.label('artifact')+' · '+skill.name+' ('+relic.name+' tầng '+relic.level+') · '+skill.description+' '+how+
          ' Hồi '+skill.cooldown+' giây. Nội tại '+skill.passive+': '+skill.passiveDescription+
          (usable ? '' : ' Cần đạt '+relic.minimumTier.label+'.');
        button.setAttribute('aria-label','Pháp bảo, '+skill.name);
      } else {
        button.style.removeProperty('--bao-color');
        button.title='Phím '+keyBindings.label('artifact')+' · Chưa mang pháp bảo. Mở Pháp Bảo để luyện và mang.';
        button.setAttribute('aria-label','Pháp bảo, chưa mang pháp bảo');
      }
    }
    if (!skill) {
      if (clock.textContent) clock.textContent='';
      if (shield.textContent) shield.textContent='';
      return;
    }
    const [ms=0,ward=0,charged=0]=hero.artifactStatus??[];
    const progress=Math.max(0,100-Math.ceil(ms/(skill.cooldown*10)));
    if (step!==progress) {
      step=progress;
      button.style.setProperty('--bao-charge',progress+'%');
      button.classList.toggle('is-charging',ms>0);
    }
    const isArmed=charged>0;
    if (armed!==isArmed) {
      armed=isArmed;
      button.classList.toggle('is-armed',isArmed);
      button.setAttribute('aria-pressed',String(isArmed));
    }
    const left=ms>0 ? String(Math.ceil(ms/1000)) : '';
    if (clock.textContent!==left) clock.textContent=left;
    const amount=ward>0 ? String(Math.ceil(ward)) : '';
    if (shield.textContent!==amount) shield.textContent=amount;
  };
}
