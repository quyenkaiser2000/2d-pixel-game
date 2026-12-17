import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createPlayer} from '../src/characters/player.js';
import {cultivationTiers} from '../src/characters/cultivation-tiers.js';
import {getSkillCatalog} from '../src/skills/skill-catalog.js';
import {swordArts, advanceSwordArt, pullPoint} from '../src/skills/sword-arts.js';
import {swordForm, swordForms, swordFormThreshold, swordUltimate} from '../src/skills/sword-forms.js';
import {castWithSwordIntent, swordIntent, swordIntentGain, syncSwordIntent, useOnlineSwordIntent} from '../src/skills/sword-intent.js';
import {applySwordImpact, recordSwordHit, takeSwordUpdate} from '../src/skills/sword-practice.js';
import {comprehendSwordSkill, learnSwordSkill, masteryThresholds} from '../src/skills/sword-study.js';
import {grantSpiritStones} from '../src/characters/currency.js';

const catalog = getSkillCatalog('kiem-tu');
const active = catalog.map(s => s.id);
// Căn Cơ dùng chung ô võ kỹ nhưng không có Biến thức hay Tuyệt kỹ.
const swordActive = catalog.filter(s => s.path !== 'can-co').map(s => s.id);
const basic = 'kiem-khi', lunge = 'tang-phong-bo', guardian = 'linh-kiem-ho-than';
function swordsman() {
  const player = createPlayer(undefined, {savedSkills:{learned:active}});
  return {player, hp:100, qi:0, stamina:0};
}
function select(hero, id, form) {
  const {sword} = hero.player.skillBook;
  sword.award(id, 60);
  assert.ok(sword.selectForm(id, form));
}

test('Mỗi võ kỹ có hai Biến thức khác tên, chỉ ba bí kíp dùng 100 Kiếm Ý để thi triển Tuyệt kỹ', () => {
  assert.equal(swordFormThreshold, masteryThresholds[2]);
  const names = new Set();
  for (const id of swordActive) {
    const forms = swordForms(id);
    assert.deepEqual(forms.map(f => f.id), ['focus','flow']);
    for (const f of forms) {
      assert.ok(f.name && f.description);
      names.add(f.name);
    }
  }
  assert.equal(names.size, 2 * swordActive.length);
  assert.deepEqual(new Set(swordActive.filter(swordUltimate)), new Set(Object.values(swordArts).map(s => s.id)));
  assert.deepEqual(swordForms('vo-danh'), []);
});

test('Tham ngộ ba võ kỹ có Tuyệt kỹ cần đủ ngưỡng tu vi và thông thạo chiêu tiền đề', () => {
  const sure = {roll:() => 0};
  // gate: điểm tu vi tối thiểu. Luyện Khí tầng n là cultivationTiers[n-1], Viên Mãn là cultivationTiers[9].
  for (const [skill, gate, prerequisite, xp] of [
    ['nhat-kiem-cach-the', 5, lunge, 15],
    ['kiem-dan-tinh-ha', 7, 'luong-nghi-hoi-kiem', 15],
    ['van-kiem-quy-tong', 10, 'ngu-kiem-phi-hong', 60]
  ]) {
    const player = createPlayer(cultivationTiers[gate-1], {savedSkills:{learned:[prerequisite]}});
    grantSpiritStones(player, 1000);
    player.skillBook.sword.award(prerequisite, xp-1);
    assert.equal(comprehendSwordSkill(player, skill, sure).ok, false, `${skill} thiếu thông thạo`);
    player.skillBook.sword.award(prerequisite, 1);
    player.tier = cultivationTiers[gate-2];
    assert.equal(comprehendSwordSkill(player, skill, sure).ok, false, `${skill} chưa tới ngưỡng`);
    player.tier = cultivationTiers[gate-1];
    assert.equal(learnSwordSkill(player, skill), false, 'không học thẳng');
    assert.equal(comprehendSwordSkill(player, skill, sure).learned, true);
    assert.equal(comprehendSwordSkill(player, skill, sure).ok, false);
  }
});

test('Mốc 60 mở Biến thức và thông báo đúng một lần', () => {
  const h = swordsman(), book = h.player.skillBook;
  book.sword.award(basic, 59);
  assert.equal(book.sword.selectForm(basic, 'focus'), false);
  recordSwordHit(h, basic, {}, {targetKey:'post', training:true});
  assert.ok(takeSwordUpdate(h.player).notices.includes('Đã mở Biến thức'));
  assert.ok(book.sword.selectForm(basic, 'focus'));
  recordSwordHit(h, basic, {}, {targetKey:'post', training:true});
  assert.deepEqual(takeSwordUpdate(h.player).notices, []);
  assert.equal(swordForm(book.sword.snapshot(), basic), 'focus');
  assert.equal(swordForm({forms:{[basic]:'flow'}, mastery:{[basic]:59}}, basic), null);
});

test('Ba thức trúng cho 30 Ý, giới hạn luyện cọc và thông thạo không chặn tích Ý ngoại tuyến', () => {
  const h = swordsman(), {player} = h;
  player.skillBook.sword.award(basic, 30, true);
  player.skillBook.sword.award(basic, 270);
  for (let i = 1; i <= 12; i++) {
    const cast = {};
    for (let j = 0; j < 3; j++) recordSwordHit(h, basic, cast, {targetKey:'post', training:true, finisher:i%3 === 0});
    if (i%3 === 0) assert.equal(swordIntent(player), Math.min(i*10, 100));
  }
  assert.deepEqual(takeSwordUpdate(player).notices, ['Kiếm Ý viên mãn']);
  assert.equal(swordIntent(swordsman().player), 0);
  player.setTestSpiritRoots(player.spiritRoots);
  assert.equal(swordIntent(player), 0);
  player.setTestSpiritRoots();
  assert.equal(swordIntent(player), 100);
});

test('Tính điểm chính xác và nhiều mục tiêu đúng một lần, kể cả khi trúng muộn', () => {
  const h = swordsman(), id = 'thien-kiem-tram', cast = {};
  select(h, id, 'focus');
  recordSwordHit(h, id, cast, {targetKey:'a'});
  assert.equal(swordIntent(h.player), 12);
  for (const targetKey of ['b','b','c']) recordSwordHit(h, id, cast, {targetKey, precision:true});
  assert.equal(swordIntent(h.player), 12+4+6+12);
  assert.equal(swordIntentGain({}, {skill:'kiem-khi-ho-the', first:true}), 20);
  assert.equal(swordIntentGain({}, {skill:basic, first:true, empowered:true, multiple:true}), 0);
});

test('Tụ Ý và Hồi Khí chỉ áp dụng cho Xuyên Tuyết, tính cả hoàn chân khí bậc Thuần thục', () => {
  const h = swordsman();
  select(h, basic, 'focus');
  recordSwordHit(h, basic, {}, {targetKey:'a'});
  recordSwordHit(h, basic, {}, {targetKey:'a', finisher:true});
  assert.equal(swordIntent(h.player), 34);
  assert.equal(h.qi, 1);
  assert.ok(h.player.skillBook.sword.selectForm(basic, 'flow'));
  recordSwordHit(h, basic, {}, {targetKey:'a', finisher:true});
  assert.equal(swordIntent(h.player), 52);
  assert.equal(h.qi, 4);
});

test('Hồi Phong và Song Hành có thể cộng dồn, mỗi hiệu ứng hết hạn riêng sau 3 giây', () => {
  const h = swordsman();
  select(h, lunge, 'flow');
  select(h, guardian, 'flow');
  const hit = (skill, now) => applySwordImpact(h, {skill, first:true, points:1}, now);
  hit(lunge, 0);
  hit(guardian, 1000);
  hit(basic, 3000);
  hit(basic, 3100);
  assert.equal(h.qi, 12);
  hit(lunge, 6000);
  hit(guardian, 7000);
  hit(basic, 9001);
  assert.equal(h.qi, 19);
});

test('Ở phiên online chỉ dữ liệu máy chủ nạp Ý, chết hoặc đổi hệ không được tích Ý', () => {
  const h = swordsman();
  useOnlineSwordIntent(h.player);
  recordSwordHit(h, basic, {}, {targetKey:'post', training:true});
  assert.equal(swordIntent(h.player), 0);
  applySwordImpact(h, {skill:basic, first:true, points:3, intent:46});
  assert.equal(swordIntent(h.player), 46);
  syncSwordIntent(h.player, NaN);
  assert.equal(swordIntent(h.player), 46);
  syncSwordIntent(h.player, -1);
  h.hp = 0;
  applySwordImpact(h, {skill:basic, first:true, points:3, intent:56});
  assert.equal(swordIntent(h.player), 0);
  const other = createPlayer(undefined, {character:{classId:'the-tu'}});
  syncSwordIntent(other, 100);
  assert.equal(swordIntent(other), 0);
});

test('Chỉ thao tác tay thi triển thành công một Tuyệt kỹ mới tiêu 100 Ý', () => {
  const {player} = swordsman(), art = swordArts['rift-slash'];
  const sent = [];
  const cast = (skill, manual, ok) => castWithSwordIntent(player, skill, manual, power => {
    sent.push(power);
    return ok;
  });
  syncSwordIntent(player, 99);
  assert.ok(cast(art, true, true));
  assert.equal(swordIntent(player), 99);
  syncSwordIntent(player, 105);
  assert.ok(cast(art, false, true));
  assert.ok(cast({id:basic}, true, true));
  assert.equal(cast(art, true, false), false);
  assert.equal(swordIntent(player), 100);
  assert.ok(cast(art, true, true));
  assert.equal(swordIntent(player), 0);
  assert.ok(cast(art, true, true));
  assert.deepEqual(sent, [false, false, false, true, true, false]);
});

function damage(action, form, empowered, charge) {
  const cast = {action, form, empowered, charge}, results = [];
  advanceSwordArt(cast, 4, scale => results.push(scale));
  advanceSwordArt(cast, 5, () => assert.fail('Đòn kết bị lặp'));
  return results;
}
const close = (actual, expected) => assert.ok(Math.abs(actual-expected) < 1e-9, actual + ' ≠ ' + expected);

test('Thiên Môn chỉ nhân sát thương thần kiếm, giữ nguyên bốn nhịp của Biến thức', () => {
  for (const [form, wave, final] of [[null,1,1], ['focus',.8,1.2], ['flow',1.35,.8]]) {
    const hits = damage('myriad-swords', form, true);
    assert.deepEqual(hits.slice(0,-1), Array(4).fill(1.05*wave));
    close(hits.at(-1), 6.2*final*1.5);
  }
});

test('Phá Giới nhân sát thương theo mức tụ lực của Đoạn Không và Vô Ảnh', () => {
  for (const [charge, base, focus, flow] of [[0,1.65,.9,1.35], [.5,3.075,1.05,1.115], [1,4.5,1.2,.88]]) {
    close(damage('rift-slash', 'focus', true, charge)[0], base*focus*1.5);
    close(damage('rift-slash', 'flow', true, charge)[0], base*flow*1.5);
  }
});

test('Thiên Hà thay đổi riêng lực hút và sát thương của hai Biến thức, giữ giới hạn hút PvP', () => {
  for (const [form, speed, blast] of [['focus',.75,1.18], ['flow',1.3,.9]]) {
    const cast = {x:0,y:0,form,empowered:true}, target = {x:60,y:0};
    close(pullPoint(cast, target, .1).x, 60-8.5*speed*1.25);
    close(pullPoint(cast, target, .1, true).x, 60-2.3*speed*1.25);
    assert.deepEqual(pullPoint(cast, target, 5), {x:0,y:0});
    close(damage('star-vortex', form, true)[0], 2.35*blast*1.4);
  }
});
