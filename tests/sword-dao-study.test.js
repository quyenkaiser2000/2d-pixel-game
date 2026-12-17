import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createPlayer} from '../src/characters/player.js';
import {foundationTier, perfectedTier, qiRefiningTier} from '../src/characters/cultivation-tiers.js';
import {getSpiritStones, grantSpiritStones} from '../src/characters/currency.js';
import {daoBuilds} from '../src/skills/dao-builds.js';
import {daoSkills} from '../src/skills/dao-catalog.js';
import {canCastDao, daoAim} from '../src/skills/dao-combat.js';
import {daoLevel, daoSchools} from '../src/skills/sword-dao.js';
import {swordForms} from '../src/skills/sword-forms.js';
import {swordIntent} from '../src/skills/sword-intent.js';
import {recordSwordHit} from '../src/skills/sword-practice.js';
import {comprehendSwordSkill, swordPassives, swordStudy} from '../src/skills/sword-study.js';
import {visibleTreeNodes} from '../src/ui/skill-tree-panel.js';

const sure = {roll:() => 0};

for (const {id:dao, name, trialSkill} of daoSchools) {
  const skills = daoSkills.filter(item => item.dao === dao);
  test(name + ' mở từng bậc, không trừ linh thạch nếu thiếu thử luyện hoặc Trúc Cơ', () => {
    const player = createPlayer(qiRefiningTier(3), {savedSkills:{learned:[trialSkill]}});
    const {sword} = player.skillBook;
    const [first, second, final] = skills.map(skill => skill.id);
    grantSpiritStones(player, 500);
    sword.award('kiem-khi', 15);
    assert.equal(swordStudy(player, first).canComprehend, false);
    player.tier = qiRefiningTier(4);
    assert.ok(comprehendSwordSkill(player, first, sure).learned);
    if (dao !== 'cuong') sword.award(first, 15);
    assert.equal(swordStudy(player, second).canComprehend, false);
    player.tier = qiRefiningTier(7);
    assert.ok(comprehendSwordSkill(player, second, sure).learned);
    const stones = getSpiritStones(player);
    player.tier = foundationTier;
    sword.award(trialSkill, 59);
    const denied = comprehendSwordSkill(player, final, sure);
    assert.equal(denied.ok, false);
    assert.match(denied.reason, /59\/60/);
    player.tier = perfectedTier;
    sword.award(trialSkill, 1);
    assert.equal(comprehendSwordSkill(player, final, sure).ok, false);
    assert.equal(getSpiritStones(player), stones);
    player.tier = foundationTier;
    assert.ok(comprehendSwordSkill(player, final, sure).learned);
    assert.equal(canCastDao(final, {dao:null, level:daoLevel(player)}), false);
    sword.setDao(dao);
    assert.ok(canCastDao(final, {dao:sword.dao, level:daoLevel(player)}));
  });

  test(name + ' có ba võ kỹ thật và bộ gợi ý chỉ dùng chiêu, tâm pháp, biến thức có trong sổ', () => {
    const nodes = visibleTreeNodes('dao-' + dao);
    const build = daoBuilds[dao];
    assert.deepEqual(skills.map(s => s.daoLevel), [1,2,3]);
    for (const [index, skill] of skills.entries()) {
      assert.equal(skill.id, skill.action);
      assert.equal(skill.id, skill.icon);
      assert.ok(daoAim(skill.action));
      assert.equal(nodes.get(skill.id).status, 'live');
      assert.deepEqual(nodes.get(skill.id).requires, index ? [skills[index-1].id] : []);
    }
    for (const id of build.skills) assert.equal(nodes.get(id)?.status, 'live', id);
    for (const id of build.passives) assert.ok(swordPassives.some(passive => passive.id === id), id);
    for (const [id, choice] of Object.entries(build.forms)) {
      assert.ok(build.skills.includes(id));
      assert.ok(swordForms(id).some(form => form.id === choice), id);
    }
  });
}

test('Hai biến thức của mỗi chiêu Kiếm Đạo chỉ thưởng một lần cho cả chuỗi đòn', () => {
  for (const {id} of daoSkills) {
    for (const form of swordForms(id)) {
      const player = createPlayer(foundationTier, {savedSkills:{learned:[id], sword:{mastery:{[id]:60}}}});
      assert.ok(player.skillBook.sword.selectForm(id, form.id), id);
      const hero = {player, hp:100, qi:0, stamina:0};
      const cast = {};
      for (const targetKey of ['a','a','b','c']) recordSwordHit(hero, id, cast, {targetKey});
      assert.equal(player.skillBook.sword.xp(id), 63, id);
      assert.equal(swordIntent(player), 12 + 4 + (form.id === 'focus' ? form.reward : 0), id);
      assert.equal(hero.qi, form.id === 'flow' ? form.reward : 0, id);
    }
  }
});
