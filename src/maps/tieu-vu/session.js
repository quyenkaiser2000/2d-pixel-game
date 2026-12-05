import { setText } from '../../ui/hud.js';
import { retreatName } from '../cultivation-retreat.js';
import { center, pool, radiusAt, waterAt } from './layout.js';
import { createMap as createPool } from './map.js';

export function createMap(ctx, atlases) {
  const world = createPool(ctx, atlases);
  let hero, hud;

  const atWater = () => Boolean(hero && waterAt(hero.x, hero.y));
  function waterDestination(x, y) {
    // Follow the radius so the player steps over the closest section of the inner rim.
    const factor = .89 / Math.max(1, radiusAt(x, y, pool));
    return {x:center.x + (x - center.x) * factor, y:center.y + (y - center.y) * factor};
  }

  return Object.assign(world, {
    atCultivationSeat:atWater,
    waterDestination,
    isCultivating:() => atWater() && hud?.isCultivating(),
    createActivities(character, interfaceHud) {
      hud = interfaceHud;
      hero = character.hero;
      setText(hud.journeyZone, retreatName);
      hud.journeySpeech.hidden = true;
      return {
        update() {
          hud.interactButton.hidden = hero.hp <= 0;
          setText(hud.interactLabel, atWater() ? 'Mở Tu Vi' : 'Xuống Linh Trì');
        },
        interact:() => hud.openRetreatPractice()
      };
    }
  });
}
