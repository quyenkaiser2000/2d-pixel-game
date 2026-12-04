export function createSkillCasting(clock = () => performance.now() / 1000) {
  const cooldowns = new WeakMap();

  function remaining(player, skillId) {
    const expires = cooldowns.get(player)?.get(skillId) ?? 0;
    return Math.max(0, expires - clock());
  }

  // The action returns true when its effect is accepted by the combat session.
  function canCast(hero, skill) {
    return Boolean(skill && hero.hp > 0 && remaining(hero.player, skill.id) === 0 && hero.qi >= (skill.qiCost ?? 0));
  }

  function castSkill(hero, skill, perform) {
    if (!canCast(hero, skill) || !perform(skill)) return false;
    const {player} = hero;
    const cost = skill.qiCost ?? 0;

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

  const cast = (hero, slot, perform) => castSkill(hero, hero.player.skillBook.skillAt(slot), perform);
  return {cast, castSkill, canCast, remaining};
}
