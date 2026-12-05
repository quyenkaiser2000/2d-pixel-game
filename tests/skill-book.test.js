import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cultivationTiers, foundationTier, perfectedTier } from '../src/characters/cultivation-tiers.js';
import { createSkillBook, skillSlotCount } from '../src/skills/skill-book.js';
import { getSkillCatalog } from '../src/skills/skill-catalog.js';

const swordCatalog = getSkillCatalog('kiem-tu');
const [basicSkill] = swordCatalog;
const passive = {id:'test-passive', kind:'passive', minTierId:'luyen-khi-3'};
const active = {
  id:'test-active', kind:'active', minTierId:perfectedTier.id, prerequisites:[passive.id]
};
const secondActive = {id:'test-second-active', kind:'active'};
const catalog = [...swordCatalog, passive, active, secondActive];

test('Kiếm tu học sẵn Kiếm Khí miễn phí ở ô 1 và còn bảy ô trống', () => {
  const book = createSkillBook(swordCatalog);
  assert.equal(skillSlotCount, 8);
  assert.equal(basicSkill.id, 'kiem-khi');
  assert.equal(basicSkill.action, 'basic-attack');
  assert.equal(basicSkill.qiCost, 0);
  assert.equal(basicSkill.cooldown, 0);
  const [basic, flyingSword, swordDomain, swordGuard, heavenBlade, moonSword, heavenSword, guardianSword, swordLunge, ...rootEntries] = book.entries(cultivationTiers[0]);
  assert.equal(moonSword.skill.id, 'luong-nghi-hoi-kiem');
  assert.equal(moonSword.canLearn, true);
  assert.equal(heavenSword.skill.id, 'thien-kiem-liet-dia');
  assert.equal(heavenSword.canLearn, true);
  assert.equal(guardianSword.skill.id, 'linh-kiem-ho-than');
  assert.equal(guardianSword.canLearn, true);
  assert.equal(swordLunge.skill.id, 'tang-phong-bo');
  assert.equal(swordLunge.skill.name, 'Phá Phong Kiếm');
  assert.deepEqual([swordLunge.learned, swordLunge.slot, swordLunge.canLearn], [false, null, true]);
  assert.deepEqual(basic, {skill:basicSkill, learned:true, slot:1, canLearn:false});
  // Ngự Kiếm Phi Hồng: kỹ năng kiếm tu, chưa học, học được ngay ở cảnh giới đầu.
  assert.equal(flyingSword.skill.id, 'ngu-kiem-phi-hong');
  assert.equal(flyingSword.skill.action, 'flying-sword');
  assert.deepEqual([flyingSword.learned, flyingSword.slot, flyingSword.canLearn], [false, null, true]);
  assert.equal(swordDomain.skill.id, 'kiem-vuc');
  assert.equal(swordDomain.skill.action, 'sword-domain');
  assert.deepEqual([swordDomain.learned, swordDomain.slot, swordDomain.canLearn], [false, null, true]);
  assert.equal(swordGuard.skill.id, 'kiem-khi-ho-the');
  assert.deepEqual([swordGuard.learned, swordGuard.canLearn], [false, true]);
  assert.equal(heavenBlade.skill.id, 'thien-kiem-tram');
  assert.equal(heavenBlade.skill.action, 'heaven-blade');
  assert.deepEqual([heavenBlade.skill.qiCost, heavenBlade.skill.cooldown, heavenBlade.canLearn], [25, 14, true]);
  assert.equal(rootEntries.length, 5);
  assert.deepEqual(rootEntries.map(({skill}) => skill.requiredSpiritRoot), ['kim', 'moc', 'thuy', 'hoa', 'tho']);
  for (const {skill, learned, slot, canLearn} of rootEntries) {
    assert.equal(skill.kind, 'active');
    assert.equal(skill.action, 'spirit-root');
    assert.equal(learned, false);
    assert.equal(slot, null);
    assert.equal(canLearn, false);
  }
  assert.equal(book.skillAt(1), basicSkill);
  assert.deepEqual(book.snapshot(), {
    learned:['kiem-khi'], slots:['kiem-khi', null, null, null, null, null, null, null]
  });
  assert.deepEqual(getSkillCatalog('future-class'), rootEntries.map(({skill}) => skill));
});

test('Thức tỉnh nhiều linh căn mở đúng kỹ năng và cho gán vào các ô linh hoạt', () => {
  let owned = [];
  const book = createSkillBook(swordCatalog, undefined, () => owned);
  const kim = 'kim-phong-tram';
  const tho = 'thach-giap-quyet';
  const thuy = 'han-thuy-an';
  const tier = cultivationTiers[0];
  assert.equal(book.learn(kim, foundationTier), false);
  assert.equal(book.assign(2, kim), false);

  owned = ['kim', 'tho'];
  assert.deepEqual(book.entries(tier).filter(({learned}) => learned).map(({skill}) => skill.id), ['kiem-khi', kim, tho]);
  assert.equal(book.learn(kim, foundationTier), false);
  assert.equal(book.assign(1, kim), false);
  assert.equal(book.assign(2, thuy), false);
  assert.equal(book.assign(2, kim), true);
  assert.equal(book.assign(3, tho), true);
  assert.equal(book.skillAt(2).id, kim);
  assert.equal(book.skillAt(3).id, tho);
});

test('Học kỹ năng kiểm tra cả mốc cảnh giới và kỹ năng tiên quyết', () => {
  const book = createSkillBook(catalog);
  const entry = (skill, tier) => book.entries(tier).find(row => row.skill === skill);
  assert.equal(book.learn(passive.id, cultivationTiers[1]), false);
  assert.equal(book.learn(active.id, foundationTier), false);
  assert.equal(book.learn(passive.id, {id:'unknown-tier'}), false);
  assert.equal(entry(passive, cultivationTiers[2]).canLearn, true);
  assert.equal(book.learn(passive.id, cultivationTiers[2]), true);
  assert.equal(book.learn(passive.id, cultivationTiers[2]), false);
  assert.equal(entry(active, cultivationTiers[9]).canLearn, false);
  assert.equal(book.learn(active.id, cultivationTiers[9]), false);
  assert.equal(entry(active, perfectedTier).canLearn, true);
  assert.equal(book.learn(active.id, foundationTier), true);
  assert.deepEqual(entry(active, foundationTier), {skill:active, learned:true, slot:null, canLearn:false});
  assert.equal(book.learn('unknown-skill', foundationTier), false);
});

test('Chỉ gán kỹ năng chủ động đã học vào ô trống hoặc đổi chỗ với kỹ năng đã gán', () => {
  const book = createSkillBook(catalog);
  assert.equal(book.assign(2, active.id), false);
  book.learn(passive.id, foundationTier);
  book.learn(active.id, foundationTier);
  book.learn(secondActive.id, foundationTier);

  assert.equal(book.assign(1, null), false);
  assert.equal(book.assign(1, active.id), false);
  assert.equal(book.assign(2, basicSkill.id), false);
  assert.equal(book.assign(2, passive.id), false);
  assert.equal(book.assign(9, active.id), false);
  assert.equal(book.assign(2.5, active.id), false);
  assert.equal(book.assign(2, active.id), true);
  assert.equal(book.assign(3, secondActive.id), true);
  assert.equal(book.assign(3, active.id), true);
  assert.equal(book.skillAt(2), secondActive);
  assert.equal(book.skillAt(3), active);

  assert.equal(book.assign(8, active.id), true);
  assert.equal(book.skillAt(3), null);
  assert.equal(book.skillAt(8), active);
  assert.equal(book.assign(8, active.id), false);
  assert.equal(book.assign(8, null), true);
  assert.equal(book.skillAt(8), null);
  assert.equal(book.skillAt(0), null);
});

test('Khôi phục hồ sơ lọc ô lỗi và giữ độc lập dữ liệu lưu với nhân vật', () => {
  const saved = {
    learned:[passive.id, 'unknown-skill', active.id, active.id],
    slots:[active.id, passive.id, active.id, active.id, secondActive.id, basicSkill.id, {}, 'unknown-skill', active.id]
  };
  const book = createSkillBook(catalog, saved);
  const expected = {
    learned:[basicSkill.id, passive.id, active.id],
    slots:[basicSkill.id, null, active.id, null, null, null, null, null]
  };
  assert.deepEqual(book.snapshot(), expected);
  const restored = createSkillBook(catalog, JSON.parse(JSON.stringify(expected)));
  assert.deepEqual(restored.snapshot(), expected);

  saved.learned.length = 0;
  saved.slots.fill(null);
  const snapshot = book.snapshot();
  snapshot.learned.length = 0;
  snapshot.slots.fill(null);
  assert.deepEqual(book.snapshot(), expected);
});
