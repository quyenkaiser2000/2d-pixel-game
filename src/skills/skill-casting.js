export function createSkillCasting(clock = () => performance.now() / 1000) {
  const cooldowns = new WeakMap();

  function remaining(player, skillId) {
    const expires = cooldowns.get(player)?.get(skillId) ?? 0;
    return Math.max(0, expires - clock());
  }

  // The action returns true when its effect is accepted by the combat session.
  function cast(hero, slot, perform) {
    const {player} = hero;
    const skill = player.skillBook.skillAt(slot);
    if (!skill || hero.hp <= 0 || remaining(player, skill.id) > 0) return false;
    const cost = skill.qiCost ?? 0;
    if (hero.qi < cost || !perform(skill)) return false;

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

  return {cast, remaining};
}
