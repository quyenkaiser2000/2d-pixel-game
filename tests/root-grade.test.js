import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mkdtemp, readdir, readFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {elementCores} from '../src/characters/alchemy.js';
import {foundationTiers} from '../src/characters/cultivation-tiers.js';
import {daoGrade} from '../src/characters/dao-co.js';
import {playerStats} from '../src/characters/player.js';
import {restorePlayer, snapshotPlayer} from '../src/characters/player-save.js';
import {maxRootGrade, raiseRootGrade, rootGradeOf, rootGradeQuote, rootGrades, rootGradeSteps} from '../src/characters/root-grade.js';
import {spiritRootModifiers} from '../src/characters/spirit-root-passives.js';
import {calculateCombatPower, calculateHitDamage} from '../src/skills/combat-stats.js';
import {recipesFor} from '../src/ui/material-catalog.js';
import {rootGradeGain} from '../src/ui/root-contribution.js';
import {publicProfile} from '../scripts/accounts.mjs';
import {openAccountStore, questRows, readQuests} from '../scripts/account-store.mjs';
import {openPostgresAccountStore} from '../scripts/pg-account-store.mjs';
import {protectCultivation} from '../scripts/play-session.mjs';

let PGlite;
try { ({PGlite} = await import('@electric-sql/pglite')); } catch {}

const all = ['kim', 'moc', 'thuy', 'hoa', 'tho'];
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} khác ${expected}`);
const save = (level, rootIds = all, initiation = {}) => ({tier:foundationTiers[level - 1].id, spiritRoots:{awakened:true, rootIds, primaryId:rootIds[0]},
  cultivation:{initiation:{learned:true, practiced:true, element:'dao-co', ...initiation}}});
const hero = (...args) => restorePlayer(save(...args)).player;
const every = grade => Object.fromEntries(all.map(id => [id, {grade}]));
const rich = (player, fragments = 99, cores = 99) => {
  player.cultivation.initiation.rootFragments = fragments;
  for (const id of all) player.cultivation.initiation.alchemy.materials[elementCores[id]] = cores;
  return player;
};
const win = () => 0, lose = () => .9999;

test('Bậc Linh căn đi từ Hạ tới Thiên, mở dần theo kỳ Trúc Cơ, càng cao càng đắt và càng khó', () => {
  assert.deepEqual(rootGrades, ['Hạ', 'Trung', 'Thượng', 'Cực', 'Thiên']);
  assert.deepEqual(rootGradeSteps.map(({level}) => level), [1, 4, 7, 10]);
  for (let i = 1; i < rootGradeSteps.length; i++) {
    assert.ok(rootGradeSteps[i].cores > rootGradeSteps[i - 1].cores);
    assert.ok(rootGradeSteps[i].fragments > rootGradeSteps[i - 1].fragments);
    assert.ok(rootGradeSteps[i].chance < rootGradeSteps[i - 1].chance);
  }
  assert.ok(rootGradeSteps.every(({chance}) => chance < 1));
  const player = rich(hero(4));
  assert.equal(raiseRootGrade(player, 'kim', win), 'raised');
  assert.equal(raiseRootGrade(player, 'kim', win), 'raised');
  // Bậc Cực phải đợi tới tầng 7, thiếu tầng thì không mất gì.
  const before = structuredClone(player.cultivation.initiation);
  assert.equal(rootGradeQuote(player, 'kim').unlocked, false);
  assert.equal(raiseRootGrade(player, 'kim', win), false);
  assert.deepEqual(player.cultivation.initiation, before);
});

test('Nâng bậc tốn đúng Tinh cùng hành và Mảnh. Hỏng thì mất nguyên liệu, giữ bậc và lần sau dễ hơn', () => {
  const player = rich(hero(4, all, {rootGrades:{hoa:{grade:1}}}), 3, 20);
  const {alchemy} = player.cultivation.initiation;
  assert.equal(raiseRootGrade(player, 'hoa', lose), 'failed');
  assert.deepEqual(player.cultivation.initiation.rootGrades.hoa, {grade:1, failures:1});
  assert.equal(alchemy.materials['tinh-hoa'], 14);
  assert.equal(player.cultivation.initiation.rootFragments, 2);
  near(rootGradeQuote(player, 'hoa').chance, .75);
  // Roll .70 hỏng ở tỷ lệ gốc 65% nhưng thành ở lần đã được cộng.
  assert.equal(raiseRootGrade(player, 'hoa', () => .70), 'raised');
  assert.deepEqual(player.cultivation.initiation.rootGrades.hoa, {grade:2});
  assert.equal(alchemy.materials['tinh-hoa'], 8);
  for (const id of all.filter(id => id !== 'hoa')) assert.equal(alchemy.materials[elementCores[id]], 20, id);
});

test('Không nâng được ở Luyện Khí, hành chưa mở, hành đang dung hợp, thiếu nguyên liệu hoặc đã bậc Thiên', () => {
  const {player:young} = restorePlayer({tier:'luyen-khi-9', spiritRoots:{awakened:true, rootIds:all, primaryId:'kim'},
    cultivation:{initiation:{learned:true, practiced:true, element:'kim', rootGrades:every(4)}}});
  assert.equal(young.cultivation.initiation.rootGrades, undefined);
  assert.equal(raiseRootGrade(rich(young), 'kim', win), false);
  assert.equal(raiseRootGrade(rich(hero(10, ['kim'])), 'moc', win), false);
  const fusing = rich(hero(10, ['kim', 'moc'], {daoCo:{patterns:[], fusion:{id:'moc', stage:3}}, rootProgress:{moc:.5}}));
  assert.equal(raiseRootGrade(fusing, 'moc', win), false);
  assert.equal(raiseRootGrade(rich(hero(1), 0, 2), 'kim', win), false);
  assert.equal(raiseRootGrade(rich(hero(4, all, {rootGrades:{kim:{grade:1}}}), 0, 99), 'kim', win), false);
  const top = rich(hero(11, all, {rootGrades:every(4)}));
  assert.equal(rootGradeQuote(top, 'kim').step, undefined);
  assert.equal(raiseRootGrade(top, 'kim', win), false);
});

test('Bậc chỉ cộng cho chính hành đó, không bao giờ làm yếu đi và không đổi phẩm Đạo Cơ', () => {
  for (const rootIds of [['kim'], ['kim', 'hoa'], all]) for (let level = 1; level <= foundationTiers.length; level++) {
    let previous = hero(level, rootIds);
    const grade = daoGrade(previous);
    for (let step = 1; step <= maxRootGrade; step++) {
      const next = hero(level, rootIds, {rootGrades:{kim:{grade:step}}});
      for (const key of Object.keys(next.stats)) assert.ok(next.stats[key] >= previous.stats[key], `${level} ${key}`);
      assert.ok(calculateCombatPower(next.stats) > calculateCombatPower(previous.stats));
      assert.equal(daoGrade(next), grade);
      previous = next;
    }
  }
  const base = spiritRootModifiers(hero(10).spiritRoots), kim = spiritRootModifiers(hero(10, all, {rootGrades:{kim:{grade:4}}}).spiritRoots);
  near(kim.defensePierce / base.defensePierce, 1.1);
  for (const key of ['healingBonus', 'openingBonus', 'damageReduction', 'qiRecoveryBonus']) near(kim[key], base[key]);
});

test('Đủ năm hành Thiên mạnh thêm khoảng 34%, bốn hành Thiên nhỉnh hơn năm hành Hạ, ba hành Thiên thì thua', () => {
  const need = (from, foe) => foe.stats.maxHp / calculateHitDamage(100, from.stats.attack, foe.stats.defense,
    {attackerRoots:from.spiritRoots, defenderRoots:foe.spiritRoots, direct:true, opening:false});
  // Trên 1 là bên thứ nhất hạ đối thủ nhanh hơn.
  const edge = (a, b) => need(b, a) / need(a, b);
  const heaven = roots => publicProfile(save(11, roots, {rootGrades:every(4)}));
  const low = publicProfile(save(11)), high = heaven(all);
  assert.ok(high.power / low.power > 1.25 && high.power / low.power < 1.45, String(high.power / low.power));
  assert.ok(edge(high, low) > 1.5 && edge(high, low) < 1.9, String(edge(high, low)));
  // Thiếu hành nào cũng không bị bỏ quá xa, nhưng mở đủ năm hành luôn là tốt nhất.
  for (const missing of all) {
    const four = heaven(all.filter(id => id !== missing));
    assert.ok(edge(four, low) > .9 && edge(four, low) < 1.35, `${missing} ${edge(four, low)}`);
    assert.ok(edge(high, four) > 1.2, `${missing} ${edge(high, four)}`);
  }
  assert.ok(edge(heaven(all.slice(0, 3)), low) < 1);
});

test('Mỗi bậc cộng 10% phần riêng: một hành từ Hạ lên Trung ở Trúc Cơ 1 phải thấy rõ trên bảng', () => {
  const now = playerStats(hero(1)), kim = playerStats(hero(1, all, {rootGrades:{kim:{grade:1}}})), five = playerStats(hero(1, all, {rootGrades:every(1)}));
  assert.deepEqual([kim.attack - now.attack, kim.maxHp - now.maxHp], [6, 34]);
  assert.ok(five.attack / now.attack > 1.05 && five.maxHp / now.maxHp > 1.05);
});

test('Hành mở từ Luyện Khí và hành dung hợp ở Trúc Cơ nâng cùng giá, ra cùng chỉ số', () => {
  const early = rich(hero(10)), late = rich(hero(10, ['kim', 'moc', 'thuy', 'hoa', 'tho'], {daoCo:{patterns:[]}, rootTiers:{tho:9}}));
  assert.deepEqual(rootGradeQuote(early, 'tho'), rootGradeQuote(late, 'tho'));
  for (const player of [early, late]) for (let i = 0; i < maxRootGrade; i++) assert.equal(raiseRootGrade(player, 'tho', win), 'raised');
  assert.deepEqual(playerStats(early), playerStats(late));
});

test('Bảng báo trước đúng phần tăng thật sau khi nâng', () => {
  const player = rich(hero(7, all, {daoCo:{patterns:['cong', 'thu', 'linh']}, rootGrades:{moc:{grade:1}}}));
  const before = playerStats(player), gain = rootGradeGain(player, 'moc');
  assert.equal(raiseRootGrade(player, 'moc', win), 'raised');
  const after = playerStats(player);
  assert.equal(gain.power, calculateCombatPower(after) - calculateCombatPower(before));
  assert.ok(gain.text.includes(`+${after.maxHp - before.maxHp} Máu`), gain.text);
  assert.match(gain.talent, /Máu tối đa\/giây/);
});

test('Bản lưu giữ bậc qua hai kiểu ghi, bỏ giá trị lạ và trình duyệt không tự khai được', () => {
  const player = hero(10, ['kim', 'moc', 'hoa'], {rootGrades:{kim:{grade:3, failures:2}, moc:{grade:99, failures:3}, tho:{grade:4}, hoa:{grade:-1}, la:{grade:2}}});
  const kept = {kim:{grade:3, failures:2}, moc:{grade:4}};
  assert.deepEqual(player.cultivation.initiation.rootGrades, kept);
  const snapshot = JSON.parse(JSON.stringify(snapshotPlayer(player)));
  assert.deepEqual(restorePlayer(snapshot).player.cultivation.initiation.rootGrades, kept);
  const rows = questRows(snapshot.journeys, snapshot.cultivation.initiation, snapshot.spiritRoots).map(([map, objective]) => ({map, objective}));
  assert.deepEqual(readQuests(rows)['tu-luyen'].rootGrades, kept);
  const claim = structuredClone(snapshot);
  claim.cultivation.initiation.rootGrades = every(4);
  assert.deepEqual(protectCultivation(snapshot, claim).cultivation.initiation.rootGrades, kept);
  assert.equal(protectCultivation(undefined, claim).cultivation.initiation.rootGrades, undefined);
  // Bậc không lọt vào hồ sơ Linh căn được lưu.
  assert.equal('rootGrades' in snapshot.spiritRoots, false);
});

test('Sổ nguyên liệu chỉ ra Tinh và Mảnh dùng để nâng bậc', () => {
  const rows = recipesFor(hero(4, ['kim', 'moc'], {rootGrades:{kim:{grade:1}, moc:{grade:4}}})).filter(({page}) => page === 'spirit-roots');
  assert.deepEqual(rows.map(({id, name, costs, min}) => ({id, name, costs, min})),
    [{id:'kim', name:'Linh căn Kim lên bậc Thượng', costs:{'alchemy:tinh-kim':6, 'root-fragment':1}, min:14}]);
});

test('Chữ trên bảng Linh căn không gọi bậc là phẩm, để không lẫn với phẩm Đạo Cơ', () => {
  const panel = readFileSync(new URL('../src/ui/spirit-roots-panel.js', import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '');
  assert.doesNotMatch(panel, /phẩm/);
  assert.match(panel, /Linh Căn · \$\{root\.name\}/);
});

// Đi qua kho thật: nâng hỏng, nâng được, tự lưu từ trình duyệt rồi đọc lại.
async function roundTrip(store, t) {
  const now = Date.UTC(2026, 11, 20, 3), hash = 'c'.repeat(64), tab = 'd'.repeat(36), pool = {map:'tieu-vu', x:400, y:400};
  t.mock.method(Date, 'now', () => now);
  const account = await store.openSession('bac_linh_can', {salt:'s', passwordHash:'h'}, hash, now + 30 * 86_400_000);
  const practice = async () => (await store.publicAccount(account)).progress.journeys['tu-luyen'];
  const play = async (action, details = {}) => {
    const result = await store.play(hash, tab, action, undefined, {live:pool, ...details});
    assert.equal(result.status, 200, action);
    return result;
  };
  const start = {...save(4, ['kim', 'moc'], {rootFragments:1, alchemy:{materials:{'tinh-kim':9, 'tinh-moc':2}}}), location:pool, skills:{learned:['kiem-khi'], slots:['kiem-khi']}};
  assert.equal((await store.save(hash, 0, start, undefined, {trusted:true})).status, 200);
  await play('claim');
  const dice = t.mock.method(Math, 'random', () => .99);
  const short = await play('raise-root', {element:'moc'});
  assert.deepEqual([short.view.changed, short.view.raised], [false, undefined]);
  assert.match(short.view.reason, /Tinh cùng hành/);
  const failed = await play('raise-root', {element:'kim'});
  assert.equal(failed.view.raised, 'failed');
  assert.match(failed.view.reason, /\+10% tỷ lệ/);
  assert.deepEqual(failed.view.rootGrades, {kim:{grade:0, failures:1}});
  dice.mock.mockImplementation(() => 0);
  const raised = await play('raise-root', {element:'kim'});
  assert.equal(raised.view.raised, 'raised');
  assert.equal(raised.view.alchemy.materials['tinh-kim'], 3);
  assert.deepEqual((await practice()).rootGrades, {kim:{grade:1}});
  const before = (await store.publicAccount(account)).progress, claim = structuredClone(before);
  claim.cultivation.initiation = {learned:true, element:'dao-co', rootGrades:every(4)};
  assert.equal((await store.save(hash, raised.revision, claim, tab)).status, 200);
  assert.deepEqual((await practice()).rootGrades, {kim:{grade:1}});
  assert.equal(publicProfile((await store.publicAccount(account)).progress).spiritRoots.rootGrades.kim, 1);
}

test('SQLite: nâng bậc do máy chủ quay, lưu lại đúng', async t => {
  const folder = await mkdtemp(join(tmpdir(), 'bac-linh-can-'));
  t.after(() => rm(folder, {recursive:true, force:true}));
  const store = await openAccountStore(join(folder, 'game.sqlite'));
  t.after(() => store.close());
  await roundTrip(store, t);
});

test('Postgres: nâng bậc giống SQLite', {skip:!PGlite && 'pglite chưa cài'}, async t => {
  const pg = new PGlite();
  t.after(() => pg.close());
  await pg.exec('create role anon; create role authenticated;');
  const migrations = new URL('../supabase/migrations/', import.meta.url);
  for (const file of (await readdir(migrations)).filter(name => name.endsWith('.sql')).sort()) {
    await pg.exec(await readFile(new URL(file, migrations), 'utf8'));
  }
  const query = db => async (sql, params) => (await db.query(sql, params)).rows;
  await roundTrip(openPostgresAccountStore({query:query(pg), transaction:fn => pg.transaction(tx => fn(query(tx)))}), t);
});
