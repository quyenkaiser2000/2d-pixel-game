import {directions} from '../src/characters/directions.js';
import {spiritRootModifiers} from '../src/characters/spirit-root-passives.js';
import {bodySkills, createBodyCombat} from '../src/skills/body-combat.js';
import {createTalismanCombat, returnTalisman, talismanSkills} from '../src/skills/talisman.js';

const bodyById = new Map(bodySkills.map(skill=>[skill.id,skill]));
const talismanById = new Map([...talismanSkills,returnTalisman].map(skill=>[skill.id,skill]));

// Kỹ năng Thể Tu và Phù Tu đánh boss thế giới. Máy chủ chạy lại đúng bộ chiêu của máy khách;
// boss là mục tiêu miễn khống chế nên chỉ nhận sát thương (đẩy, choáng, chậm, hất tung bị bỏ qua).
export function createBossSkills(player, {world, pveTargets, strikeCast}) {
  const hero = {x:player.state.x, y:player.state.y, direction:player.state.d ?? 2, qi:player.stats.maxQi,
    hp:player.health.hp, player:{name:player.name, get stats() { return player.stats; }, get spiritRoots() { return player.spiritRoots; }}};
  const cooldowns = new Map();
  let qiDelay = 0, locked;

  function target(boss) {
    function strike(multiplier, _axis, _control, direct = false, opening = true) {
      if (!(multiplier > 0)) return;
      if (direct) boss.hitDirect(multiplier, opening);
      else boss.hitWolf(multiplier);
    }
    return {key:boss.key, x:boss.x, y:boss.y, radius:boss.radius, hit:strike,
      hitDirect:(multiplier, opening, axis, control) => strike(multiplier, axis, control, true, opening),
      hitBoss:boss.hitWolf, bind() {}};
  }
  const targets = () => Array.from(pveTargets(),target);
  const body = createBodyCombat(hero, world, targets, {strikeCast});
  const talisman = createTalismanCombat(hero, world, targets, () => locked && targets().find(found=>found.key===locked),
    {reducedEffects:{matches:true},strikeCast});

  function cast({skill:id, x, y, lock}, now) {
    const bodySkill = bodyById.get(id);
    const skill = bodySkill ?? talismanById.get(id);
    const state = player.state;
    if (!skill || !state || player.health.deadUntil || now - player.stateAt > 350 ||
        state.f || state.j || state.da || hero.qi < skill.qiCost || now < (cooldowns.get(id) ?? 0)) return false;
    const point = Number.isFinite(x) && Number.isFinite(y) ? {x,y} : undefined;
    if (skill.aim && skill.aim !== 'instant' && !point) return false;
    Object.assign(hero, {x:state.x, y:state.y, direction:state.d ?? 2});
    const available=[...pveTargets()];
    locked = lock===true ? available[0]?.key : available.find(found=>found.key===lock)?.key;
    if (!(bodySkill ? body.cast(skill, point) : talisman.cast(skill, point))) return false;
    hero.qi -= skill.qiCost;
    qiDelay = 3;
    cooldowns.set(id, now + skill.cooldown * 1000);
    return true;
  }

  function tick(dt) {
    const {state} = player;
    if (!state || player.health.deadUntil || !player.health.hp || !Number.isFinite(state.x) || !Number.isFinite(state.y)) return;
    Object.assign(hero, {x:state.x, y:state.y, hp:player.health.hp});
    const recoveryTime = Math.max(0, dt - qiDelay);
    qiDelay = Math.max(0, qiDelay - dt);
    const {maxQi} = player.stats;
    if (recoveryTime && hero.qi < maxQi) {
      const {qiRecoveryBonus} = spiritRootModifiers(player.spiritRoots);
      hero.qi = Math.min(maxQi, hero.qi + maxQi * .035 * (1 + qiRecoveryBonus) * recoveryTime);
    }
    body.update(dt, true);
    talisman.update(dt, true);
  }

  return {cast,tick,qi:()=>hero.qi,restoreQi:amount=>{hero.qi=Math.min(player.stats.maxQi,hero.qi+amount);}};
}
