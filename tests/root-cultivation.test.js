import assert from 'node:assert/strict';
import { test } from 'node:test';
import { foundationTier, perfectedTier, qiRefiningTier } from '../src/characters/cultivation-tiers.js';
import { advancePreview, advanceFromPractice, allCultivationRootsFull, canPracticeAdvance, foundationChance, practiceAdvancePlan,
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
  assert.equal(advanceFromPractice(hero, false,{roll:()=>0}), 'advanced');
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

test('Trúc Cơ cần mọi căn tầng 9 đầy Tu vi và một Trúc Cơ Đan, tỷ lệ như nhau với mọi số căn', () => {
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
  assert.deepEqual(odds, [.70, .70, .70, .70, .70]);
  assert.ok(Math.abs(foundationChance(cultivator(allFull(['kim', 'moc', 'thuy', 'hoa', 'tho']), {convergence:true}).player).total - .8) < 1e-9);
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

test('Lên Trúc Cơ gộp Linh căn thành Đạo Cơ: chỉ số theo căn, không tu riêng, giữ Mảnh dư', () => {
  const hero = cultivator(allFull(['kim', 'tho']), {foundationPills:1, extra:{rootFragments:4, foundationFailures:2}});
  const {player} = hero;
  const before = calculateCombatPower(player.stats);
  assert.equal(advanceFromPractice(hero, true, {roll:() => 0}), 'breakthrough');
  assert.equal(player.tier, foundationTier);
  assert.equal(player.cultivation.breakthroughCount, 1);
  assert.equal(player.cultivation.breakthroughPills, 0);
  assert.equal(player.cultivation.initiation.foundationFailures, undefined);
  assert.equal(player.cultivation.initiation.rootFragments, 4);
  assert.equal(player.currency.linhThach, 0);
  assert.deepEqual(player.cultivation.initiation.rootProgress, {'dao-co':0});
  assert.equal(player.cultivation.initiation.element, 'dao-co');
  assert.ok(calculateCombatPower(player.stats) > before * 1.6);
  assert.equal(selectCultivationElement(player, 'tho'), false);
  assert.equal(practiceAdvancePlan(player).kind, 'layer');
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

test('Tỷ lệ từng tầng, cộng phẩm đúng một lần khi dùng nhiều viên và nhiều linh căn',()=>{
  for (const [index,rate] of [1,.95,.8,.9,.85,.7,.8,.75].entries()) {
    const {player}=cultivator({kim:[index+1,1],tho:[1,0]},{pills:{'so-ky':3,'trung-ky':3,'hau-ky':3}});
    const plan=practiceAdvancePlan(player);
    assert.equal(advancePreview(player,plan).total,rate);
    player.cultivation.initiation.alchemy.graded[plan.pill.id]={cuc:3};
    const best=advancePreview(player,plan);
    assert.ok(Math.abs(best.pill-.2)<1e-9);
    assert.ok(Math.abs(best.total-Math.min(1,rate+.2))<1e-9);
  }
  const hero=cultivator({kim:[8,1],tho:[7,.6]},{pills:{'hau-ky':6}});
  const {player}=hero,plan=practiceAdvancePlan(player);
  const choice={element:'kim',target:plan.next.id,grades:['ha','thuong','cuc']};
  const a=player.cultivation.initiation.alchemy;
  a.graded['hau-ky']={thuong:1,cuc:2};
  assert.equal(advancePreview(player,plan,choice).total,.85);
  assert.equal(advanceFromPractice(hero,false,{choice,roll:()=>.85}),'root-failed');
  assert.equal(a.pills['hau-ky'],3);
  assert.deepEqual(a.graded['hau-ky'],{cuc:1});
  const restored=restorePlayer(snapshotPlayer(player)).player;
  assert.deepEqual(restored.cultivation.initiation.rootProgress,{kim:.9,tho:.6});
  assert.equal(advancePreview(restored,practiceAdvancePlan(restored)).persistence,.05);
  assert.equal(restored.tier.level,8);
  selectCultivationElement(restored,'tho');
  assert.equal(advancePreview(restored,practiceAdvancePlan(restored)).persistence,0);
});

test('Chọn đúng phẩm Trúc Cơ và Hộ Mạch, chỉ tiêu Hộ Mạch nếu thất bại',()=>{
  const hero=cultivator(allFull(['kim','tho']),{foundationPills:2,pills:{'ho-mach':2}});
  const {player}=hero,plan=practiceAdvancePlan(player);
  const a=player.cultivation.initiation.alchemy;
  a.graded={'truc-co':{cuc:1},'ho-mach':{thuong:1}};
  const choice={element:'kim',target:plan.next.id,grades:['ha'],guardQuality:'thuong'};
  assert.equal(advancePreview(player,plan,choice,true).total,.72);
  assert.equal(advanceFromPractice(hero,true,{protect:true,choice,roll:()=>.75}),'breakthrough-failed');
  assert.deepEqual(a.graded,{'truc-co':{cuc:1}});
  assert.equal(player.cultivation.progress,1);
  assert.equal(advanceFromPractice(hero,true,{protect:true,choice}),false);
  assert.equal(player.cultivation.breakthroughPills,1);
  choice.grades=['cuc'];
  choice.guardQuality='ha';
  assert.equal(advanceFromPractice(hero,true,{protect:true,choice,roll:()=>0}),'breakthrough');
  assert.equal(a.pills['ho-mach'],1);
});

test('Mỗi lần hụt cộng 5 điểm riêng từng căn, hết tích lũy khi lên tầng',()=>{
  const hero=cultivator({kim:[6,1],tho:[6,1]},{pills:{'hau-ky':7},extra:{rootFailures:{tho:2}}});
  const {player}=hero,practice=player.cultivation.initiation;
  for (let i=0;i<6;i++) {
    assert.equal(advancePreview(player,practiceAdvancePlan(player)).total,(70+i*5)/100);
    assert.equal(advanceFromPractice(hero,false,{roll:()=>.999}),'root-failed');
    assert.equal(practice.rootTiers.kim,6);
    practice.rootProgress.kim=player.cultivation.progress=1;
  }
  assert.equal(advanceFromPractice(hero,false,{roll:()=>.999}),'advanced');
  assert.deepEqual(practice.rootFailures,{tho:2});
  assert.equal(practice.alchemy.pills['hau-ky'],0);
});

test('Kho nhiệm vụ lưu và đọc lại cả hai loại tích lũy',async()=>{
  const {questRows,readQuests}=await import('../scripts/account-store.mjs');
  const rows=questRows({},{learned:true,element:'kim',rootFailures:{kim:2},foundationFailures:1});
  const practice=readQuests(rows.map(([map,objective])=>({map,objective})))['tu-luyen'];
  assert.equal(practice.foundationFailures,1);
  assert.deepEqual(practice.rootFailures,{kim:2});
});

test('Lên tầng bất kỳ Linh căn nào cũng không làm tụt chỉ số nào', () => {
  const ids = ['kim', 'moc', 'thuy', 'hoa', 'tho'];
  const keys = ['maxHp', 'maxQi', 'maxStamina', 'attack', 'defense'];
  for (const raised of ids) {
    for (let level = 1; level < 9; level++) {
      // Căn được nâng vượt qua các căn khác cùng tầng hoặc cao hơn một tầng.
      const roots = Object.fromEntries(ids.map(id => [id, [id === raised ? level : Math.min(9, level + (id < raised ? 1 : 0)), 1]]));
      const before = cultivationBaseStats(cultivator(roots).player);
      roots[raised] = [level + 1, 0];
      const after = cultivationBaseStats(cultivator(roots).player);
      for (const key of keys) assert.ok(after[key] >= before[key], `${raised} ${level}→${level + 1} ${key}`);
    }
  }
  // Tu vi trong tầng không đổi chỉ số, nên vận công không làm chỉ số nhảy lên xuống.
  const a = cultivationBaseStats(cultivator({kim:[5, .2], tho:[5, .9]}).player);
  const b = cultivationBaseStats(cultivator({kim:[5, .95], tho:[5, .1]}).player);
  assert.deepEqual(a, b);
});
