import assert from 'node:assert/strict';
import test from 'node:test';
import {mkdtemp, readdir, readFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openAccountStore} from '../scripts/account-store.mjs';
import {openPostgresAccountStore} from '../scripts/pg-account-store.mjs';
import {guardProgress} from '../scripts/progress-guard.mjs';
import {snowCanWalk} from '../scripts/pve-wolf.mjs';
import {restorePlayer, snapshotPlayer} from '../src/characters/player-save.js';
import {brewOdds, brewPill, canBrewPill, commonRecipes, handOverPill, pillCount, pillRecipes, questPillOpen} from '../src/characters/alchemy.js';
import {marketItem} from '../src/characters/market.js';
import {canWalk as lakeCanWalk} from '../src/maps/lien-vu/layout.js';
import {createLakeStory} from '../src/maps/lien-vu/story.js';
import {huntCamps} from '../src/maps/regional-hunts.js';
import {chapterCamps, sealRuin, snowElite} from '../src/maps/snow-camp-layout.js';
import {createSnowStory} from '../src/maps/snow-story.js';
import {actTwoGifts, actTwoSteps, huntTasks, sceneEvents} from '../src/quests/act-two.js';
import {chapterDone, chapterHunt, chapterOneKey, chapterOneView, mainPath, recordChapterHunt, recordChapterOne, recordHuntFlag, rewardText} from '../src/quests/chapter-one.js';
import {recipesFor} from '../src/ui/material-catalog.js';

let PGlite;
try { ({PGlite} = await import('@electric-sql/pglite')); } catch {}

// Hồ sơ vừa làm xong mọi bước trước `step`.
export function storyProgress(step, {tier = 'luyen-khi-4', flags = [], work = [], ...extra} = {}) {
  const at = mainPath.findIndex(entry => entry.step === step);
  assert.ok(at >= 0, step);
  const done = mainPath.slice(0, at).filter(entry => !entry.complete).map(entry => entry.event);
  return {tier, spiritRoots:{awakened:true, rootIds:['kim', 'moc'], primaryId:'kim'}, currency:{linhThach:50},
    cultivation:{progress:0, initiation:{learned:true, practiced:true, element:'kim', alchemy:{materials:{herb:3}}}},
    journeys:{'tong-mon':{sealed:true}, [chapterOneKey]:{flags:[...done, ...flags], work:['gate-errand/1', ...work]}}, ...extra};
}
const storyPlayer = (step, options) => restorePlayer(storyProgress(step, options)).player;
const stateOf = player => player.journeys[chapterOneKey];
const materialsOf = player => player.cultivation.initiation.alchemy.materials;

function walk(createStory, player) {
  const hero = {player, x:0, y:0, hp:100};
  const hud = Object.fromEntries(['journey', 'journeyZone', 'journeyObjective', 'journeySpeech', 'interactButton', 'interactLabel']
    .map(id => [id, {textContent:'', hidden:true}]));
  let saves = 0;
  hud.onChapterProgress = () => { saves++; };
  hud.openQuestDialogue = details => { hud.dialogue = details; return true; };
  const story = createStory(hero, hud);
  function goTo({x, y}) {
    Object.assign(hero, {x, y});
    story.update(0);
  }
  return {hero, hud, story, goTo, saves:() => saves,
    use(point) { goTo(point); story.interact(); return hud.journeySpeech.textContent; }};
}
const inForest = player => walk((hero, hud) => createSnowStory({snowLocation:() => 'Rừng Tuyết', chapterCamps}, hero, hud, {}, () => true), player);
const onLake = player => walk(createLakeStory, player);
const slay = (player, species, count) => Array.from({length:count}, () => recordChapterHunt(player, species)).at(-1);
const finish = (player, result) => result.finished.map(event => recordChapterOne(player, event));
const giveAlchemy = (player, materials) => Object.assign(materialsOf(player), materials);

test('Hồ sơ đã xong Hồi I tự nối sang Lệnh bài dưới tuyết, kể cả khi đã lên Trúc Cơ', () => {
  for (const tier of ['luyen-khi-4', 'luyen-khi-9', 'truc-co-3']) {
    const view = chapterOneView(storyPlayer('snow-token', {tier}));
    assert.equal(view.step, 'snow-token', tier);
    assert.equal(view.main, true);
    assert.equal(view.targetMap, 'rung-tuyet');
  }
  assert.equal(chapterOneView(storyPlayer('snow-token', {tier:'luyen-khi-3'})).step, 'cultivate-4');
});

test('Hồi II chỉ gồm săn yêu thú, luyện đan và các trận riêng: không bước nào thiếu cách làm', () => {
  for (const {step, event, pill, objective} of Object.values(actTwoSteps)) {
    assert.ok(sceneEvents.includes(event) || huntTasks[step] || pill, step);
    assert.ok(objective.length > 40, step);
    assert.ok(Object.keys(actTwoGifts[event]).length, event);
  }
  // Mỗi loài phải săn đều có bầy trên đúng bản đồ, đủ con hoặc sẽ mọc lại.
  const maps = {'lake-posts':'lien-vu', 'lake-channel':'lien-vu', 'snow-silver':'rung-tuyet', 'seal-layers':'rung-tuyet'};
  for (const [task, {list}] of Object.entries(huntTasks)) for (const {species, name, count} of list) {
    const camp = huntCamps.get(maps[task]).find(({id}) => id === species);
    assert.ok(camp, species);
    assert.equal(camp.name, name);
    assert.ok(count >= 1 && count <= 6, species);
  }
});

test('Rừng Tuyết: tới gốc tùng thì gặp Tuyết Lang Vương, nhận trận riêng chứ chưa ghi bước', () => {
  const player = storyPlayer('snow-token');
  const {story, hud, use} = inForest(player);
  const scenes = [];
  hud.enterStory = scene => scenes.push(scene);
  const mark = story.chapterDestination('snow-token');
  assert.ok(snowCanWalk(mark.x, mark.y));
  use(mark);
  assert.match(hud.dialogue.reward, /Lệnh Bài Khuyết · \+12 Linh thạch/);
  hud.dialogue.onConfirm();
  assert.deepEqual(scenes, ['wolf-king']);
  assert.equal(chapterOneView(player).step, 'snow-token');
});

test('Nét khắc ở góc bài: cần Giải Hàn Đan, giao đúng một viên', () => {
  const player = storyPlayer('sect-unseal'), recipe = pillRecipes.find(({id}) => id === 'giai-han');
  assert.equal(chapterOneView(player).step, 'sect-unseal');
  assert.equal(questPillOpen(player, recipe), true);
  assert.equal(recordChapterOne(player, 'unseal').changed, false);
  giveAlchemy(player, {herb:6, 'bang-tam':4});
  assert.equal(canBrewPill(player, 'giai-han'), true);
  assert.equal(brewOdds(player, 'giai-han').burst, 0);
  assert.ok(brewOdds(player, 'giai-han').success < 1);
  const failed = brewPill(player, 'giai-han', () => .999);
  assert.equal(failed.success, false);
  giveAlchemy(player, {herb:6, 'bang-tam':4});
  assert.equal(brewPill(player, 'giai-han', () => 0).count, 1);
  assert.equal(pillCount(player, 'giai-han'), 1);
  // Đã có đan thì không luyện thêm.
  assert.equal(canBrewPill(player, 'giai-han'), false);
  assert.equal(recordChapterOne(player, 'unseal').changed, true);
  assert.equal(pillCount(player, 'giai-han'), 0);
  assert.equal(handOverPill(player, 'giai-han'), false);
  assert.equal(questPillOpen(player, recipe), false);
  assert.equal(canBrewPill(player, 'giai-han'), false);
  assert.equal(chapterOneView(player).step, 'cultivate-5');
});

test('Đan nhiệm vụ không bán, không tính vào nghề, chỉ hiện trong sổ khi đang cần', () => {
  assert.ok(!commonRecipes.some(({id}) => id === 'giai-han'));
  assert.equal(marketItem('pill:giai-han'), undefined);
  const listed = player => recipesFor(player).some(({id}) => id === 'giai-han');
  assert.equal(listed(storyPlayer('snow-token')), false);
  assert.equal(listed(storyPlayer('sect-unseal')), true);
  assert.equal(listed(storyPlayer('lake-posts', {tier:'luyen-khi-5'})), false);
});

test('Cọc lũ mất dấu: hạ ba bầy theo thứ tự, đủ số thì tự xong', () => {
  const player = storyPlayer('lake-posts', {tier:'luyen-khi-5'});
  assert.equal(chapterOneView(storyPlayer('lake-posts')).step, 'cultivate-5');
  assert.match(chapterOneView(player).objective, /^Hạ Thủy Tức Oa .* · 0\/3\.$/);
  assert.equal(recordChapterHunt(player, 'lien-dam-yeu-ngu').changed, false);
  assert.equal(recordChapterOne(player, 'posts').changed, false);
  assert.match(slay(player, 'thuy-tuc-oa', 3).message, /Vụ Lân Ngư/);
  assert.equal(recordChapterHunt(player, 'thuy-tuc-oa').changed, false);
  assert.match(chapterOneView(player).objective, /^Hạ Vụ Lân Ngư .* · 0\/3\.$/);
  slay(player, 'vu-lan-ngu', 3);
  const last = slay(player, 'lien-dam-yeu-ngu', 1);
  assert.deepEqual(last.finished, ['posts']);
  assert.equal(finish(player, last)[0].changed, true);
  assert.equal(materialsOf(player).core, 2);
  assert.equal(materialsOf(player)['bang-tam'], 2);
  assert.equal(chapterOneView(player).step, 'lake-rescue');
});

test('Liên Vụ Đàm: dấu nhiệm vụ đi theo từng bầy, tin hạ quái từ máy chủ tính vào chuyến săn', () => {
  const player = storyPlayer('lake-posts', {tier:'luyen-khi-5'});
  const {story, goTo, use, hud, hero, saves} = onLake(player);
  const seen = [];
  for (const {species, name, count} of huntTasks['lake-posts'].list) {
    const mark = story.chapterDestination('lake-posts');
    assert.ok(lakeCanWalk(mark.x, mark.y), species);
    goTo(mark);
    assert.equal(story.markers().find(({main}) => main).label, `${name} · 0/${count}`);
    assert.equal(hud.interactButton.hidden, true);
    // Bầy đang phải hạ ở ngay quanh cọc.
    const camp = huntCamps.get('lien-vu').find(({id}) => id === species);
    assert.ok(camp.points.every(([x, y]) => Math.hypot(x - mark.x, y - mark.y) < 260), species);
    seen.push(`${mark.x},${mark.y}`);
    for (let i = 0; i < count; i++) story.defeat(species);
  }
  assert.equal(new Set(seen).size, 3);
  assert.equal(saves(), 7);
  story.update(0);
  assert.equal(chapterOneView(player).step, 'lake-rescue');
  assert.match(hud.journeySpeech.textContent, /Đã hoàn thành Cọc lũ mất dấu/);

  const scenes = [];
  hud.enterStory = scene => scenes.push(scene);
  use(story.chapterDestination('lake-rescue'));
  assert.doesNotMatch(hud.dialogue.objective, /hoặc/);
  hud.dialogue.onConfirm();
  assert.equal(chapterOneView(player).step, 'lake-rescue');
  assert.deepEqual(scenes, ['rescue']);
  hero.hp = 0;
  use(story.chapterDestination('lake-rescue'));
  assert.equal(hud.interactButton.hidden, true);
  story.dispose();
});

test('Mạc Tầm ngồi bên cọc tới khi được dìu qua bến, sau đó bãi rễ vẫn đánh lại được', () => {
  const rescued = storyPlayer('lake-escort', {tier:'luyen-khi-6'});
  const {story, use, hud} = onLake(rescued);
  const scenes = [];
  hud.enterStory = scene => scenes.push(scene);
  assert.deepEqual(story.scenery(), {roots:true, rescued:true, waiting:true});
  use(story.chapterDestination('lake-escort'));
  assert.equal(hud.dialogue.speaker, 'Mạc Tầm');
  hud.dialogue.onConfirm();
  assert.deepEqual(scenes, ['escort']);
  story.dispose();
  const after = onLake(storyPlayer('sect-ledger', {tier:'luyen-khi-6'}));
  assert.equal(after.story.scenery().waiting, false);
  after.use({x:1398, y:1268});
  assert.equal(after.hud.interactLabel.textContent, 'Lội vào bãi rễ');
  after.story.dispose();
});

test('Ba nhiệm vụ phụ: hái hoa sau khi hạ thú canh, dẹp ổ trùng, thu tàn phù', () => {
  const player = storyPlayer('lake-escort', {tier:'luyen-khi-6'});
  const forest = inForest(player);
  const {availableWork} = chapterOneView(player);
  for (const id of ['snow-silver', 'lake-channel']) assert.ok(availableWork.includes(id), id);
  assert.equal(recordChapterOne(player, 'snow-silver').changed, false);
  assert.deepEqual([forest.story.chapterDestination('snow-silver')].map(({x, y}) => [x, y]), [[snowElite.x, snowElite.y]]);
  forest.story.defeat(snowElite.id);
  assert.equal(chapterDone(player, 'snow-silver'), false);
  const flower = forest.story.chapterDestination('snow-silver');
  assert.ok(snowCanWalk(flower.x, flower.y));
  forest.goTo(flower);
  assert.equal(forest.hud.interactLabel.textContent, 'Hái Ngân Tuyết Hoa');
  forest.use(flower);
  assert.equal(chapterDone(player, 'snow-silver'), true);
  assert.equal(materialsOf(player)['tuyet-lien'], 3);

  finish(player, slay(player, 'thanh-dang-trung', 6));
  assert.equal(chapterDone(player, 'lake-channel'), true);

  const later = storyPlayer('sect-wind', {tier:'luyen-khi-6'}), ruin = inForest(later);
  assert.ok(chapterOneView(later).availableWork.includes('seal-layers'));
  const mark = ruin.story.chapterDestination('seal-layers');
  assert.deepEqual([mark.x, mark.y], [sealRuin.x, sealRuin.y]);
  assert.ok(snowCanWalk(mark.x, mark.y));
  for (let i = 0; i < 5; i++) ruin.story.defeat('phu-anh');
  assert.equal(chapterDone(later, 'seal-layers'), true);
  ruin.story.update(0);
  assert.match(ruin.hud.journeySpeech.textContent, /Hai lớp phù văn/);
});

test('Máy chủ kiểm từng con trong chuyến săn, giữ kết quả cảnh riêng và không nhận nguyên liệu tự khai', () => {
  const claim = (player, flags, extra = {}) => {
    const before = snapshotPlayer(player), saved = before.journeys[chapterOneKey];
    return guardProgress(before, {...before, ...extra, journeys:{...before.journeys, [chapterOneKey]:{...saved, flags:[...saved.flags, ...flags]}}}, 7);
  };
  const stepAfter = result => chapterOneView(restorePlayer(result.progress).player).step;
  // Trận riêng chỉ máy chủ ghi.
  for (const [step, event, tier] of [['snow-token', 'token', 4], ['lake-escort', 'escort', 6], ['sect-ledger', 'ledger', 6], ['sect-wind', 'wind', 6]]) {
    const result = claim(storyPlayer(step, {tier:'luyen-khi-' + tier}), [event]);
    assert.equal(stepAfter(result), step);
    assert.deepEqual(result.gifts, {});
  }
  const hunter = () => storyPlayer('lake-posts', {tier:'luyen-khi-5'});
  const flags = huntTasks['lake-posts'].list.flatMap(({species, count}) => Array.from({length:count}, (_, i) => `hunt/lake-posts/${species}/${i + 1}`));
  assert.equal(recordHuntFlag(hunter(), flags[1]), false);
  const skipped = claim(hunter(), [flags[0], flags[6], 'posts']);
  assert.equal(stepAfter(skipped), 'lake-posts');
  assert.deepEqual(skipped.gifts, {});
  assert.equal(chapterHunt(restorePlayer(skipped.progress).player, 'lake-posts').count, 1);
  const honest = claim(hunter(), [...flags, 'posts'], {currency:{linhThach:5000}});
  assert.equal(stepAfter(honest), 'lake-rescue');
  assert.deepEqual(honest.gifts, {core:2, 'bang-tam':2});
  assert.equal(honest.progress.currency.linhThach, 62);
  // Không có đan thì không mở được lệnh bài.
  assert.equal(stepAfter(claim(storyPlayer('sect-unseal'), ['unseal'])), 'sect-unseal');
});

// Lưu thật: quà vào kho đúng một lần, viên đan đã giao bị trừ, bản trả về đủ để màn hình khớp.
async function savesGifts(store, t) {
  const now = Date.now(), hash = 'c'.repeat(64), tab = 'd'.repeat(36);
  const account = await store.openSession('hoi_hai', {salt:'s', passwordHash:'h'}, hash, now + 86_400_000);
  const ready = storyPlayer('sect-unseal');
  giveAlchemy(ready, {herb:6, 'bang-tam':2});
  assert.equal(brewPill(ready, 'giai-han', () => 0).success, true);
  const start = snapshotPlayer(ready, {map:'tong-mon', x:2400, y:1500});
  assert.equal((await store.save(hash, 0, start, undefined, {trusted:true})).status, 200);
  const claimed = await store.play(hash, tab, 'claim');
  assert.equal(claimed.status, 200);
  const read = async () => restorePlayer((await store.publicAccount(account)).progress).player;
  const player = await read();
  assert.equal(pillCount(player, 'giai-han'), 1);
  const {herb} = materialsOf(player);
  assert.equal(recordChapterOne(player, 'unseal').changed, true);
  const saved = await store.save(hash, claimed.revision ?? 1, snapshotPlayer(player), tab);
  assert.equal(saved.status, 200);
  assert.equal(saved.corrected.materials.herb, herb + 4);
  assert.equal(saved.corrected.pills['giai-han'] ?? 0, 0);
  let stored = await read();
  assert.equal(chapterDone(stored, 'unseal'), true);
  assert.equal(pillCount(stored, 'giai-han'), 0);
  assert.equal(stored.currency.linhThach, 60);
  const again = await store.save(hash, saved.revision, snapshotPlayer(player), tab);
  assert.equal(again.status, 200);
  assert.equal(again.corrected, undefined);
  stored = await read();
  assert.equal(materialsOf(stored).herb, herb + 4);
  assert.equal(stored.currency.linhThach, 60);
}

test('SQLite giữ chuyến săn, cộng quà và trừ đan nhiệm vụ một lần', async t => {
  const folder = await mkdtemp(join(tmpdir(), 'act-two-'));
  const store = await openAccountStore(join(folder, 'game.sqlite'));
  t.after(async () => { store.close(); await rm(folder, {recursive:true, force:true}); });
  await savesGifts(store, t);
});

test('Postgres giữ chuyến săn, cộng quà và trừ đan nhiệm vụ một lần', {skip:!PGlite && 'pglite chưa cài'}, async t => {
  const pg = new PGlite();
  t.after(() => pg.close());
  await pg.exec('create role anon; create role authenticated;');
  const migrations = new URL('../supabase/migrations/', import.meta.url);
  for (const file of (await readdir(migrations)).filter(name => name.endsWith('.sql')).sort()) await pg.exec(await readFile(new URL(file, migrations), 'utf8'));
  let chain = Promise.resolve();
  const store = openPostgresAccountStore({
    query:async (text, params) => (await pg.query(text, params)).rows,
    transaction:fn => (chain = chain.then(() => pg.transaction(tx => fn(async (text, params) => (await tx.query(text, params)).rows)))),
    close() {}
  });
  await savesGifts(store, t);
});
