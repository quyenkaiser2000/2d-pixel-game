import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createSkillBook} from '../src/skills/skill-book.js';
import {createSkillCasting} from '../src/skills/skill-casting.js';
import {getSkillCatalog} from '../src/skills/skill-catalog.js';
import {dailyTrainingLimit, trainingDay} from '../src/skills/sword-archive.js';
import {swordPassives} from '../src/skills/sword-study.js';

const catalog = getSkillCatalog('kiem-tu');
const basic = 'kiem-khi', lunge = 'tang-phong-bo', heaven = 'thien-kiem-liet-dia';
const [first, second, third] = swordPassives.map(skill => skill.id);
const beforeMidnight = Date.parse('2026-12-13T16:59:59Z');

test('Bản lưu cũ không cần dữ liệu Kiếm Phổ và vẫn giữ nguyên thanh kỹ năng', () => {
  const saved = {learned:[basic, lunge], slots:[basic, null, lunge, null, null, null, null, null]};
  const book = createSkillBook(catalog, saved);
  assert.equal(book.sword.snapshot(), undefined);
  assert.equal(book.sword.xp(lunge), 0);
  assert.equal(book.sword.preset, 0);
  assert.equal(book.hasLearned(lunge), true);
  assert.equal(book.hasLearned(heaven), false);
  assert.deepEqual(book.snapshot(), saved);
  const other = createSkillBook([], {...saved, sword:{learned:[first], preset:1}});
  assert.equal(other.sword.learnPassive(first), false);
  assert.equal(other.sword.switchPreset(1), false);
  assert.deepEqual(other.snapshot(), {learned:[], slots:Array(8).fill(null)});
});

test('Ba ô bị động chỉ nhận công pháp đã học, đổi chỗ và tháo ra độc lập với chiêu chủ động', () => {
  const book = createSkillBook(catalog);
  const {sword} = book;
  assert.equal(sword.learnPassive(basic), false);
  assert.equal(sword.learnPassive('unknown'), false);
  assert.equal(sword.assignPassive(1, first), false);
  assert.equal(sword.learnPassive(first), true);
  assert.equal(sword.learnPassive(first), false);
  assert.equal(sword.hasLearned(first), true);
  assert.equal(sword.equipped(first), false);
  assert.equal(sword.equipped(null), false);
  assert.equal(book.assign(2, first), false);
  for (const slot of [0, 1.5, 4, '2']) {
    assert.equal(sword.assignPassive(slot, first), false);
    assert.equal(sword.passiveAt(slot), null);
  }
  assert.equal(sword.learnPassive(second), true);
  assert.equal(sword.assignPassive(1, first), true);
  assert.equal(sword.assignPassive(1, first), false);
  assert.equal(sword.assignPassive(3, second), true);
  assert.equal(sword.assignPassive(3, first), true);
  assert.deepEqual(sword.snapshot().passives, [second, null, first]);
  assert.equal(sword.equipped(first), true);
  assert.equal(sword.assignPassive(3, null), true);
  assert.equal(sword.equipped(first), false);
  assert.equal(sword.hasLearned(first), true);
  assert.equal(book.skillAt(1).id, basic);
});

test('Bộ mới sao chép bố trí hiện tại, ba bộ lưu riêng các ô và dùng chung độ thuần thục', () => {
  const book = createSkillBook(catalog, {learned:[lunge, heaven]});
  const {sword} = book;
  for (const index of [-1, 0, 1.5, 3, '2']) assert.equal(sword.switchPreset(index), false);
  book.assign(2, lunge);
  sword.learnPassive(first);
  sword.assignPassive(1, first);
  assert.equal(sword.switchPreset(1), true);
  assert.equal(book.skillAt(2).id, lunge);
  assert.equal(sword.passiveAt(1), first);
  book.assign(2, heaven);
  sword.assignPassive(2, first);
  sword.switchPreset(2);
  book.assign(2, null);
  sword.assignPassive(2, null);
  sword.award(lunge, 14, true, beforeMidnight);

  const saved = book.snapshot();
  assert.equal(saved.sword.preset, 2);
  assert.equal(saved.sword.presets[2], null);
  assert.equal(saved.sword.confirmed, undefined);
  const sourceSave = JSON.parse(JSON.stringify(saved));
  const restored = createSkillBook(catalog, sourceSave);
  assert.deepEqual(restored.snapshot(), saved);
  const expected = structuredClone(saved);
  for (const source of [saved, sourceSave, restored.snapshot()]) {
    source.sword.presets[0].slots.fill(null);
    source.sword.presets[1].passives.fill(null);
    source.sword.passives[0] = first;
    source.sword.learned.length = 0;
    source.sword.mastery[lunge] = 300;
    source.sword.training.points = 30;
  }
  assert.deepEqual(book.snapshot(), expected);
  assert.deepEqual(restored.snapshot(), expected);
  for (const [index, activeId, slot] of [[0, lunge, 1], [1, heaven, 2], [2, null, null]]) {
    assert.equal(restored.sword.switchPreset(index), true);
    assert.equal(restored.sword.snapshot().presets[index], null);
    assert.equal(restored.skillAt(2)?.id ?? null, activeId);
    assert.equal(restored.sword.passiveAt(slot), slot ? first : null);
    assert.equal(restored.sword.equipped(first), !!slot);
    assert.equal(restored.sword.xp(lunge), 14);
  }
});

test('Luyện trên cọc giới hạn 30 điểm chung mỗi ngày Việt Nam, chỉ tính điểm thực nhận', () => {
  const book = createSkillBook(catalog);
  const {sword} = book;
  const midnight = beforeMidnight + 1000;
  assert.equal(trainingDay(beforeMidnight), '2026-12-13');
  assert.equal(trainingDay(midnight), '2026-12-14');
  assert.equal(sword.award(lunge, 10), 0);
  assert.equal(sword.award(first, 10), 0);
  for (const points of [NaN, Infinity, -1, 1.5, '30']) assert.equal(sword.award(basic, points), 0);
  book.learn(lunge);
  assert.equal(sword.award(lunge, 295), 295);
  assert.equal(sword.award(lunge, 30, true, beforeMidnight), 5);
  assert.equal(sword.award(lunge, 10), 0);
  assert.equal(sword.xp(lunge), 300);
  assert.equal(sword.confirmed(lunge), 295);
  assert.equal(sword.trainingLeft(beforeMidnight), 25);
  const restored = createSkillBook(catalog, book.snapshot()).sword;
  assert.equal(restored.award(basic, 60, true, beforeMidnight), 25);
  assert.equal(restored.award(basic, 1, true, beforeMidnight), 0);
  assert.equal(restored.award(basic, 3), 3);
  assert.equal(restored.trainingLeft(midnight), dailyTrainingLimit);
  assert.equal(restored.award(basic, 1, true, midnight), 1);
  assert.deepEqual(restored.snapshot().training, {day:'2026-12-14', points:1});
  assert.equal(restored.xp(basic), 29);
  assert.equal(restored.confirmed(basic), 3);
  const snapshot = restored.snapshot();
  assert.deepEqual(snapshot.confirmed, {[lunge]:295, [basic]:3});
  snapshot.confirmed[basic] = 29;
  assert.equal(restored.confirmed(basic), 3);
});

test('Chân khí tính theo bậc trước khi ra chiêu và hồi chiêu được giữ khi đổi bộ', () => {
  const skillBook = createSkillBook(catalog, {learned:[lunge]});
  skillBook.assign(2, lunge);
  const skill = skillBook.skillAt(2);
  const hero = {player:{skillBook}, hp:100, qi:skill.qiCost - 2};
  let time = 1;
  const casting = createSkillCasting(() => time);
  skillBook.sword.award(lunge, 299);
  assert.equal(casting.canCast(hero, skill), false);
  hero.qi++;
  assert.equal(casting.canCast(hero, skill), true);
  assert.equal(casting.cast(hero, 2, () => false), false);
  assert.equal(hero.qi, skill.qiCost - 1);
  assert.equal(casting.cast(hero, 2, () => {
    skillBook.sword.award(lunge, 3);
    return true;
  }), true);
  assert.equal(hero.qi, 0);
  assert.equal(skillBook.sword.confirmed(lunge), 300);
  skillBook.sword.switchPreset(1);
  skillBook.assign(3, lunge);
  hero.qi = skill.qiCost - 2;
  assert.equal(casting.canCast(hero, skill), false);
  time += skill.cooldown;
  assert.equal(casting.canCast(hero, skill), true);
});

test('Khôi phục Kiếm Phổ lọc cả bộ dự phòng trước khi học thêm chiêu', () => {
  const book = createSkillBook(catalog, {learned:[lunge], sword:{
    mastery:{[basic]:999, [lunge]:1.5, [heaven]:60, [first]:30, unknown:60},
    confirmed:{[basic]:500, [lunge]:1, [heaven]:40, [first]:10, unknown:10},
    training:{day:'2026-12-13', points:90},
    learned:[first, basic, {}, first, third],
    passives:[first, first, second, third],
    preset:5,
    presets:[{slots:[basic]}, {slots:[lunge, heaven, lunge, lunge, third], passives:[second, third, third]}, {}]
  }});
  const {sword} = book;
  assert.deepEqual(sword.snapshot(), {
    mastery:{[basic]:300}, confirmed:{[basic]:300}, training:{day:'2026-12-13', points:30},
    learned:[first, third], passives:[first, null, null], preset:0,
    presets:[null, {slots:[basic, null, lunge, null, null, null, null, null], passives:[null, third, null]}, null]
  });
  book.learn(heaven);
  sword.learnPassive(second);
  sword.switchPreset(1);
  assert.equal(book.skillAt(2), null);
  assert.equal(sword.equipped(second), false);
  const broken = {learned:'bad', passives:{}, training:{day:'2026-02-31', points:30}, presets:'bad'};
  assert.equal(createSkillBook(catalog, {sword:broken}).sword.snapshot(), undefined);
});

test('Cả 27 võ kỹ chọn được hai Biến thức từ 60 điểm, từng bộ giữ riêng từng lựa chọn', () => {
  // Căn Cơ không có thông thạo nên không có Biến thức.
  const learned = catalog.filter(skill => skill.path !== 'can-co').map(skill => skill.id);
  const book = createSkillBook(catalog, {learned});
  const {sword} = book;
  assert.equal(learned.length, 27);
  for (const id of learned) {
    sword.award(id, 59);
    assert.equal(sword.selectForm(id, 'focus'), false);
    sword.award(id, 1);
    assert.equal(sword.selectForm(id, 'focus'), true, id);
    assert.equal(sword.selectForm(id, 'focus'), false);
    assert.equal(sword.selectForm(id, 'unknown'), false);
    assert.equal(sword.form(id), 'focus');
  }
  sword.switchPreset(1);
  for (const id of learned) {
    assert.equal(sword.form(id), 'focus');
    assert.equal(sword.selectForm(id, 'flow'), true, id);
  }
  sword.switchPreset(2);
  for (const id of learned) assert.equal(sword.selectForm(id, null), true);
  const saved = book.snapshot();
  assert.ok(!Object.hasOwn(saved.sword, 'forms'));
  const restored = createSkillBook(catalog, saved);
  saved.sword.presets[0].forms[basic] = 'flow';
  assert.deepEqual(restored.snapshot(), book.snapshot());
  for (const [index, form] of [[0,'focus'], [1,'flow'], [2,null]]) {
    restored.sword.switchPreset(index);
    for (const id of learned) assert.equal(restored.sword.form(id), form);
  }
});

test('Loại Biến thức giả ở cả bộ đang dùng và bộ dự phòng trước khi học hoặc đạt mốc', () => {
  const forms = {[basic]:'unknown', [lunge]:'focus', [heaven]:'flow', [first]:'flow', unknown:'focus'};
  const book = createSkillBook(catalog, {learned:[basic,lunge], sword:{
    mastery:{[basic]:60,[lunge]:59,[heaven]:60,[first]:90,unknown:100},
    forms, presets:[null, {slots:[basic], forms}, null]
  }});
  assert.equal(book.sword.selectForm(heaven,'flow'),false);
  book.learn(heaven);
  book.sword.award(heaven,60);
  book.sword.award(lunge,1);
  assert.equal(book.sword.snapshot().forms,undefined);
  assert.equal(book.sword.snapshot().presets[1].forms,undefined);
  book.sword.switchPreset(1);
  for (const id of Object.keys(forms)) assert.equal(book.sword.form(id), null);
});
