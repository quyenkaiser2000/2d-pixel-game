import { bindCultivationPractice } from '../../characters/cultivation-practice.js';
import { setText } from '../../ui/hud.js';
import { retreatName } from '../cultivation-retreat.js';
import { center, pool, radiusAt, waterAt } from './layout.js';
import { createMap as createPool } from './map.js';

export function createMap(ctx, atlases) {
  const world = createPool(ctx, atlases);
  let hero, cultivation;

  const atWater = () => Boolean(hero && waterAt(hero.x, hero.y));
  function waterDestination(x, y) {
    // Follow the radius so the player steps over the closest section of the inner rim.
    const factor = .89 / Math.max(1, radiusAt(x, y, pool));
    return {x:center.x + (x - center.x) * factor, y:center.y + (y - center.y) * factor};
  }

  return Object.assign(world, {
    atCultivationSeat:atWater,
    waterDestination,
    isCultivating:() => cultivation?.canPractice(),
    createActivities(character, hud, combat) {
      hero = character.hero;
      cultivation = bindCultivationPractice(hero, hud, atWater, combat.meditationReady);
      setText(hud.journeyZone, retreatName);
      hud.journeySpeech.hidden = true;
      return {
        update(dt) {
          cultivation.update(dt);
          if (dt > 0 && cultivation.canPractice() && hero.player.cultivation.progress > 0) hud.onRetreatPractice?.();
          hud.interactButton.hidden = hero.hp <= 0;
          setText(hud.interactLabel, atWater() ? 'Tĩnh tu' : 'Xuống Linh Trì');
        },
        interact:() => hud.openRetreatPractice()
      };
    }
  });
}
