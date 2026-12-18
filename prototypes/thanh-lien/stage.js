import { loadAtlases } from '../../src/engine/assets.js';
import { loadGameFont } from '../../src/engine/game-font.js';
import { createSwordEffects } from '../../src/effects/sword-environment.js';
import { maps } from '../../src/maps/index.js';
import { createMap } from '../../src/maps/tong-mon/map.js';

// Flat paving between the two lotus ponds and the steps. This row is clear
// for lateral dashes in both directions, even with the lamp bases enabled.
export const spawn = Object.freeze({x:1700, y:1108});

export async function createStage(ctx, hero, actor) {
  // Skip the overview. It is only needed for the full game's minimap.
  const {sectOverview, ...assets} = maps.get('tong-mon').assets;
  const [atlases] = await Promise.all([loadAtlases(assets), loadGameFont()]);
  const world = createMap(ctx, atlases);
  const effects = createSwordEffects(ctx, world, hero, matchMedia('(prefers-reduced-motion: reduce)'));
  const render = world.createRenderer({hero, feet:[]}, actor, effects);
  return {
    impact:effects.impact,
    canWalk:world.canWalk,
    slideAlong:world.slideAlong,
    dispose:world.dispose,
    draw(dt, time) {
      effects.update(dt);
      render(dt, time);
    }
  };
}
