import { clamp } from '../engine/pixels.js';
import { createSwordsman } from '../characters/swordsman.js';
import { createSnowAtlases } from '../characters/snow-atlases.js';
import { createSnowEffects } from '../effects/snow-effects.js';
import { createSnowCombat } from '../skills/snow-combat.js';
import { createSnowWolf } from '../npcs/snow-wolf.js';
import { createMap } from './snow-forest.js';
import { createSnowPractice } from './snow-practice.js';
import { createSnowRenderer } from './render-snow-forest.js';

export {createMap};

export function createSession(ctx,atlases,input,hud,reducedEffects) {
  const width=640, height=360;
  const scale=ctx.canvas.width/width;
  const renderPixel=value=>Math.round(value*scale)/scale;
  const world=createMap(ctx,item=>effects.plantBend(item));
  const character=createSwordsman(world.spawn,world.canWalk,world.leavesFootprint,input,world.onIce);
  const practice=createSnowPractice(world.objects);
  const {hero}=character;
  const {fight,fxRandom}=practice;
  const effects=createSnowEffects(ctx,world,hero,fight,fxRandom,reducedEffects,width,height);
  const sprites=createSnowAtlases(ctx,atlases);
  const combat=createSnowCombat(ctx,world,character,practice,effects,sprites,input,hud,reducedEffects,renderPixel,{
    canAct:()=>enemy.encounter.hp>0,
    targetDirection:()=>enemy.targetDirection(),
    hitWolf:(technique,axis)=>enemy.hitWolf(technique,axis)
  });
  const enemy=createSnowWolf(world,hero,fight,combat,effects,hud,input,reducedEffects);
  const renderer=createSnowRenderer(ctx,world,character,practice,combat,effects,enemy,sprites,reducedEffects,width,height,renderPixel);
  const {dash}=combat;
  let last;

  function frame(now) {
    const dt=last===undefined?0:clamp((now-last)/1000,0,.05);
    last=now;
    const wasDashing=dash.active, previousX=hero.x, previousY=hero.y;
    combat.updateCombat(dt);
    enemy.updateWolf(dt,wasDashing,previousX,previousY);
    enemy.updateEncounterHUD();
    if (!dash.active && fight.index<0) updateLocation();
    renderer.drawScene(dt,now/1000);
  }

  function updateLocation() {
    const location=world.snowLocation(hero.x,hero.y);
    if (hud.status.textContent!==location) hud.status.textContent=location;
  }

  function start() {
    updateLocation();
    hud.dashButton.style.setProperty('--charge','100%');
    hud.dashButton.classList.remove('cooldown');
    enemy.updateEncounterHUD();
    renderer.drawScene(0,0);
  }

  function blur() {
    dash.requested=0;
    dash.attacks.length=0;
    character.stopSliding();
  }

  return {start,frame,blur,attack:combat.attackInput,dash:combat.requestDash,
    target:enemy.toggleTarget,retry:enemy.retry};
}
