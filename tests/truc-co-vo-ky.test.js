import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createPlayer} from '../src/characters/player.js';
import {restorePlayer, snapshotPlayer} from '../src/characters/player-save.js';
import {cultivationTiers} from '../src/characters/cultivation-tiers.js';
import {grantSpiritStones} from '../src/characters/currency.js';
import {foundationDrops, foundationGifts, lootSources} from '../src/characters/loot-catalog.js';
import {equipmentMaterials} from '../src/characters/equipment.js';
import {daoSkills} from '../src/skills/dao-catalog.js';
import {createDaoState, daoDefense, daoImpact, daoStatus, isDaoGuard, laneThreat, releaseDaoGuard, startDaoCast,
  tickDao} from '../src/skills/dao-combat.js';
import {createSkillBook} from '../src/skills/skill-book.js';
import {getSkillCatalog} from '../src/skills/skill-catalog.js';
import {passiveSlotCount} from '../src/skills/sword-archive.js';
import {comprehendSwordSkill, learnSwordSkill, scrollManuals, swordPassives, swordStudy} from '../src/skills/sword-study.js';
import {guardProgress} from '../scripts/progress-guard.mjs';

const split = 'kiem-quang-phan-hoa', bound = 'ban-menh-phi-kiem', formation = 'chu-thien-kiem-tran',
  aegis = 'kiem-cuong-bat-hoai', cleave = 'nhat-kiem-khai-thien';
const five = [split, bound, formation, aegis, cleave];
const tier = id => cultivationTiers.find(t => t.id === id);
const point = (x, y = 0) => ({x, y});
const enemy = (id, x, y = 0, extra) => ({id, x, y, ...extra});

function fight(targets = [], {dao = null, passives = []} = {}) {
  const state = createDaoState(), hits = [];
  const opts = {now:0, origin:point(0), dao, level:3, equipped:id => passives.includes(id), targets, random:() => 1,
    hit({cast, target, multiplier, push, dx, dy}) {
      hits.push({id:target.id, at:cast.at, index:cast.index, power:multiplier, push, dx, dy});
      // Mô phỏng máy chủ: quái thường dịch theo lực kéo, boss đứng yên.
      if (push && !target.boss) { target.x += dx * push; target.y += dy * push; }
    }};
  return {state, opts, hits,
    cast:(id, extra) => startDaoCast(state, {...opts, id, ...extra}),
    tick(now) { opts.now = now; tickDao(state, opts); },
    defend:(now, extra) => daoDefense(state, {...opts, now, damage:100, hp:1000, maxHp:1000, ...extra})};
}

test('Kiếm Quang Phân Hóa: chủ kiếm trúng địch đầu tiên, sáu kiếm ảnh chia đều, mỗi địch tối đa hai', () => {
  const one = fight([enemy('a', 100)]);
  one.cast(split, {aim:point(50)});
  one.tick(199);
  assert.equal(one.hits.length, 0);
  one.tick(5000);
  assert.deepEqual(one.hits.map(h => h.power), [2.2, 1.3, 1.3], 'một địch chỉ nhận hai kiếm ảnh');

  const crowd = fight([enemy('a', 100), enemy('b', 130, 30), enemy('c', 90, -40), enemy('xa', 100, 130)]);
  crowd.cast(split, {aim:point(50)});
  crowd.tick(5000);
  const shadows = crowd.hits.filter(h => h.index > 0);
  assert.equal(shadows.length, 6);
  for (const id of ['a', 'b', 'c']) assert.equal(shadows.filter(h => h.id === id).length, 2, id);
  assert.deepEqual(new Set(shadows.slice(0, 3).map(h => h.id)).size, 3, 'mỗi địch một nhát trước rồi mới tới nhát hai');

  // Bay hết tầm vẫn tách, tìm địch quanh cuối đường kiếm.
  const far = fight([enemy('sau', 190, 80)]);
  far.cast(split, {aim:point(50)});
  far.tick(5000);
  assert.deepEqual(far.hits.map(h => h.power), [1.3, 1.3]);
});

test('Bản Mệnh Phi Kiếm: 15 nhát, bám theo người, đổi sang địch gần nhất, không cản chiêu khác', () => {
  const f = fight([enemy('a', 60), enemy('b', 400)]);
  f.cast(bound);
  f.tick(800);
  assert.deepEqual(f.hits.map(h => [h.id, h.power]), [['a', .55]]);
  f.opts.origin = point(380);
  assert.ok(f.cast(split, {origin:point(380), aim:point(500)}));
  f.tick(1600);
  assert.equal(f.hits.filter(h => h.index === 1 && h.power === .55).at(-1).id, 'b');
  f.tick(20000);
  assert.equal(f.hits.filter(h => h.power === .55).length, 15);
});

test('Chu Thiên Kiếm Trận: kéo quái vào tâm, boss đứng yên, khép trận nổ, không dựng được quá tầm', () => {
  const mob = enemy('quai', 170), boss = enemy('boss', 20, 0, {boss:true}), out = enemy('ngoai', 230);
  const f = fight([mob, boss, out]);
  assert.equal(f.cast(formation, {aim:point(250)}), null, 'ngoài tầm 180 cộng một bước chân');
  assert.equal(f.cast(formation), null, 'phải có điểm đặt trận');
  const cast = f.cast(formation, {aim:point(100)});
  assert.deepEqual(cast.aim, point(100));
  f.tick(500);
  assert.equal(mob.x, 144, 'mỗi nhịp kéo 26');
  f.tick(1500);
  assert.equal(mob.x, 100, 'tới tâm thì dừng, không văng qua bên kia');
  f.opts.origin = point(-400);
  f.tick(5000);
  assert.equal(boss.x, 20);
  assert.deepEqual(f.hits.filter(h => h.id === 'quai').map(h => h.power), [...Array(8).fill(.8), 2.5]);
  assert.deepEqual(f.hits.filter(h => h.id === 'boss').length, 9);
  assert.equal(f.hits.some(h => h.id === 'ngoai'), false);
  // Người chơi chỉ bị kéo nhẹ.
  const duel = fight([enemy('nguoi', 170, 0, {victim:{state:{}}})]);
  duel.cast(formation, {aim:point(100)});
  duel.tick(500);
  assert.equal(duel.hits[0].push, 12);
  assert.ok(Math.abs(duel.hits[0].power - .8 * .8) < 1e-9, 'lên người chơi còn 80% uy lực');
  const shadow = fight([enemy('bong', 170, 0, {kind:'shadow'})]);
  shadow.cast(formation, {aim:point(100)});
  shadow.tick(500);
  assert.deepEqual([shadow.hits[0].push, shadow.hits[0].power], [12, duel.hits[0].power], 'bóng Tâm Ma tính như người chơi');
});

test('Kiếm Cương Bất Hoại: khiên 20% Máu, phản 30% phần đỡ, cạn thì vỡ, hết 5 giây thì tan', () => {
  assert.ok(isDaoGuard(aegis));
  const f = fight();
  const cast = f.cast(aegis);
  assert.equal(daoStatus(f.state, 0).defense, aegis);
  assert.deepEqual(f.defend(10), {damage:0, reflect:30, blocked:true, cast});
  assert.equal(releaseDaoGuard(f.state, 25), false, 'không bấm lần hai để tắt');
  assert.deepEqual(f.defend(30, {damage:250}), {damage:150, reflect:30, blocked:false, cast:null});
  assert.equal(daoStatus(f.state, 40).defense, null);
  assert.equal(f.defend(50).damage, 100);
  const kept = fight();
  kept.cast(aegis);
  assert.equal(kept.defend(4999).damage, 0);
  assert.equal(kept.defend(5000).damage, 100);
  // Đòn phản không phản tiếp qua lại.
  const loop = fight();
  loop.cast(aegis);
  assert.equal(loop.defend(10, {reflected:true}).reflect, 0);
});

test('Nhất Kiếm Khai Thiên: giáng đúng dải đã báo, chạy khỏi dải thì thoát', () => {
  const stay = enemy('dung', 150), run = enemy('chay', 150, 10), wide = enemy('lech', 150, 40);
  const f = fight([stay, run, wide]);
  f.cast(cleave, {aim:point(50)});
  const threat = laneThreat(f.state.casts[0], 500);
  assert.equal(threat.inside(run), true);
  assert.equal(threat.inside(wide), false);
  assert.ok(Math.abs(threat.start - .47) < 1e-9);
  f.tick(969);
  assert.equal(f.hits.length, 0);
  run.y = 60;
  assert.equal(threat.inside(run), false);
  f.opts.origin = point(0, 60);
  f.tick(970);
  assert.deepEqual(f.hits.map(h => [h.id, h.power]), [['dung', 13]], 'người ra chiêu bị đẩy đi thì dải vẫn nằm chỗ cũ');
});

test('Năm võ kỹ dùng được với cả ba đạo, và phi kiếm mới nuôi Ngưng Tụ như phi kiếm cũ', () => {
  for (const dao of [null, 'khi', 'anh', 'cuong']) for (const id of five) {
    assert.ok(fight([], {dao}).cast(id, {aim:point(50)}), id + ' ' + dao);
  }
  const f = fight([], {dao:'khi', passives:['van-kiem-dong-nguyen']}), cast = {};
  for (const id of ['a', 'b']) daoImpact(f.state, {...f.opts, id:split, cast, target:enemy(id, 40), multiplier:1});
  assert.equal(daoStatus(f.state, 0).stacks, 2);
});

test('Tàn Quyển: đủ mảnh và đủ tầng mới tham ngộ, hỏng không mất mảnh, thành công trừ đúng số', () => {
  assert.deepEqual(scrollManuals('tan-quyen-tang-kiem').map(m => [m.id, m.count]), [[split, 4], [bound, 6]]);
  const player = createPlayer(tier('truc-co-1'));
  const {materials} = player.equipment;
  grantSpiritStones(player, 5000);
  materials['tan-quyen-tang-kiem'] = 3;
  assert.equal(swordStudy(player, split).hasManual, false);
  assert.match(comprehendSwordSkill(player, split, {roll:() => 0}).reason, /Tàn Quyển Táng Kiếm 3\/4/);
  materials['tan-quyen-tang-kiem'] = 7;
  assert.equal(comprehendSwordSkill(player, split, {roll:() => .999}).success, false);
  assert.equal(materials['tan-quyen-tang-kiem'], 7);
  assert.equal(comprehendSwordSkill(player, split, {roll:() => 0}).learned, true);
  assert.equal(materials['tan-quyen-tang-kiem'], 3);
  assert.equal(player.skillBook.hasLearned(split), true);
  assert.equal(comprehendSwordSkill(player, split, {roll:() => 0}).ok, false);
  assert.equal(materials['tan-quyen-tang-kiem'], 3);

  // Bản Mệnh cần Trúc Cơ tầng 4: có mảnh sớm vẫn chưa ngộ được.
  materials['tan-quyen-tang-kiem'] = 6;
  assert.equal(comprehendSwordSkill(player, bound, {roll:() => 0}).success ?? false, false);
  assert.equal(materials['tan-quyen-tang-kiem'], 6);
  const later = createPlayer(tier('truc-co-4'));
  grantSpiritStones(later, 5000);
  later.equipment.materials['tan-quyen-tang-kiem'] = 6;
  assert.equal(comprehendSwordSkill(later, bound, {roll:() => 0}).learned, true);
});

test('Nhất Kiếm Khai Thiên chỉ mở sau khi thắng Tâm Ma ở cửa tầng 7', () => {
  const learn = id => { const p = createPlayer(tier(id)); grantSpiritStones(p, 5000); return comprehendSwordSkill(p, cleave, {roll:() => 0}); };
  assert.equal(learn('truc-co-6').ok, false);
  assert.match(learn('truc-co-6').reason, /Tâm Ma/);
  assert.equal(learn('truc-co-7').learned, true);
});

test('Tàn Quyển rơi từ đúng boss và động phủ cổ theo tỷ lệ, mỗi lần trúng một mảnh', () => {
  const from = {'tan-quyen-tang-kiem':'kiem-trung', 'tan-quyen-loi-tran':'thien-loi', 'tan-quyen-tho-cuong':'hau-tho-thach-quan'};
  for (const [id, source] of Object.entries(from)) {
    assert.ok(equipmentMaterials.some(m => m.id === id), id);
    assert.deepEqual(Object.keys(lootSources).filter(key => lootSources[key].scroll?.gift.id === id).sort(), source === 'kiem-trung' ? ['dong-phu-kiem-tu', source] : [source]);
    const {odds, gift} = foundationDrops(lootSources[source]).find(({gift}) => gift.id === id);
    assert.deepEqual([odds, gift.count], [source === 'hau-tho-thach-quan' ? [35] : [30, 45, 60], 1]);
    assert.ok(scrollManuals(id).length, id);
  }
  const [cave] = foundationDrops(lootSources['dong-phu-kiem-tu']);
  assert.deepEqual([cave.odds, cave.gift.count], [[30], 1]);
  const drops = roll => foundationGifts(lootSources['kiem-trung'], 2, () => roll).map(g => [g.id, g.count]);
  assert.deepEqual(drops(0), [['tang-kiem-thiet', 1], ['alchemy:tinh-kim', 1], ['tan-quyen-tang-kiem', 1]]);
  assert.deepEqual(drops(.7), [['tang-kiem-thiet', 1], ['alchemy:tinh-kim', 1]]);
  assert.deepEqual(drops(.9), []);
});

test('Ô tâm pháp thứ 4 mở từ Trúc Cơ, và máy chủ cắt ô thứ 4 khi còn Luyện Khí', () => {
  assert.equal(passiveSlotCount(tier('luyen-khi-9')), 3);
  assert.equal(passiveSlotCount(tier('luyen-khi-vien-man')), 3);
  for (const id of ['truc-co-1', 'truc-co-vien-man', 'gia-dan']) assert.equal(passiveSlotCount(tier(id)), 4, id);
  const ids = swordPassives.slice(0, 4).map(p => p.id), catalog = getSkillCatalog('kiem-tu');
  let limit = 3;
  const book = createSkillBook(catalog, undefined, {passiveLimit:() => limit});
  for (const id of ids) book.sword.learnPassive(id);
  ids.slice(0, 3).forEach((id, i) => assert.ok(book.sword.assignPassive(i + 1, id)));
  assert.equal(book.sword.assignPassive(4, ids[3]), false);
  assert.equal(book.sword.snapshot().passives.length, 3);
  limit = 4;
  assert.equal(book.sword.assignPassive(4, ids[3]), true);
  assert.equal(book.sword.equipped(ids[3]), true);
  assert.deepEqual(book.sword.snapshot().passives, ids);

  const saved = {learned:['kiem-khi'], slots:['kiem-khi'], sword:{learned:ids, passives:ids, presets:[null, {slots:['kiem-khi'], passives:ids}, null]}};
  const high = restorePlayer({tier:'truc-co-1', skills:saved}).player;
  assert.deepEqual(high.skillBook.sword.snapshot().passives, ids);
  assert.deepEqual(restorePlayer(snapshotPlayer(high)).player.skillBook.sword.snapshot().passives, ids);
  for (const [id, count] of [['luyen-khi-9', 3], ['truc-co-1', 4]]) {
    const base = snapshotPlayer(restorePlayer({tier:id, skills:{...saved, sword:{learned:ids}}}).player);
    const claim = structuredClone(base);
    claim.skills.sword.passives = ids;
    const {passives} = guardProgress(base, claim, 7).progress.skills.sword;
    assert.deepEqual(passives.filter(Boolean), ids.slice(0, count), id);
  }
});

test('Năm chiêu đều có mặt trong sổ kỹ năng và không học miễn phí', () => {
  assert.deepEqual(daoSkills.filter(s => !s.dao).map(s => s.id), five);
  const player = createPlayer(tier('truc-co-9'));
  for (const id of five.slice(0, 4)) assert.equal(learnSwordSkill(player, id), false, id);
});
