import test from 'node:test';
import assert from 'node:assert/strict';
import { areaVertices, inSkillArea, validGroundAim } from '../src/skills/ground-aim.js';
import { createSkillCasting } from '../src/skills/skill-casting.js';
import { createTalismanCombat, returnTalisman, talismanSkills } from '../src/skills/talisman.js';

const [pursuit, trap, formation, recall] = talismanSkills;
const world = {mapWidth:500, mapHeight:400, canWalk:() => true};
const makeHero = () => ({x:100, y:100, direction:1, player:{}, hp:30, qi:30});

test('Vòng tầm đặt kiểm tra tâm còn vùng trúng dùng đúng hình vẽ của chiêu', () => {
  const hero = makeHero();
  const center = {x:hero.x + formation.range, y:hero.y};
  assert.equal(validGroundAim(formation, hero, center, world), true);
  assert.equal(validGroundAim(formation, hero, {x:center.x + 1, y:center.y}, world), false);
  assert.equal(validGroundAim(formation, hero, {x:100, y:-1}, world), false);
  assert.equal(inSkillArea(center, trap.area, {x:center.x + trap.area.radius, y:center.y}), true);
  for (const vertex of areaVertices(center, formation.area)) assert.equal(inSkillArea(center, formation.area, vertex), true);
  assert.equal(inSkillArea(center, formation.area, {x:center.x + 30, y:center.y - 10}), false);
  assert.equal(inSkillArea(center, formation.area, {x:center.x + 20, y:center.y + 12}), true);
});

test('Truy Phù đánh dấu và Tam Tài chờ đủ nhịp rồi tiêu dấu một lần', () => {
  const hero = makeHero();
  const damage = [];
  const target = {key:'wolf', x:151, y:100, hit:amount => damage.push(amount)};
  const outside = {key:'post', x:180, y:85, hit:() => assert.fail('Điểm ngoài tam giác đã bị đánh')};
  const combat = createTalismanCombat(hero, world, () => [target, outside], () => target);
  assert.equal(combat.cast(pursuit), true);
  combat.update(.22, true);
  assert.deepEqual(damage, [.75]);
  assert.equal(combat.cast(formation, {x:151, y:100}), true);
  combat.update(.64, true);
  assert.deepEqual(damage, [.75]);
  combat.update(.02, true);
  assert.deepEqual(damage, [.75, 2.1]);
  combat.cast(formation, {x:151, y:100});
  combat.update(.66, true);
  assert.deepEqual(damage, [.75, 2.1, 1.4]);
});

test('Bẫy nhận đúng mục tiêu bước vào, chỉ giữ chân một lần', () => {
  const hero = makeHero();
  let bound = 0, damage = 0;
  const target = {key:'wolf', x:180, y:100, bind:() => bound++, hit:amount => damage += amount};
  const combat = createTalismanCombat(hero, world, () => [target], () => undefined);
  combat.cast(trap, {x:150, y:100});
  combat.update(1, true);
  assert.equal(bound, 0);
  target.x = 165;
  combat.update(.05, true);
  combat.update(.05, true);
  assert.equal(bound, 1);
  assert.equal(damage, .25);
});

test('Chỉ tính Chân khí và hồi chiêu sau khi đặt; Hoán Vị dùng lượt về miễn phí', () => {
  const hero = makeHero();
  const casting = createSkillCasting(() => 0);
  const combat = createTalismanCombat(hero, world, () => [], () => undefined);
  assert.equal(casting.castSkill(hero, trap, skill => combat.cast(skill, {x:300,y:100})), false);
  assert.equal(hero.qi, 30);
  assert.equal(casting.remaining(hero.player, trap.id), 0);
  assert.equal(casting.castSkill(hero, recall, skill => combat.cast(skill)), true);
  assert.equal(casting.remaining(hero.player, recall.id), recall.cooldown);
  hero.x = 132;
  assert.equal(casting.castSkill(hero, returnTalisman, skill => combat.cast(skill)), true);
  assert.equal(hero.x, 100);
  assert.equal(hero.qi, 25);
  assert.equal(combat.hasAnchor(), false);
  assert.equal(casting.castSkill(hero, returnTalisman, skill => combat.cast(skill)), false);
  combat.cast(recall);
  combat.update(6, true);
  assert.equal(combat.hasAnchor(), false);
});
