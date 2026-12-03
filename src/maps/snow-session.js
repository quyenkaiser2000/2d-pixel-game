import { clamp, ellipse, polygon, renderScale } from '../engine/pixels.js';
import { createSwordsman } from '../characters/swordsman.js';
import { createSwordsmanRenderer } from '../characters/render-swordsman.js';
import { swordsmanScale } from '../characters/swordsman-poses.js';
import { createSnowAtlases } from '../characters/snow-atlases.js';
import { createSnowEffects } from '../effects/snow-effects.js';
import { createCombat } from '../skills/combat.js';
import { createSnowWolf } from '../npcs/snow-wolf.js';
import { createMap } from './snow-forest.js';
import { createSnowRenderer } from './render-snow-forest.js';
import { createAutoRun } from '../engine/walking-route.js';

export {createMap};

export function createSession(ctx,atlases,input,hud,reducedEffects,player) {
  const renderPixel=value=>Math.round(value*renderScale)/renderScale;
  const world=createMap(ctx,item=>effects.plantBend(item));
  const autoRun=createAutoRun(world);
  const character=createSwordsman(world.spawn,world.canWalk,world.leavesFootprint,input,world.onIce,player,
    world.movementSpeedAt,autoRun);
  const {hero}=character;
  const effects=createSnowEffects(ctx,world,hero,reducedEffects);
  const sprites=createSnowAtlases(ctx,atlases);
  const combat=createCombat(character,world,input,effects,hud,{
    canAct:()=>hero.hp>0,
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
  const renderer=createSnowRenderer(ctx,world,character,combat,effects,enemy,swordsman,sprites,reducedEffects,renderPixel);
  let last;

  function advance(dt) {
    const wasDashing=dash.active, previousX=hero.x, previousY=hero.y;
    combat.update(dt);
    enemy.updateWolf(dt,wasDashing,previousX,previousY);
    if(hero.hp<=0 && hero.destination) autoRun.cancel(hero);
  }

  function frame(now,resumed=false) {
    const dt=resumed || last===undefined?0:clamp((now-last)/1000,0,.05);
    last=now;
    advance(dt);
    enemy.updateEncounterHUD();
    combat.updateHUD();
    if (!dash.active && fight.index<0) updateLocation();
    renderer.drawScene(dt,now/1000);
  }

  function updateLocation() {
    hud.showStatus(world.snowLocation(hero.x,hero.y));
  }

  function start() {
    updateLocation();
    combat.updateHUD();
    enemy.updateEncounterHUD();
    renderer.drawScene(0,0);
  }

  function blur() {
    dash.requested=0;
    dash.attacks.length=0;
    character.stopSliding();
  }

  const cancelRun=()=>autoRun.cancel(hero);
  return {world,start,frame,advance,blur,cancelRun,dispose:cancelRun,goTo:(x,y)=>autoRun.goTo(hero,x,y),
    restorePosition(x,y){ if(x>=0 && y>=0 && x<world.mapWidth && y<world.mapHeight && world.canWalk(x,y)) Object.assign(hero,{x,y}); },
    attack(){ cancelRun(); combat.attack(); },
    dash(){ cancelRun(); combat.requestDash(); },
    target:enemy.toggleTarget,
    retry(){ cancelRun(); return enemy.retry(); }};
}
