import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createSkillBook } from '../src/skills/skill-book.js';
import { createSkillCasting } from '../src/skills/skill-casting.js';

const skill = {id:'test-skill', kind:'active', startsLearned:true, qiCost:12, cooldown:6};

function readyHero() {
  const skillBook = createSkillBook([skill]);
  assert.equal(skillBook.assign(2, skill.id), true);
  return {player:{skillBook}, hp:100, qi:30};
}

test('Kỹ năng chỉ tiêu Chân khí và bắt đầu hồi chiêu khi phiên chiến đấu nhận lệnh', () => {
  const hero = readyHero();
  const {cast, remaining} = createSkillCasting(() => 1);
  const unexpected = () => assert.fail('Lệnh bị chặn trước khi ra chiêu');
  assert.equal(cast(hero, 3, unexpected), false);
  assert.equal(cast(hero, 2, selected => selected !== skill), false);
  assert.equal(hero.qi, 30);
  assert.equal(remaining(hero.player, skill.id), 0);

  hero.qi = 11;
  assert.equal(cast(hero, 2, unexpected), false);
  hero.qi = 30;
  assert.equal(cast(hero, 2, selected => selected === skill), true);
  assert.equal(hero.qi, 18);
  assert.equal(remaining(hero.player, skill.id), 6);
});

test('Đặt lại hồi chiêu chỉ tác động nhân vật chuyển cảnh và không hoàn lại Chân khí', () => {
  const hero = readyHero(), other = readyHero();
  const {cast, remaining, reset} = createSkillCasting(() => 1);
  for(const actor of [hero,other]) assert.equal(cast(actor,2,()=>true),true);
  reset(hero.player);
  assert.equal(remaining(hero.player,skill.id),0);
  assert.equal(remaining(other.player,skill.id),6);
  assert.equal(hero.qi,18);
  assert.equal(cast(hero,2,()=>true),true);
});

test('Hồi chiêu đi theo kỹ năng khi chuyển ô và được giữ riêng cho từng nhân vật', () => {
  let time = 3;
  const hero = readyHero();
  const another = readyHero();
  const {cast, remaining} = createSkillCasting(() => time);
  assert.equal(cast(hero, 2, () => true), true);
  assert.equal(hero.player.skillBook.assign(8, skill.id), true);
  assert.equal(cast(hero, 8, () => assert.fail('Đổi ô không xóa hồi chiêu')), false);
  assert.equal(remaining(another.player, skill.id), 0);

  time += 6;
  assert.equal(remaining(hero.player, skill.id), 0);
  assert.equal(cast(hero, 8, () => true), true);
  assert.equal(hero.qi, 6);
});
