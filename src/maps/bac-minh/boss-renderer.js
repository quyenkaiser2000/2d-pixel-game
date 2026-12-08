import {drawBossLockRing} from '../../net/boss-lock.js';
import {clamp,ellipse} from '../../engine/pixels.js';
import {presence} from '../../net/presence.js';
import {createKunSprite} from './boss-motion.js';
import {kunBoss} from './boss-rules.js';
import {createKunVfx} from './boss-vfx.js';

const progress=(age,duration)=>clamp(age/duration,0,1);

export function createKunBossRenderer(atlases,reducedEffects) {
  let state;
  const sprite=createKunSprite(atlases);
  const effect=createKunVfx(atlases);
  function update() { state=presence.worldBoss(); }

  function ageAt(time) {
    return state.phaseAgeMs+Math.max(0,time*1000-state.receivedAt);
  }

  function telegraph(g,time) {
    if (!state?.attack) return;
    const {attack,phase}=state;
    const age=ageAt(time);
    if (phase==='recovery') {
      const fade=1-progress(age,360);
      if (!fade || reducedEffects.matches) return;
      g.save();
      g.globalAlpha*=fade;
      effect(g,attack,'attack',1,time,false);
      g.restore();
      return;
    }
    const duration=phase==='windup'?attack.windupMs:kunBoss[attack.kind].duration;
    effect(g,attack,phase,progress(age,duration),time,reducedEffects.matches);
  }

  function draw(g,time) {
    if (!state) return;
    const age=ageAt(time), reduced=reducedEffects.matches;
    const {x,y,phase}=state;
    const sinking=phase==='defeated'?progress(age,1600):0;
    if (sinking>=1) return;
    g.save();
    g.globalAlpha=1-sinking;
    ellipse(g,'#061d3654',x-39,y+104,346,94);
    drawBossLockRing(g,kunBoss.focus.x,kunBoss.focus.y,kunBoss.hitRadius,kunBoss.hitRadius,time);
    g.translate(Math.round(x),Math.round(y+sinking*46));
    if (state.flash && !reduced) g.filter='brightness(1.10)';
    sprite(g,time,state,age,reduced);
    g.restore();
  }

  return {update,telegraph,draw,depth:()=>state?state.y:Infinity};
}
