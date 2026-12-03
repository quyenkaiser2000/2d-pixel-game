import { clamp } from './pixels.js';
import { createSwordsman } from '../characters/swordsman.js';
import { createSwordsmanRenderer } from '../characters/render-swordsman.js';
import { createSwordEffects } from '../effects/sword-environment.js';
import { createCombat } from '../skills/combat.js';
import { createAutoRun } from './walking-route.js';

export function createGame(ctx, world, atlases, input, hud, reducedEffects, player) {
  const autoRun=createAutoRun(world);
  const character = createSwordsman(world.spawn, world.canWalk, world.leavesFootprint, input,
    undefined, player, world.movementSpeedAt, autoRun, world.slideAlong);
  const {hero} = character;
  const idleTitle = () => world.zoneAt?.(hero.x, hero.y) ?? world.title;
  const effects = createSwordEffects(ctx, world, hero, reducedEffects);
  const combat = createCombat(character, world, input, effects, hud, {idleTitle});
  const renderer = createSwordsmanRenderer(ctx, atlases, hero, combat, effects);
  const draw = world.createRenderer(character, renderer, effects);
  const activities = world.createActivities?.(character, hud, combat);

  let last, displayedZone;
  function frame(now) {
    const dt = last === undefined ? 0 : clamp((now-last)/1000, 0, .05);
    last = now;
    combat.update(dt);
    activities?.update(dt);
    if (world.zoneAt && !combat.dash.active && combat.fight.index < 0) {
      const zone = idleTitle();
      if (zone !== displayedZone) {
        displayedZone = zone;
        hud.showStatus(zone);
      }
    }
    combat.updateHUD();
    draw(dt, now / 1000);
  }

  function start() {
    displayedZone = idleTitle();
    hud.showStatus(displayedZone);
    combat.updateHUD();
    activities?.update(0);
    draw(0, 0);
  }

  function blur() {
    combat.dash.requested = 0;
    combat.dash.attacks.length = 0;
  }

  const cancelRun=()=>autoRun.cancel(hero);
  return {world, start, frame, blur, cancelRun,
    goTo:(x,y)=>autoRun.goTo(hero,x,y),
    attack(){ cancelRun(); combat.attack(); },
    dash(){ cancelRun(); combat.requestDash(); },
    interact: activities?.interact,
    dispose(){ cancelRun(); world.dispose?.(); }};
}
