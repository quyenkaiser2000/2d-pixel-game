import { clamp, ellipse, polygon, viewWidth, viewHeight } from '../engine/pixels.js';
import { createSwordsman } from '../characters/swordsman.js';
import { createSwordsmanRenderer } from '../characters/render-swordsman.js';
import { swordsmanScale } from '../characters/swordsman-poses.js';
import { createSnowAtlases } from '../characters/snow-atlases.js';
import { createSnowEffects } from '../effects/snow-effects.js';
import { createCombat } from '../skills/combat.js';
import { createSnowWolf } from '../npcs/snow-wolf.js';
import { createMap } from './snow-forest.js';
import { createSnowRenderer } from './render-snow-forest.js';

export {createMap};

export function createSession(ctx,atlases,input,hud,reducedEffects) {
  const width=viewWidth, height=viewHeight;
  const scale=ctx.canvas.width/width;
  const renderPixel=value=>Math.round(value*scale)/scale;
  const world=createMap(ctx,item=>effects.plantBend(item));
  const character=createSwordsman(world.spawn,world.canWalk,world.leavesFootprint,input,world.onIce);
  const {hero}=character;
  const effects=createSnowEffects(ctx,world,hero,reducedEffects,width,height);
  const sprites=createSnowAtlases(ctx,atlases);
  const combat=createCombat(character,world,input,effects,hud,{
    canAct:()=>enemy.encounter.hp>0,
    targetDirection:()=>enemy.targetDirection(),
    hitEnemy:(technique,axis)=>enemy.hitWolf(technique,axis),
    idleTitle:()=>world.snowLocation(hero.x,hero.y)
  });
  const {dash,fight}=combat;
  const enemy=createSnowWolf(world,hero,fight,combat,effects,hud,input,reducedEffects);
  const swordsman=createSwordsmanRenderer(ctx,atlases,hero,combat,effects,{
    project:(x,y)=>[renderPixel(x),renderPixel(y-world.surfaceHeightAt(x,y))],
    drawShadow:()=>{
      ctx.save();
      ctx.scale(swordsmanScale,swordsmanScale);
      polygon(ctx,'#405c813d',[[-7,1],[5,3],[18,-1],[29,-9],[24,-12],[13,-8],[6,-3]]);
      ellipse(ctx,'#45586a65',0,1,9,3);
      ctx.restore();
    },
    opacity:()=>{
      if (enemy.encounter.outcome==='lost') return .52;
      return enemy.encounter.hurt>.20 && !reducedEffects.matches ? .72 : 1;
    }
  });
  const renderer=createSnowRenderer(ctx,world,character,combat,effects,enemy,swordsman,sprites,reducedEffects,width,height,renderPixel);
  let last;

  function frame(now) {
    const dt=last===undefined?0:clamp((now-last)/1000,0,.05);
    last=now;
    const wasDashing=dash.active, previousX=hero.x, previousY=hero.y;
    combat.update(dt);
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

  return {start,frame,blur,attack:combat.attack,dash:combat.requestDash,
    target:enemy.toggleTarget,retry:enemy.retry};
}
