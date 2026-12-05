import { canCultivateTier } from '../quests/chapter-one.js';
import { practiceCultivation } from './intro-cultivation.js';

export function bindCultivationPractice(hero, hud, atSeat, meditationReady = () => true) {
  const canPractice = () => atSeat() && hero.hp > 0 && hero.meditating &&
    hero.player && canCultivateTier(hero.player) && (hud.canTrain?.() ?? true) && meditationReady();

  function update(dt) {
    if (!canPractice()) return;
    const {player} = hero;
    const {progress, initiation} = player.cultivation;
    const first = !initiation.practiced;
    if (!practiceCultivation(player, dt)) return;
    if (first) {
      hud.onFirstPractice?.();
      hud.onChapterProgress?.();
    }
    else if (progress < 1 && player.cultivation.progress === 1) hud.onCultivationReady?.();
  }

  return {canPractice, update};
}
