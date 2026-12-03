export function spiritAreaCenter(effect, hero, axis, lockedTarget) {
  if (lockedTarget && Math.hypot(lockedTarget.x - hero.x, lockedTarget.y - hero.y) <= effect.range) {
    return {x:lockedTarget.x, y:lockedTarget.y};
  }
  return {x:hero.x + axis.x * effect.offset, y:hero.y + axis.y * effect.offset};
}

export function spiritSkillHits(effect, hero, target, axis, center) {
  if (effect.type === 'area') return Math.hypot(target.x - center.x, target.y - center.y) <= effect.radius;
  const dx = target.x - hero.x;
  const dy = target.y - hero.y;
  const forward = dx * axis.x + dy * axis.y;
  if (effect.type === 'line') {
    const sideways = dx * axis.lx + dy * axis.ly;
    return forward >= 0 && forward <= effect.range && Math.abs(sideways) <= effect.lane;
  }
  const distance = Math.hypot(dx, dy);
  return effect.type === 'cone' && distance <= effect.range &&
    forward >= distance * Math.cos(effect.angle * Math.PI / 180);
}

// Returns true while there are more ticks to apply.
export function createSpiritPulse({ticks, interval}, applyTick) {
  let elapsed = 0, applied = 0;
  return dt => {
    elapsed += dt;
    while (applied < ticks && elapsed + 1e-9 >= (applied + 1) * interval) {
      applied++;
      applyTick();
    }
    return applied < ticks;
  };
}

export function createSpiritDefense(hero, emit) {
  let heal, shield;

  function endShield(broken) {
    shield = undefined;
    emit({phase:'shield-end', type:'shield', hero, x:hero.x, y:hero.y, broken});
  }

  function cast(effect) {
    const {maxHp} = hero.player.stats;
    if (effect.type === 'heal') {
      if (hero.hp >= maxHp) return false;
      const hpPerTick = maxHp * effect.fraction;
      heal = createSpiritPulse(effect, () => {
        const before = hero.hp;
        hero.hp = Math.min(hero.player.stats.maxHp, hero.hp + hpPerTick);
        if (hero.hp > before) emit({phase:'heal', type:'heal', hero, x:hero.x, y:hero.y});
      });
    } else {
      shield = {health:Math.ceil(maxHp * effect.fraction), remaining:effect.duration};
    }
    return true;
  }

  function update(dt) {
    if (hero.hp <= 0) { clear(); return; }
    if (heal && !heal(dt)) heal = undefined;
    if (shield) {
      shield.remaining -= dt;
      if (shield.remaining <= 0) endShield(false);
    }
  }

  function absorb(damage) {
    if (!shield) return damage;
    const blocked = Math.min(shield.health, damage);
    shield.health -= blocked;
    if (blocked > 0) emit({phase:'blocked', type:'shield', hero, x:hero.x, y:hero.y});
    if (!shield.health) endShield(true);
    return damage - blocked;
  }

  function clear() {
    heal = undefined;
    shield = undefined;
  }

  return {cast, update, absorb, clear};
}
