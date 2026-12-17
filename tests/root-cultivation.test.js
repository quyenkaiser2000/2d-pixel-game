import assert from 'node:assert/strict';
import { test } from 'node:test';
import { foundationTier, perfectedTier, qiRefiningTier } from '../src/characters/cultivation-tiers.js';
import { advanceFromPractice, allCultivationRootsFull, canPracticeAdvance, foundationChance, practiceAdvancePlan,
  practiceCultivation, selectCultivationElement } from '../src/characters/intro-cultivation.js';
import { restorePlayer, snapshotPlayer } from '../src/characters/player-save.js';
import { cultivationBaseStats, rootStatContributions } from '../src/characters/spirit-root-stats.js';
import { unlockSpiritRoot } from '../src/characters/spirit-roots.js';
import { spiritRootWeight } from '../src/characters/spirit-root-passives.js';
import { calculateCombatPower } from '../src/skills/combat-stats.js';

// Người chơi Luyện Khí đã học Pháp quyết, mỗi căn ở tầng và Tu vi cho trước.
function cultivator(roots, {primaryId = Object.keys(roots)[0], pills = {}, foundationPills = 0, convergence = false, extra = {}} = {}) {
  const rootIds = Object.keys(roots);
  const highest = Math.max(...Object.values(roots).map(([level]) => level));
  const {player} = restorePlayer({
    tier:qiRefiningTier(highest).id,
    spiritRoots:{awakened:true, rootIds, primaryId, ...(convergence && {convergenceAwakened:true})},
    cultivation:{breakthroughPills:foundationPills, initiation:{learned:true, element:rootIds[0],
      rootTiers:Object.fromEntries(rootIds.map(id => [id, roots[id][0]])),
      rootProgress:Object.fromEntries(rootIds.map(id => [id, roots[id][1]])),
      alchemy:{pills}, ...extra}}
  });
  const {maxHp, maxQi, maxStamina} = player.stats;
  return {player, hp:maxHp, qi:maxQi, stamina:maxStamina};
}

const allFull = ids => Object.fromEntries(ids.map(id => [id, [9, 1]]));

test('Linh căn lên tầng riêng, tốn đan như nhau và cảnh giới theo căn cao tầng nhất', () => {
  const hero = cultivator({kim:[3, 1], tho:[1, 0]}, {pills:{'trung-ky':5}});
  const {player} = hero;
  assert.equal(player.tier.id, 'luyen-khi-3');
  const plan = practiceAdvancePlan(player);
  assert.equal(plan.kind, 'root');
  assert.equal(plan.next.level, 4);
  assert.equal(plan.pill.id, 'trung-ky');
  assert.equal(plan.cost, 1);
  const before = player.stats.maxHp;
  assert.equal(advanceFromPractice(hero, false), 'advanced');
  assert.equal(player.cultivation.initiation.rootTiers.kim, 4);
  assert.equal(player.cultivation.initiation.rootTiers.tho, 1);
  assert.equal(player.cultivation.initiation.alchemy.pills['trung-ky'], 4);
  assert.equal(player.tier.id, 'luyen-khi-4');
  assert.ok(player.stats.maxHp > before);

  // Căn Thổ mở muộn tốn đúng giá như căn đầu: tầng 2 cần 2 viên Sơ kỳ.
  assert.equal(selectCultivationElement(player, 'tho'), true);
  assert.equal(practiceCultivation(player, 1000, true), true);
  const late = practiceAdvancePlan(player);
  assert.deepEqual([late.pill.id, late.cost, late.next.level], ['so-ky', 2, 2]);
  assert.equal(canPracticeAdvance(player), false);
  player.cultivation.initiation.alchemy.pills['so-ky'] = 2;
  assert.equal(advanceFromPractice(hero, false), 'advanced');
  assert.equal(player.cultivation.initiation.rootTiers.tho, 2);
  assert.equal(player.tier.id, 'luyen-khi-4');
});

test('Mỗi Linh căn góp chỉ số riêng theo hệ, căn mới mở không làm tụt chỉ số', () => {
  const kim = cultivator({kim:[9, 0]}).player;
  const tho = cultivator({tho:[9, 0]}).player;
  assert.ok(kim.stats.attack > tho.stats.attack);
  assert.ok(tho.stats.defense > kim.stats.defense);
  // Một căn tầng 9 có lực chiến ngang Luyện Khí Viên Mãn cũ.
  const single = calculateCombatPower(kim.stats);
  assert.ok(single >= 1200 && single <= 1500, String(single));

  const hero = cultivator({kim:[9, 0]}, {extra:{rootFragments:3}});
  const before = {...hero.player.stats};
  assert.equal(unlockSpiritRoot(hero.player, 'moc'), true);
  const after = cultivationBaseStats(hero.player);
  for (const key of Object.keys(before)) assert.ok(after[key] >= before[key], key);

  const five = cultivator({kim:[9, 0], moc:[9, 0], thuy:[9, 0], hoa:[9, 0], tho:[9, 0]}).player;
  const ratio = calculateCombatPower(five.stats) / single;
  assert.ok(ratio > 1.7 && ratio < 2.1, String(ratio));
  // Năm căn Luyện Khí tầng 9 vẫn chưa bằng một căn Trúc Cơ.
  const trucCo = restorePlayer({tier:'truc-co-1', spiritRoots:{awakened:true, rootIds:['kim']}, cultivation:{initiation:{learned:true}}}).player;
  assert.ok(calculateCombatPower(five.stats) < calculateCombatPower(trucCo.stats));
  const parts = rootStatContributions(five);
  assert.deepEqual(parts.map(part => part.id)[0], 'kim');
  assert.ok(parts.every(part => part.stats.maxHp > 0));
});

test('Thiên phú trong giao tranh lấy tầng thật của từng căn', () => {
  const {player} = cultivator({kim:[9, 0], moc:[3, 0]});
  assert.equal(spiritRootWeight(player.spiritRoots, 'kim'), 1.1);
  assert.ok(Math.abs(spiritRootWeight(player.spiritRoots, 'moc') - 1.1 * 3 / 9) < 1e-9);
  // Tầng không lọt vào bản lưu.
  assert.equal('rootLayers' in JSON.parse(JSON.stringify(snapshotPlayer(player))).spiritRoots, false);
});

test('Trúc Cơ cần mọi căn tầng 9 đầy Tu vi và một Trúc Cơ Đan, tỷ lệ giảm theo số căn', () => {
  const lagging = cultivator({kim:[9, 1], moc:[8, 1]}, {foundationPills:1}).player;
  assert.equal(lagging.tier.id, 'luyen-khi-9');
  assert.equal(practiceAdvancePlan(lagging).kind, 'foundation');
  assert.equal(canPracticeAdvance(lagging), false);

  const ready = cultivator(allFull(['kim', 'moc']), {foundationPills:1}).player;
  assert.equal(ready.tier, perfectedTier);
  assert.equal(allCultivationRootsFull(ready), true);
  assert.equal(canPracticeAdvance(ready), true);
  const odds = ['kim', 'moc', 'thuy', 'hoa', 'tho'].map((_, index, ids) =>
    foundationChance(cultivator(allFull(ids.slice(0, index + 1))).player).total);
  assert.deepEqual(odds, [.85, .70, .55, .42, .30]);
  assert.equal(foundationChance(cultivator(allFull(['kim', 'moc', 'thuy', 'hoa', 'tho']), {convergence:true}).player).total, .4);
});

test('Đột phá thất bại tụt Tu vi, Hộ Mạch Đan giữ nguyên, lần sau dễ hơn', () => {
  const hero = cultivator(allFull(['kim', 'tho']), {foundationPills:3, pills:{'ho-mach':1}});
  const {player} = hero;
  const fail = () => .99;
  assert.equal(advanceFromPractice(hero, true, {roll:fail, protect:true}), 'breakthrough-failed');
  assert.equal(player.cultivation.breakthroughPills, 2);
  assert.equal(player.cultivation.initiation.alchemy.pills['ho-mach'], 0);
  assert.equal(player.tier, perfectedTier);
  assert.equal(allCultivationRootsFull(player), true);
  assert.equal(foundationChance(player).total, .75);

  assert.equal(advanceFromPractice(hero, true, {roll:fail, protect:true}), 'breakthrough-failed');
  assert.equal(player.cultivation.breakthroughPills, 1);
  assert.deepEqual(player.cultivation.initiation.rootProgress, {kim:.5, tho:.5});
  assert.equal(player.tier.id, 'luyen-khi-9');
  assert.equal(canPracticeAdvance(player), false);
  assert.equal(foundationChance(player).persistence, .1);

  // Cộng dồn tối đa 15%.
  player.cultivation.initiation.foundationFailures = 9;
  assert.equal(foundationChance(player).persistence, .15);
});

test('Lên Trúc Cơ gộp Linh căn thành Đạo Cơ: chỉ số theo căn, không tu riêng, không mở thêm căn', () => {
  const hero = cultivator(allFull(['kim', 'tho']), {foundationPills:1, extra:{rootFragments:4, foundationFailures:2}});
  const {player} = hero;
  const before = calculateCombatPower(player.stats);
  assert.equal(advanceFromPractice(hero, true, {roll:() => 0}), 'breakthrough');
  assert.equal(player.tier, foundationTier);
  assert.equal(player.cultivation.breakthroughCount, 1);
  assert.equal(player.cultivation.breakthroughPills, 0);
  assert.equal(player.cultivation.initiation.foundationFailures, undefined);
  assert.equal(player.cultivation.initiation.rootFragments, 0);
  assert.equal(player.currency.linhThach, 4);
  assert.ok(calculateCombatPower(player.stats) > before * 1.6);
  assert.equal(selectCultivationElement(player, 'tho'), false);
  assert.equal(practiceAdvancePlan(player), undefined);
  player.cultivation.initiation.rootFragments = 3;
  assert.equal(unlockSpiritRoot(player, 'moc'), false);

  const kimOnly = cultivator(allFull(['kim']), {foundationPills:1});
  const thoOnly = cultivator(allFull(['tho']), {foundationPills:1});
  advanceFromPractice(kimOnly, true, {roll:() => 0});
  advanceFromPractice(thoOnly, true, {roll:() => 0});
  assert.ok(kimOnly.player.stats.attack > thoOnly.player.stats.attack);
  assert.ok(thoOnly.player.stats.defense > kimOnly.player.stats.defense);
  const restored = restorePlayer(JSON.parse(JSON.stringify(snapshotPlayer(kimOnly.player)))).player;
  assert.deepEqual(restored.stats, kimOnly.player.stats);
});

test('Bản lưu cũ ở tầng 10 hoặc Viên Mãn thành mọi căn tầng 9 đầy Tu vi', () => {
  const legacy = (tier, rootTiers) => restorePlayer({tier,
    spiritRoots:{awakened:true, rootIds:['kim', 'moc'], primaryId:'kim'},
    cultivation:{progress:.3, initiation:{learned:true, element:'kim', ...(rootTiers && {rootTiers})}}}).player;
  for (const player of [legacy('luyen-khi-10'), legacy('luyen-khi-vien-man'), legacy('luyen-khi-vien-man', {kim:11, moc:11})]) {
    assert.equal(player.tier, perfectedTier);
    assert.deepEqual(player.cultivation.initiation.rootTiers, {kim:9, moc:9});
    assert.deepEqual(player.cultivation.initiation.rootProgress, {kim:1, moc:1});
  }
  // Căn đang tu đuổi giữ tầng và Tu vi của nó.
  const catchUp = restorePlayer({tier:'luyen-khi-10', spiritRoots:{awakened:true, rootIds:['kim', 'moc'], primaryId:'kim'},
    cultivation:{initiation:{learned:true, element:'moc', rootTiers:{kim:10, moc:4}, rootProgress:{kim:.2, moc:.6}}}}).player;
  assert.equal(catchUp.tier.id, 'luyen-khi-9');
  assert.deepEqual(catchUp.cultivation.initiation.rootTiers, {kim:9, moc:4});
  assert.deepEqual(catchUp.cultivation.initiation.rootProgress, {kim:1, moc:.6});
  const trucCo = restorePlayer({tier:'truc-co-1', spiritRoots:{awakened:true, rootIds:['kim']},
    cultivation:{initiation:{learned:true, rootTiers:{kim:12}}}}).player;
  assert.equal(trucCo.tier, foundationTier);
  assert.deepEqual(trucCo.cultivation.initiation.rootTiers, {kim:9});
});
