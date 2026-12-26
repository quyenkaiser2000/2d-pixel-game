import test from 'node:test';
import assert from 'node:assert/strict';
import {createPlayer, playerStats, refreshPlayerStats} from '../src/characters/player.js';
import {restorePlayer, snapshotPlayer} from '../src/characters/player-save.js';
import {cultivationTiers, falseCoreTier, foundationTier, foundationTiers} from '../src/characters/cultivation-tiers.js';
import {advanceFromPractice, advanceOdds, advancePreview, barSeconds, canPracticeAdvance, cultivationBars, practiceAdvancePlan, practiceCultivation, selectCultivationElement} from '../src/characters/intro-cultivation.js';
import {brewPill, getPillRecipe, pillCount} from '../src/characters/alchemy.js';
import {carvePattern, daoGrade, daoPatterns, fusionOf, fusionPills, fusionStages, foundationStage, heartTrial, pendingPatterns, winHeartTrial} from '../src/characters/dao-co.js';
import {fusionQuote, settleFusion, startFusion} from '../src/characters/dao-fusion.js';
import {foundationComparison} from '../src/characters/dao-preview.js';
import {awakenConvergence} from '../src/characters/spirit-roots.js';
import {milestoneLevels, milestones, realmLevel, realmLevelOf} from '../src/characters/realm.js';
import {claimRetreat, settleRetreat, leavePool, remaining} from '../src/characters/offline-retreat.js';
import {retreatBar, retreatSummary, spanText} from '../src/ui/phase-two.js';
import {applyPlayAction} from '../scripts/play-session.mjs';
import {canCultivateTier} from '../src/quests/chapter-one.js';
import {calculateCombatPower, calculateHitDamage} from '../src/skills/combat-stats.js';
import {totalCombatPower} from '../src/characters/character-power.js';
import {questRows, readQuests} from '../scripts/account-store.mjs';
import {settleTower} from '../scripts/tower-store.mjs';
import {createShadowTrial, heartForce} from '../src/tower/shadow.js';
import {spiritRootModifiers} from '../src/characters/spirit-root-passives.js';

const all = ['kim', 'moc', 'thuy', 'hoa', 'tho'];

// Nhân vật Trúc Cơ với các hành đã nhập trọn.
function foundation(level = 1, rootIds = ['kim'], initiation = {}) {
  const {player} = restorePlayer({tier:foundationTiers[level - 1].id, spiritRoots:{awakened:true, rootIds, primaryId:rootIds[0]},
    cultivation:{initiation:{learned:true, practiced:true, element:'dao-co', ...initiation}}});
  return {player, hero:{player, hp:player.stats.maxHp, qi:player.stats.maxQi, stamina:player.stats.maxStamina}};
}
const stock = (player, fragments, pills) => {
  player.cultivation.initiation.rootFragments = fragments;
  Object.assign(player.cultivation.initiation.alchemy.pills, pills);
};
const fuse = (player, id) => {
  const {fragments, pills} = fusionStages[foundationStage(player.tier)];
  stock(player, fragments, {[fusionPills[id]]:pills});
  assert.equal(startFusion(player, id), true);
};
// Vận công cho tới khi thanh đang chọn đầy, trả về số giờ.
function practiceFull(player) {
  let seconds = 0;
  while (player.cultivation.progress < 1) {
    assert.ok(practiceCultivation(player, 60, true));
    seconds += 60;
  }
  return seconds / 3600;
}

test('Trúc Cơ có 9 tầng, Đại Viên Mãn rồi Giả Đan, bậc sau luôn mạnh hơn bậc trước', () => {
  assert.deepEqual(foundationTiers.map(({label}) => label), [...Array.from({length:9}, (_, i) => `Trúc Cơ tầng ${i + 1}`), 'Trúc Cơ Đại Viên Mãn', 'Giả Đan']);
  assert.equal(cultivationTiers.at(-1), falseCoreTier);
  assert.equal(realmLevel(foundationTier), 11);
  assert.equal(realmLevel(falseCoreTier), 21);
  for (const tier of cultivationTiers.slice(10)) assert.equal(realmLevelOf(tier.label), realmLevel(tier));
  assert.equal(milestones.length, 22);
  assert.ok(milestoneLevels.every(level => milestones[level]));
  for (let i = 1; i < foundationTiers.length; i++) {
    for (const key of ['maxHp', 'maxQi', 'maxStamina', 'attack', 'defense']) assert.ok(foundationTiers[i].stats[key] > foundationTiers[i - 1].stats[key], key);
  }
});

test('Trúc Cơ mỗi kỳ một mức giờ, mở mấy hành cũng như nhau', () => {
  for (const [level, hours] of [[1, 2], [2, 2], [3, 2], [4, 3], [6, 3], [7, 4], [9, 4], [10, 6]]) for (const roots of [['kim'], all]) {
    const {player} = foundation(level, roots);
    assert.equal(barSeconds(player), hours * 3600);
    assert.equal(practiceFull(player), hours);
  }
});

test('Lên từ tầng 1 tới Giả Đan: đủ đan, đủ Tu vi, thắng Tâm Ma ở ba cửa ải', () => {
  const {player, hero} = foundation(1);
  const visited = [];
  while (player.tier !== falseCoreTier) {
    const plan = practiceAdvancePlan(player);
    assert.equal(plan.kind, 'layer');
    assert.equal(advanceFromPractice(hero, true, {roll:() => 0}), false);
    player.cultivation.progress = 1;
    player.cultivation.initiation.rootProgress['dao-co'] = 1;
    assert.equal(canPracticeAdvance(player), false);
    player.cultivation.initiation.alchemy.pills[plan.pill.id] = plan.cost;
    if (plan.heart) {
      assert.equal(canPracticeAdvance(player), false);
      assert.equal(winHeartTrial(player, plan.heart + 1), false);
      assert.equal(winHeartTrial(player, plan.heart), true);
      visited.push(plan.heart);
    }
    if (plan.falseCore) assert.equal(advanceFromPractice(hero, false, {roll:() => 0}), false);
    assert.equal(advanceFromPractice(hero, true, {roll:() => 0}), 'advanced');
    assert.equal(pillCount(player, plan.pill.id), 0);
    assert.deepEqual(player.stats, playerStats(player));
  }
  assert.deepEqual(visited, [4, 7, 11]);
  assert.equal(practiceAdvancePlan(player), undefined);
  assert.equal(canCultivateTier(player), false);
});

test('Mỗi kỳ Trúc Cơ tốn 1, 2 rồi 3 viên, bước qua kỳ mới là tốn nhất', () => {
  const costs = Array.from({length:10}, (_, index) => {
    const {pill, cost} = practiceAdvancePlan(foundation(index + 1).player);
    return [pill.id, cost];
  });
  assert.deepEqual(costs, [
    ...['ngung-nguyen-so', 'ngung-nguyen-trung', 'ngung-nguyen-hau'].flatMap(id => [[id, 1], [id, 2], [id, 3]]),
    ['ket-nguyen', 1]
  ]);
});

test('Tiến tầng thất bại còn 90% Tu vi, Giả Đan còn 80%, Hộ Mạch Đan giữ nguyên, lần sau +5%', () => {
  const small = foundation(1);
  const fill = ({player}, pills) => {
    player.cultivation.progress = player.cultivation.initiation.rootProgress['dao-co'] = 1;
    Object.assign(player.cultivation.initiation.alchemy.pills, pills);
  };
  fill(small, {'ngung-nguyen-so':4});
  const first = advancePreview(small.player, practiceAdvancePlan(small.player));
  assert.equal(advanceFromPractice(small.hero, false, {roll:() => .999}), 'layer-failed');
  assert.equal(small.player.cultivation.progress, .9);
  assert.equal(small.player.tier, foundationTier);
  assert.equal(advancePreview(small.player, practiceAdvancePlan(small.player)).total, Math.min(1, Number((first.total + .05).toFixed(12))));

  const last = foundation(10, ['kim'], {daoCo:{patterns:[], heart:11}});
  // Chưa có đan vẫn xem trước được tỷ lệ.
  assert.equal(advancePreview(last.player, practiceAdvancePlan(last.player)), undefined);
  assert.equal(advanceOdds(last.player, practiceAdvancePlan(last.player)).total, .5);
  fill(last, {'ket-nguyen':2, 'ho-mach':1});
  assert.equal(advanceFromPractice(last.hero, true, {roll:() => .999, protect:true}), 'layer-failed');
  assert.equal(last.player.cultivation.progress, 1);
  assert.equal(pillCount(last.player, 'ho-mach'), 0);
  assert.equal(advanceFromPractice(last.hero, true, {roll:() => .999}), 'layer-failed');
  assert.equal(last.player.cultivation.progress, .8);
});

test('Giá dung hợp tăng theo kỳ, mỗi hành dùng đan riêng và mỗi lần chỉ một hành', () => {
  for (const [level, fragments, pills, hours] of [[1, 4, 6, 4], [3, 4, 6, 4], [4, 5, 8, 5], [6, 5, 8, 5], [7, 6, 10, 6], [9, 6, 10, 6], [10, 8, 12, 8], [11, 8, 12, 8]]) {
    const {player} = foundation(level);
    const quote = fusionQuote(player, 'moc');
    assert.deepEqual([quote.cost.fragments, quote.cost.pills, quote.cost.hours], [fragments, pills, hours]);
    assert.equal(quote.ready, false);
    // Đan của hành khác không thay được.
    stock(player, fragments, {'binh-hoa':pills});
    assert.equal(startFusion(player, 'moc'), false);
    fuse(player, 'moc');
    assert.equal(player.cultivation.initiation.rootFragments, 0);
    assert.equal(pillCount(player, 'at-moc'), 0);
    assert.equal(practiceFull(player), hours);
  }
  assert.equal(new Set(Object.values(fusionPills)).size, 5);
  const {player} = foundation(1);
  fuse(player, 'moc');
  stock(player, 9, {'binh-hoa':9});
  assert.equal(startFusion(player, 'hoa'), false);
  assert.equal(startFusion(player, 'moc'), false);
});

test('Hành dung hợp mạnh dần theo thanh, đầy thì mạnh y như mở từ Luyện Khí', () => {
  for (const level of [1, 6, 11]) {
    const {player, hero} = foundation(level, ['kim']);
    let last = calculateCombatPower(player.stats);
    const born = foundation(level, all).player;
    for (const id of all.slice(1)) {
      fuse(player, id);
      refreshPlayerStats(hero);
      assert.equal(calculateCombatPower(player.stats), last);
      for (const share of [.25, .5, .75, 1]) {
        player.cultivation.progress = player.cultivation.initiation.rootProgress[id] = share;
        if (share === 1) assert.equal(settleFusion(player), id);
        refreshPlayerStats(hero);
        const power = calculateCombatPower(player.stats);
        assert.ok(power > last, `${id} ${share}`);
        last = power;
      }
    }
    assert.deepEqual(player.stats, born.stats);
    assert.deepEqual(player.spiritRoots.rootLayers, born.spiritRoots.rootLayers);
    assert.equal(daoGrade(player), 'Thiên phẩm');
    assert.equal(calculateHitDamage(1, 500, 50, {attackerRoots:player.spiritRoots, defenderRoots:born.spiritRoots, direct:true}),
      calculateHitDamage(1, 500, 50, {attackerRoots:born.spiritRoots, defenderRoots:player.spiritRoots, direct:true}));
  }
});

test('Đổi thanh giữ nguyên tiến độ, dung hợp xong quay lại thanh Đạo Cơ', () => {
  const {player} = foundation(2);
  assert.ok(practiceCultivation(player, 1800, true));
  fuse(player, 'thuy');
  assert.deepEqual(cultivationBars(player), ['dao-co', 'thuy']);
  assert.equal(player.cultivation.progress, 0);
  practiceCultivation(player, 3600, true);
  assert.ok(selectCultivationElement(player, 'dao-co'));
  assert.ok(Math.abs(player.cultivation.progress - .25) < 1e-9);
  assert.ok(selectCultivationElement(player, 'thuy'));
  assert.ok(Math.abs(player.cultivation.progress - .25) < 1e-9);
  practiceFull(player);
  assert.equal(settleFusion(player), 'thuy');
  assert.equal(fusionOf(player), undefined);
  assert.equal(player.cultivation.initiation.element, 'dao-co');
  assert.ok(Math.abs(player.cultivation.progress - .25) < 1e-9);
  assert.equal(selectCultivationElement(player, 'thuy'), false);
});

test('Giả Đan không còn thanh Đạo Cơ nhưng vẫn dung hợp được hành còn thiếu', () => {
  const {player} = foundation(11);
  assert.equal(canCultivateTier(player), false);
  fuse(player, 'hoa');
  assert.equal(canCultivateTier(player), true);
  assert.deepEqual(cultivationBars(player), ['hoa']);
  assert.equal(practiceFull(player), 8);
  assert.equal(settleFusion(player), 'hoa');
  assert.equal(canCultivateTier(player), false);
});

test('Ngũ Hành Quy Nguyên chỉ thức tỉnh khi cả năm hành đã nhập trọn', () => {
  const {player} = foundation(1, all.slice(0, 4));
  fuse(player, 'tho');
  assert.equal(awakenConvergence(player), false);
  player.cultivation.initiation.rootProgress.tho = 1;
  settleFusion(player);
  assert.ok(awakenConvergence(player));
});

test('Đạo Văn: mỗi tầng một đường, mốc 3-6-9 có nội tại, khắc lại tốn Mảnh và Linh thạch', () => {
  const {player, hero} = foundation(9, ['kim'], {rootFragments:1});
  assert.equal(pendingPatterns(player), 9);
  const plain = {...player.stats};
  for (let i = 0; i < 9; i++) assert.ok(carvePattern(player, 'cong'));
  assert.equal(carvePattern(player, 'cong'), false);
  refreshPlayerStats(hero);
  assert.ok(Math.abs(player.stats.attack / plain.attack - 1.135) < .01);
  assert.equal(player.stats.maxHp, plain.maxHp);
  assert.equal(player.spiritRoots.daoModifiers.damage, daoPatterns[0].tiers[2]);
  const hit = roots => calculateHitDamage(1, 1000, 50, {attackerRoots:roots, direct:true});
  assert.ok(hit(player.spiritRoots) > hit(foundation(9).player.spiritRoots) * 1.09);

  assert.equal(carvePattern(player, 'thu', 0), false);
  player.currency.linhThach = 60;
  assert.equal(carvePattern(player, 'cong', 0), false);
  assert.ok(carvePattern(player, 'thu', 0));
  assert.deepEqual([player.currency.linhThach, player.cultivation.initiation.rootFragments], [0, 0]);
  assert.equal(player.spiritRoots.daoModifiers.damage, daoPatterns[0].tiers[1]);
  assert.equal(carvePattern(player, 'la', 1), false);
});

test('Lực chiến tính cả nội tại Công Văn và Thủ Văn, đúng bằng phần sát thương thật', () => {
  const power = (id, count) => {
    const {player, hero} = foundation(9);
    for (let i = 0; i < count; i++) assert.ok(carvePattern(player, id));
    refreshPlayerStats(hero);
    return {full:totalCombatPower(player), bare:calculateCombatPower(player.stats), player};
  };
  for (const id of ['cong', 'thu']) for (const count of [0, 2, 3, 6, 9]) {
    const {full, bare} = power(id, count);
    if (count < 3) assert.equal(full, bare, `${id} ${count}`);
    else assert.ok(full > bare, `${id} ${count}`);
  }
  // Nội tại đổi phần công hoặc phần thủ đúng theo hệ số dùng khi đánh thật.
  const {full, player:{stats, spiritRoots}} = power('cong', 9);
  const {damage} = spiritRoots.daoModifiers;
  assert.ok(Math.abs(full - calculateCombatPower({...stats, attack:stats.attack * (1 + damage)})) <= 1);
  const guard = power('thu', 9), {reduction} = guard.player.spiritRoots.daoModifiers;
  assert.ok(Math.abs(guard.full - calculateCombatPower({...guard.player.stats, maxHp:guard.player.stats.maxHp / (1 - reduction)})) <= 1);
  // Thức tỉnh Ngũ Hành Hội Tụ ở Trúc Cơ tăng chỉ số ngay khi tính lại.
  const {player, hero} = foundation(2, all), before = totalCombatPower(player);
  assert.ok(awakenConvergence(player));
  refreshPlayerStats(hero);
  assert.ok(totalCombatPower(player) > before * 1.05);
});

test('Linh Văn: hồi Chân khí nhanh hơn và hồi Máu đều khi giao tranh, cộng với thiên phú Mộc', () => {
  const rates = [['kim'], ['moc']].map(roots => [0, 3, 6, 9].map(count => {
    const {player, hero} = foundation(9, roots);
    for (let i = 0; i < count; i++) assert.ok(carvePattern(player, 'linh'));
    refreshPlayerStats(hero);
    return spiritRootModifiers(player.spiritRoots).combatHealingRate;
  }));
  assert.deepEqual(rates[0], [0, .003, .006, .009]);
  assert.ok(rates[1].every((rate, i) => rate - rates[0][i] > .005 - 1e-9));
});

test('Đạo Cơ, thanh dung hợp và Đạo Văn còn nguyên sau khi lưu vào cơ sở dữ liệu', () => {
  const {player} = foundation(5, ['kim', 'moc'], {daoCo:{patterns:['cong', 'linh', 'thu'], heart:4, failures:2}});
  practiceCultivation(player, 720, true);
  fuse(player, 'tho');
  practiceCultivation(player, 1800, true);
  const saved = JSON.parse(JSON.stringify(snapshotPlayer(player)));
  const rows = questRows(player.journeys, player.cultivation.initiation).map(([map, objective]) => ({map, objective}));
  const quests = readQuests(rows);
  const again = restorePlayer({...saved, journeys:quests, cultivation:{...saved.cultivation, initiation:{...saved.cultivation.initiation, ...quests.initiation}}}).player;
  assert.deepEqual(again.cultivation.initiation.daoCo, player.cultivation.initiation.daoCo);
  assert.deepEqual(again.cultivation.initiation.rootProgress, player.cultivation.initiation.rootProgress);
  assert.equal(again.cultivation.initiation.element, 'tho');
  assert.equal(again.cultivation.progress, player.cultivation.progress);
  assert.deepEqual(again.stats, playerStats(player));
});

test('Bản lưu Trúc Cơ tầng 1 cũ vào được luật mới, không mất chỉ số', () => {
  const {player} = restorePlayer({tier:'truc-co-1', spiritRoots:{awakened:true, rootIds:['kim', 'thuy'], primaryId:'kim'},
    cultivation:{progress:0, initiation:{learned:true, practiced:true, element:'kim', rootTiers:{kim:9, thuy:9}, rootProgress:{kim:0, thuy:0}}}});
  assert.equal(player.cultivation.initiation.element, 'dao-co');
  assert.deepEqual(player.cultivation.initiation.rootProgress, {'dao-co':0});
  assert.equal(practiceAdvancePlan(player).next.level, 2);
  assert.deepEqual(player.stats, foundation(1, ['kim', 'thuy']).player.stats);
});

test('Đan Trúc Cơ chỉ luyện được khi đã Trúc Cơ', () => {
  const pills = ['ngung-nguyen-so', 'ngung-nguyen-trung', 'ngung-nguyen-hau', 'ket-nguyen', ...Object.values(fusionPills)];
  for (const id of pills) {
    const costs = getPillRecipe(id).costs;
    const low = createPlayer(cultivationTiers[8], {savedSpiritRoots:{awakened:true, rootIds:['kim']}});
    low.cultivation.initiation.learned = true;
    Object.assign(low.cultivation.initiation.alchemy.materials, costs);
    assert.equal(brewPill(low, id, () => 0), false);
    const {player} = foundation(1);
    Object.assign(player.cultivation.initiation.alchemy.materials, costs);
    assert.equal(brewPill(player, id, () => 0).success, true);
  }
});

test('Thoát game khi đang dung hợp: 60 phút mỗi ngày cộng vào đúng thanh', () => {
  const {player} = foundation(1);
  fuse(player, 'moc');
  const start = Date.UTC(2026, 11, 20, 2);
  leavePool(player, start);
  settleRetreat(player, start + 5 * 3600000);
  assert.ok(Math.abs(player.cultivation.initiation.rootProgress.moc - .25) < 1e-6);
  assert.equal(player.cultivation.initiation.rootProgress['dao-co'], 0);
});

test('Bảng Tu luyện offline ghi đúng phần nhận: Đạo Cơ 20%, 60 phút, lên 70%', () => {
  const {player} = foundation(1);
  player.cultivation.progress = player.cultivation.initiation.rootProgress['dao-co'] = .2;
  const start = Date.UTC(2026, 11, 20, 2);
  leavePool(player, start);
  const report = claimRetreat(player, start + 5 * 3600000);
  assert.deepEqual([report.ms, report.element, report.from], [3600000, 'dao-co', .2]);
  assert.ok(Math.abs(report.to - .7) < 1e-9);
  assert.equal(report.to, player.cultivation.progress);
  assert.equal(retreatBar(player, report.element), player.tier.label);
  assert.equal(claimRetreat(player, start + 6 * 3600000), undefined);
});

test('Bảng tu offline luôn có, kể cả hết giờ: nói rõ vắng bao lâu, tính bao lâu, từ bao nhiêu lên bao nhiêu', () => {
  const {player} = foundation(4);
  const start = Date.UTC(2026, 11, 20, 2), hour = 3600000;
  const set = value => { player.cultivation.progress = player.cultivation.initiation.rootProgress['dao-co'] = value; };
  set(.2223);
  // Lần đầu trong ngày: vắng 5 giờ, chỉ tính 60 phút.
  leavePool(player, start);
  const first = claimRetreat(player, start + 5 * hour);
  assert.deepEqual([first.ms, first.away, first.stop], [hour, 5 * hour, 'quota']);
  let view = retreatSummary(player, first, remaining(player, start + 5 * hour));
  assert.equal(view.title, 'Tu offline đã nhận');
  assert.equal(view.gain, '+33,33% tu vi');
  assert.equal(view.change, '22,23% → 55,56%');
  assert.deepEqual(view.rows.slice(0, 2), [['Vắng mặt', '5 giờ'], ['Được tính', '1 giờ']]);
  assert.equal(view.today, 'Hôm nay đã dùng hết 60 phút tu offline. Đặt lại lúc 0 giờ.');
  // Lần sau cùng ngày: không còn phút nào nhưng vẫn phải có bảng.
  leavePool(player, start + 6 * hour);
  const spent = claimRetreat(player, start + 8 * hour);
  assert.deepEqual([spent.ms, spent.away, spent.stop, spent.from === spent.to], [0, 2 * hour, 'quota', true]);
  view = retreatSummary(player, spent, remaining(player, start + 8 * hour));
  assert.equal(view.title, 'Hết giờ tu offline');
  assert.equal(view.gain, '+0% tu vi');
  assert.equal(view.change, '55,56% → 55,56%');
  assert.equal(view.today, 'Hôm nay đã dùng hết 60 phút tu offline nên lần này không được tính. Đặt lại lúc 0 giờ.');
  // Còn giờ và về sớm: tính đủ, báo còn bao nhiêu phút.
  const next = start + 24 * hour;
  set(.1);
  leavePool(player, next);
  const short = claimRetreat(player, next + 12 * 60000 + 30000);
  assert.equal(short.stop, undefined);
  view = retreatSummary(player, short, remaining(player, next + 12 * 60000 + 30000));
  assert.equal(view.reason, '');
  assert.equal(view.today, 'Hôm nay đã dùng 12 phút 30 giây, còn 47 phút 30 giây tu offline.');
  // Đầy giữa chừng.
  set(.9);
  leavePool(player, next + hour);
  assert.equal(claimRetreat(player, next + 3 * hour).stop, 'full');
  assert.deepEqual([spanText(0), spanText(59000), spanText(3661000), spanText(120000)], ['0 giây', '59 giây', '1 giờ 1 phút', '2 phút']);
});

test('Máy chủ gửi cả lần tu offline nhận được 0 để màn hình báo', () => {
  const {player} = foundation(4), start = Date.UTC(2026, 11, 20, 2);
  player.cultivation.progress = player.cultivation.initiation.rootProgress['dao-co'] = .5;
  leavePool(player, start);
  player.journeys.realm.retreat.used = 3600000;
  const {view} = applyPlayAction(undefined, {progress:snapshotPlayer(player, {map:'tieu-vu', x:640, y:450})},
    {action:'claim', now:start + 3600000, tab:'t', hash:'h'});
  assert.deepEqual([view.offline.ms, view.offline.away, view.offline.stop, view.offlineRemaining], [0, 3600000, 'quota', 0]);
});

test('Dung hợp xong lúc offline: bảng ghi thanh dung hợp, không lấy số của thanh Đạo Cơ', () => {
  const {player} = foundation(1);
  fuse(player, 'moc');
  const {initiation} = player.cultivation, start = Date.UTC(2026, 11, 20, 2);
  player.cultivation.progress = initiation.rootProgress.moc = .9;
  initiation.rootProgress['dao-co'] = .35;
  leavePool(player, start);
  const {view} = applyPlayAction(undefined, {progress:snapshotPlayer(player, {map:'tieu-vu', x:640, y:450})},
    {action:'claim', now:start + 5 * 3600000, tab:'t', hash:'h'});
  assert.deepEqual([view.fused, view.element, view.progress], ['moc', 'dao-co', .35]);
  assert.deepEqual([view.offline.element, view.offline.from, view.offline.to], ['moc', .9, 1]);
  assert.equal(retreatBar(player, view.offline.element), 'Dung hợp hành Mộc');
  assert.equal(retreatBar({tier:{realmId:'luyen-khi'}}, 'kim'), 'Linh căn Kim');
});

test('So sánh trước khi lên Trúc Cơ cho thấy đủ năm hành mạnh hơn hẳn', () => {
  const {player} = restorePlayer({tier:'luyen-khi-9', spiritRoots:{awakened:true, rootIds:['tho'], primaryId:'tho'}, cultivation:{initiation:{learned:true}}});
  const {now, full} = foundationComparison(player);
  assert.deepEqual([now.count, now.grade, full.count, full.grade], [1, 'Hạ phẩm', 5, 'Thiên phẩm']);
  assert.ok(full.power > now.power * 1.8);
});

test('Tâm Ma: bóng chỉ dùng bộ chiêu của người chơi, máy chủ chỉ mở đúng cửa ải', () => {
  const {player} = foundation(3);
  assert.deepEqual(heartTrial(player), {level:4, rank:1});
  assert.equal(heartTrial(foundation(2).player), undefined);
  assert.deepEqual(heartTrial(foundation(10).player), {level:11, rank:3});
  const duel = createShadowTrial(player, {rank:1, heart:true});
  assert.deepEqual(duel.twin.stats, player.stats);
  assert.equal(duel.shadow.arsenal().some(skill => skill?.id === 'kiem-vuc'), false);
  // Cùng một đòn: người chơi đánh đủ sức, Tâm Ma chỉ còn 65%, 60%, 55% ở ba cửa. Bóng Kiếm Vực vẫn đủ sức.
  const blow = (options, by) => {
    const {duel:hero, shadow} = (({shadow, ...hero}) => ({duel:hero, shadow}))(createShadowTrial(player, options));
    const [from, to] = by === 'shadow' ? [shadow, hero.hero] : [hero, shadow.hero], before = to.hp;
    from.battle.hit(from.battle.enemies[0].id, 400);
    return before - to.hp;
  };
  const full = blow({rank:1, heart:true}, 'hero');
  assert.ok(full > 50);
  assert.equal(blow({rank:1}, 'shadow'), full);
  heartForce.forEach((force, index) => {
    assert.ok(Math.abs(blow({rank:index + 1, heart:true}, 'shadow') - full * force) <= 1.5, `cửa ${index + 1}`);
  });
  const saved = {progress:snapshotPlayer(player), revision:3};
  const ask = command => settleTower(1, saved, command, 0).next().value;
  assert.equal(ask({type:'heart', rank:7}).ok, false);
  assert.equal(ask({type:'heart', rank:4}).ok, true);
  const won = ask({type:'heart-win', rank:4});
  assert.equal(won.daoCo.heart, 4);
  assert.equal(heartTrial(restorePlayer(won.progress).player), undefined);
});
