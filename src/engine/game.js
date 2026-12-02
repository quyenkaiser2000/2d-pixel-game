import { clamp } from './pixels.js';
import { createSwordsman } from '../characters/swordsman.js';
import { createSwordsmanRenderer } from '../characters/render-swordsman.js';
import { createSwordEffects } from '../effects/sword-environment.js';
import { createCombat } from '../skills/combat.js';

export function createGame(ctx, world, atlases, input, hud, reducedEffects) {
  const character = createSwordsman(world.spawn, world.canWalk, world.leavesFootprint, input);
  const effects = createSwordEffects(ctx, world, character.hero, reducedEffects);
  const combat = createCombat(character, world, input, effects, hud);
  const renderer = createSwordsmanRenderer(ctx, atlases, character.hero, combat, effects);
  const draw = world.createRenderer(character, renderer, effects);
  const activities = world.createActivities?.(character, hud, combat);

  let last;
  function frame(now) {
    const dt = last === undefined ? 0 : clamp((now-last)/1000, 0, .05);
    last = now;
    combat.update(dt);
    activities?.update(dt);
    draw(dt, now / 1000);
  }

  function start() {
    hud.status.textContent = world.title;
    hud.dashButton.style.setProperty('--charge', '100%');
    hud.dashButton.classList.remove('cooldown');
    activities?.update(0);
    draw(0, 0);
  }

  function blur() {
    combat.dash.requested = 0;
    combat.dash.attacks.length = 0;
  }

  return {start,frame,attack:combat.attack,dash:combat.requestDash,blur,
    interact:activities?.interact,dispose:world.dispose};
}
