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
import {canWalk as lakeCanWalk} from '../src/maps/lien-vu/layout.js';
import {createLakeStory} from '../src/maps/lien-vu/story.js';
import {lookout, raftLane} from '../src/maps/lien-vu/story-layout.js';
import {chapterCamps} from '../src/maps/snow-camp-layout.js';
import {createSnowStory} from '../src/maps/snow-story.js';
import {choosePlace, createRubbing, rubbingPuzzle} from '../src/quests/act-two-puzzles.js';
import {clueTrails} from '../src/quests/act-two.js';
import {chapterClues, chapterOneKey, chapterOneView, mainPath, recordChapterClue, recordChapterOne, rewardText} from '../src/quests/chapter-one.js';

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

test('Hồ sơ đã xong Hồi I tự nối sang Lệnh bài dưới tuyết, kể cả khi đã lên Trúc Cơ', () => {
  for (const tier of ['luyen-khi-4', 'luyen-khi-9', 'truc-co-3']) {
    const view = chapterOneView(storyPlayer('snow-token', {tier}));
    assert.equal(view.step, 'snow-token', tier);
    assert.equal(view.main, true);
    assert.equal(view.targetMap, 'rung-tuyet');
  }
  assert.equal(chapterOneView(storyPlayer('snow-token', {tier:'luyen-khi-3'})).step, 'cultivate-4');
});

test('Lệnh bài dưới tuyết: xem ba dấu theo thứ tự rồi mới đào được hộp', () => {
  const player = storyPlayer('snow-token');
  const [first, second, third] = clueTrails['snow-token'].list;
  assert.match(chapterOneView(player).objective, /^Dấu Mạc Tầm 0\/3/);
  assert.equal(recordChapterClue(player, 'snow-token', second.id).changed, false);
  const early = recordChapterOne(player, 'token');
  assert.equal(early.changed, false);
  assert.match(early.message, /Dấu Mạc Tầm 0\/3/);
  assert.equal(recordChapterClue(player, 'snow-token', first.id).message, first.found);
  assert.equal(recordChapterClue(player, 'snow-token', first.id).changed, false);
  for (const {id} of [second, third]) assert.equal(recordChapterClue(player, 'snow-token', id).changed, true);
  assert.equal(chapterClues(player, 'snow-token').ready, true);

  const view = chapterOneView(player);
  assert.equal(rewardText(view), '+12 Linh thạch · 4 Linh thảo · 1 Hàn Tinh Dược');
  const {changed, message} = recordChapterOne(player, 'token');
  assert.equal(changed, true);
  assert.equal(message, 'Đã hoàn thành Lệnh bài dưới tuyết. Nhận 12 Linh thạch, 4 Linh thảo và 1 Hàn Tinh Dược.');
  assert.equal(player.currency.linhThach, 62);
  assert.equal(materialsOf(player).herb, 7);
  assert.equal(materialsOf(player).frost, 1);
  assert.equal(recordChapterOne(player, 'token').changed, false);
  assert.equal(materialsOf(player).herb, 7);
  assert.equal(chapterOneView(player).step, 'sect-rubbing');
  assert.equal(recordChapterClue(player, 'snow-token', first.id).changed, false);
});

test('Rừng Tuyết: lần theo dấu, đào ba lượt rồi nhận Lệnh Bài Khuyết', () => {
  const player = storyPlayer('snow-token');
  const {story, hud, use, saves} = inForest(player);
  for (const {found} of clueTrails['snow-token'].list) {
    const mark = story.chapterDestination('snow-token');
    assert.ok(snowCanWalk(mark.x, mark.y), `${mark.x},${mark.y}`);
    assert.equal(story.markers().filter(({main}) => main).length || 1, 1);
    assert.equal(use(mark), found);
  }
  assert.equal(saves(), 3);
  const box = story.chapterDestination('snow-token');
  assert.ok(snowCanWalk(box.x, box.y));
  assert.match(use(box), /Đào thêm/);
  assert.match(use(box), /nắp gỗ/);
  assert.equal(hud.dialogue, undefined);
  use(box);
  assert.match(hud.dialogue.reward, /Lệnh Bài Khuyết · \+12 Linh thạch/);
  assert.equal(chapterOneView(player).step, 'snow-token');
  hud.dialogue.onConfirm();
  assert.equal(chapterOneView(player).step, 'sect-rubbing');
  assert.equal(story.chapterDestination('snow-token'), undefined);
  assert.equal(saves(), 4);
});

test('Liên Vụ Đàm: đọc hai cọc, đoán sai có lời nhắc, đoán đúng chỗ đầu dòng mới xong', () => {
  const player = storyPlayer('lake-posts', {tier:'luyen-khi-5'});
  assert.equal(chapterOneView(storyPlayer('lake-posts')).step, 'cultivate-5');
  const {story, goTo, use, hud, hero} = onLake(player);
  story.update(0);
  assert.equal(story.markers().length, 2);
  for (let i = 0; i < 2; i++) {
    const mark = story.chapterDestination('lake-posts');
    assert.ok(lakeCanWalk(mark.x, mark.y));
    assert.match(use(mark), /Thân cọc khắc/);
  }
  // Còn ba chỗ để đoán: dẫn đường chỉ đưa tới nơi nhìn rõ dòng nước.
  assert.deepEqual(story.chapterDestination('lake-posts'), lookout);
  goTo(lookout);
  assert.match(hud.journeySpeech.textContent, /Nhìn chiều bè trôi/);
  const [right, ...wrong] = story.markers();
  assert.equal(wrong.length, 2);
  for (const mark of story.markers()) assert.ok(lakeCanWalk(mark.x, mark.y), mark.label);
  for (const mark of wrong) {
    use(mark);
    assert.equal(hud.journeySpeech.textContent, mark.reply);
    assert.equal(chapterOneView(player).step, 'lake-posts');
  }
  // Bè trôi về tây nên chỗ nước tới nằm ở phía đông đường bè.
  assert.ok(raftLane.from > raftLane.to && right.x > raftLane.from && Math.hypot(right.x - raftLane.from, right.y - raftLane.y) < 90);
  use(right);
  assert.ok(stateOf(player).flags.includes('posts'));
  assert.equal(materialsOf(player).core, 2);
  assert.equal(materialsOf(player)['bang-tam'], 2);
  hero.hp = 0;
  use(right);
  assert.equal(hud.interactButton.hidden, true);
});

test('Nét khắc ở góc bài: xoa đủ giấy mới đọc được, chỉ Liên Vụ Đàm khớp ba ký hiệu', () => {
  const paper = createRubbing({columns:10, rows:5, need:.7});
  assert.equal(paper.rub(-2, -2, .2, .2), 0);
  paper.rub(.5, .5, .2, .5);
  assert.equal(paper.ready(), false);
  const once = paper.share();
  paper.rub(.5, .5, .2, .5);
  assert.equal(paper.share(), once);
  for (let x = 0; x <= 1; x += .1) paper.rub(x, .5, .2, 1);
  assert.equal(paper.ready(), true);
  const {places, signs, legend} = rubbingPuzzle;
  assert.deepEqual(places.filter(({right}) => right).map(({id}) => id), ['lien-vu']);
  for (const {id, reply} of places) assert.ok(choosePlace(id).reply === reply && reply.length > 20);
  for (const sign of signs) assert.ok(legend.some(({id}) => id === sign), sign);
});

test('Máy chủ chạy lại dấu vết, chỉ thưởng khi đủ dấu và không nhận nguyên liệu tự khai', () => {
  const before = snapshotPlayer(storyPlayer('snow-token'));
  const send = (flags, extra = {}) => guardProgress(before, {...before, ...extra,
    journeys:{...before.journeys, [chapterOneKey]:{...before.journeys[chapterOneKey], flags:[...before.journeys[chapterOneKey].flags, ...flags]}}}, 7);
  const clues = clueTrails['snow-token'].list.map(({id}) => `clue/snow-token/${id}`);

  const skipped = send(['token', clues[2]]);
  assert.deepEqual(skipped.gifts, {});
  assert.equal(chapterOneView(restorePlayer(skipped.progress).player).step, 'snow-token');
  assert.ok(skipped.notes.some(note => note.startsWith('nhiem-vu:')));

  const rich = {cultivation:{...before.cultivation, initiation:{...before.cultivation.initiation, alchemy:{materials:{herb:999, frost:999}}}}};
  const honest = send([...clues, 'token'], {...rich, currency:{linhThach:62}});
  assert.deepEqual(honest.gifts, {herb:4, frost:1});
  assert.deepEqual(honest.notes, []);
  assert.equal(honest.progress.currency.linhThach, 62);
  const greedy = send([...clues, 'token'], {currency:{linhThach:5000}});
  assert.equal(greedy.progress.currency.linhThach, 62);
});

// Lưu thật: quà nhiệm vụ vào kho đúng một lần, bản trả về đủ để màn hình khớp.
async function savesGifts(store, t) {
  const now = Date.now(), hash = 'c'.repeat(64), tab = 'd'.repeat(36);
  const account = await store.openSession('hoi_hai', {salt:'s', passwordHash:'h'}, hash, now + 86_400_000);
  const start = snapshotPlayer(storyPlayer('snow-token'), {map:'rung-tuyet', x:905, y:934});
  assert.equal((await store.save(hash, 0, start, undefined, {trusted:true})).status, 200);
  const claimed = await store.play(hash, tab, 'claim');
  assert.equal(claimed.status, 200);
  const read = async () => restorePlayer((await store.publicAccount(account)).progress).player;
  const player = await read();
  for (const {id} of clueTrails['snow-token'].list) recordChapterClue(player, 'snow-token', id);
  recordChapterOne(player, 'token');
  const saved = await store.save(hash, claimed.revision ?? 1, snapshotPlayer(player), tab);
  assert.equal(saved.status, 200);
  assert.equal(saved.corrected.materials.herb, 7);
  assert.equal(saved.corrected.materials.frost, 1);
  let stored = await read();
  assert.equal(chapterOneView(stored).step, 'sect-rubbing');
  assert.equal(stored.currency.linhThach, 62);
  assert.deepEqual(chapterClues(stored, 'snow-token').ready, true);
  const again = await store.save(hash, saved.revision, snapshotPlayer(player), tab);
  assert.equal(again.status, 200);
  assert.equal(again.corrected, undefined);
  stored = await read();
  assert.equal(materialsOf(stored).herb, 7);
  assert.equal(stored.currency.linhThach, 62);
}

test('SQLite giữ dấu vết và cộng quà nhiệm vụ một lần', async t => {
  const folder = await mkdtemp(join(tmpdir(), 'act-two-'));
  const store = await openAccountStore(join(folder, 'game.sqlite'));
  t.after(async () => { store.close(); await rm(folder, {recursive:true, force:true}); });
  await savesGifts(store, t);
});

test('Postgres giữ dấu vết và cộng quà nhiệm vụ một lần', {skip:!PGlite && 'pglite chưa cài'}, async t => {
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
