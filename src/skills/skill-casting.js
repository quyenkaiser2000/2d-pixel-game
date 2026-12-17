import {swordQiCost} from './sword-study.js';

export function createSkillCasting(clock = () => performance.now() / 1000) {
  const cooldowns = new WeakMap();

  function remaining(player, skillId) {
    const expires = cooldowns.get(player)?.get(skillId) ?? 0;
    return Math.max(0, expires - clock());
  }

  function readyCost(hero, skill) {
    if (!skill || !(hero.hp > 0) || remaining(hero.player, skill.id) !== 0) return null;
    const cost = swordQiCost(hero.player, skill);
    return hero.qi >= cost ? cost : null;
  }

  const canCast = (hero, skill) => readyCost(hero, skill) !== null;

  // Charge the pre-cast cost only when the combat session accepts the action.
  function castSkill(hero, skill, perform) {
    const cost = readyCost(hero, skill);
    if (cost === null || !perform(skill)) return false;
    const {player} = hero;

    hero.qi -= cost;
    if (skill.cooldown > 0) {
      let characterCooldowns = cooldowns.get(player);
      if (!characterCooldowns) {
        characterCooldowns = new Map();
        cooldowns.set(player, characterCooldowns);
      }
      characterCooldowns.set(skill.id, clock() + skill.cooldown);
    }
    return true;
  }

  function reduce(player,skillId,seconds) {
    const timers=cooldowns.get(player);
    if (timers?.has(skillId) && seconds>0) timers.set(skillId,timers.get(skillId)-seconds);
  }

  const cast = (hero, slot, perform) => castSkill(hero, hero.player.skillBook.skillAt(slot), perform);
  return {cast, castSkill, canCast, remaining, reduce, reset:player=>cooldowns.delete(player)};
}
