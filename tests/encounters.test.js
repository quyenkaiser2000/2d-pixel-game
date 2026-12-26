import assert from 'node:assert/strict';
import test from 'node:test';
import {existsSync} from 'node:fs';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openAccountStore} from '../scripts/account-store.mjs';
import {guardProgress} from '../scripts/progress-guard.mjs';
import {restorePlayer, snapshotPlayer} from '../src/characters/player-save.js';
import {foundationDrops, lootSources} from '../src/characters/loot-catalog.js';
import {canWalk as craterWalk} from '../src/maps/dung-nham/expedition-layout.js';
import {canWalk as lakeWalk} from '../src/maps/lien-vu/layout.js';
import {canWalk as desertWalk} from '../src/maps/sa-mac/layout.js';
import {walkable as townWalk} from '../src/maps/vong-trieu/layout.js';
import {moonSolidAt, moonWalkableAt} from '../src/maps/tong-mon/moon-layout.js';
import {chapterOneKey, chapterOneView, mainPath, recordChapterOne} from '../src/quests/chapter-one.js';
import {encounterFlags} from '../src/quests/encounter-flags.js';
import {dailyDay} from '../src/quests/daily-quests.js';
import {encounterJourney, encounterPlaces, metEncounter, moonRisen, recordEncounter} from '../src/quests/encounters.js';
import {comprehensionInsight} from '../src/skills/comprehension.js';
import {encounterInsight, gainInsight, swordStudyOrder} from '../src/skills/sword-study.js';
import {encounterTalk, entryRefusal, storyRefusal, storyScenes, winStory} from '../src/story/scenes.js';

const hour = value => Date.parse('2026-12-25T00:00:00+07:00') + value * 3_600_000;
function roamer(tier = 'luyen-khi-1', flags = []) {
  return restorePlayer({tier, spiritRoots:{awakened:true, rootIds:['kim', 'moc'], primaryId:'kim'},
    cultivation:{progress:0, initiation:{learned:true, practiced:true, element:'kim'}},
    journeys:{'tong-mon':{sealed:true}, [chapterOneKey]:{flags, work:['gate-errand/1']}}}).player;
}
// Cho mọi nơi cùng có cơ duyên trong một ngày, để thử từng nơi.
function everywhere(player, at = Date.now()) {
  player.journeys[encounterJourney] = {day:dailyDay(at), places:Object.keys(encounterPlaces), done:[]};
  return player;
}

test('Cơ duyên không theo tầng: xong nhập môn là tới được, ở tầng nào cũng vậy', () => {
  for (const tier of ['luyen-khi-1', 'luyen-khi-9', 'truc-co-3']) for (const [id, {need}] of Object.entries(storyScenes)) {
    if (need) assert.ok(storyRefusal(roamer(tier), id), id);
    assert.equal(storyRefusal(roamer(tier, need ? [need] : []), id, hour(21)), undefined, `${tier} ${id}`);
  }
  assert.ok(storyRefusal(restorePlayer({}).player, 'wolf-king'));
  assert.ok(storyRefusal(roamer(), 'constructor'));
});

test('Mỗi nơi có đủ lời gặp, khí tức để tự lượng sức, đồ rơi và phần truyện', () => {
  for (const [id, spec] of Object.entries(storyScenes)) {
    for (const key of ['title', 'label', 'art', 'back', 'entering', 'leaving', 'limitText', 'lostText']) assert.ok(spec[key], `${id}.${key}`);
    assert.ok(lootSources[spec.loot], id);
    if (encounterPlaces[spec.loot]) assert.ok(spec.omen.length === 2 && spec.omen.every(Boolean), id);
    const talk = encounterTalk(everywhere(roamer()), id, () => {}, hour(21));
    assert.match(talk.objective, /tầng|bạn/i);
    assert.match(talk.reward, /^\p{Lu}/u);
    assert.ok(talk.actionLabel && talk.onConfirm, id);
    if (!spec.flag) continue;
    assert.ok(encounterFlags.includes(spec.flag), id);
    assert.ok(spec.texts.story && existsSync(new URL(`../assets/ui/ky-vat/${spec.texts.icon}.png`, import.meta.url)), id);
  }
});

test('Đồ quý của cơ duyên chỉ rơi theo tỷ lệ', () => {
  const plain = new Set(['linh-thach', 'hide', 'lam-trieu-sa', 'thanh-lien-tu']);
  for (const {loot} of Object.values(storyScenes)) {
    const {guaranteed, bonus, limit} = lootSources[loot];
    assert.equal(limit, 1, loot);
    for (const {id} of guaranteed) assert.ok(plain.has(id), `${loot} ${id}`);
    // Món nào rơi cũng chỉ một phần, trừ Linh Thạch.
    const gifts = [...guaranteed, ...[...bonus, ...foundationDrops(lootSources[loot])].map(({gift}) => gift)];
    for (const {id, count} of gifts) assert.ok(id === 'linh-thach' || count === 1, `${loot} ${id} ×${count}`);
    for (const {odds} of bonus) assert.ok(odds > 0 && odds <= 70, loot);
    for (const {odds} of foundationDrops(lootSources[loot])) assert.ok(odds.length === 1 && odds[0] <= 50, loot);
  }
});

test('Người đi cùng chỉ gặp một lần, các nơi khác tới lại được', () => {
  const player = roamer();
  assert.equal(winStory(player, 'rescue'), true);
  assert.ok(storyRefusal(player, 'rescue'));
  assert.equal(storyRefusal(player, 'escort'), undefined);
  assert.equal(winStory(player, 'hunt'), false);
  winStory(player, 'escort');
  assert.ok(storyRefusal(player, 'escort'));
  assert.equal(storyRefusal(player, 'hunt'), undefined);
  assert.equal(winStory(player, 'wolf-king'), true);
  assert.equal(winStory(player, 'wolf-king'), false);
  assert.equal(storyRefusal(player, 'wolf-king'), undefined);
});

test('Nguyệt Đài chỉ hé lúc trăng lên, giờ Việt Nam', () => {
  for (const [at, open] of [[0, true], [5.9, true], [6, false], [12, false], [17.9, false], [18, true], [23.5, true]]) assert.equal(moonRisen(hour(at)), open, String(at));
  const {closed} = storyScenes['tran-linh'].meet, enter = (value, scene = 'tran-linh') => entryRefusal(everywhere(roamer(), hour(value)), scene, hour(value));
  assert.equal(enter(12), closed);
  assert.equal(enter(21), undefined);
  assert.equal(enter(12, 'wind'), undefined);
  assert.equal(storyRefusal(roamer(), 'tran-linh'), undefined);       // vào trước 6 giờ, thắng sau 6 giờ vẫn tính
  const talk = encounterTalk(everywhere(roamer()), 'tran-linh', () => {}, hour(12));
  assert.deepEqual([talk.text, talk.onConfirm], [closed, undefined]);
});

test('Chỗ đứng để gặp đều đi tới được', () => {
  const at = id => [storyScenes[id].place.x, storyScenes[id].place.y];
  for (const id of ['ta-hanh', 'xa-quan']) assert.ok(townWalk(at(id)[0], at(id)[1] + 8, true), id);
  assert.ok(moonWalkableAt(...at('tran-linh')) && !moonSolidAt(...at('tran-linh')));
  assert.ok(lakeWalk(...at('hunt')) && lakeWalk(...at('escort')));
  for (const [id, walk] of [['dong-phu', desertWalk], ['hoa-quy', craterWalk], ['hac-giao', lakeWalk]]) {
    const [x, y] = at(id);
    assert.ok(walk(x, y) && walk(x - 14, y) && walk(x + 14, y), id);
  }
  // Miệng động phủ không giẫm lên được.
  const [x, y] = at('dong-phu');
  assert.equal(desertWalk(x, y - 40), false);
});

test('Ba cơ duyên Trúc Cơ: Tinh, Lôi Tủy và Tàn Quyển chỉ hiện và chỉ rơi cho người đã Trúc Cơ', () => {
  const rare = {'dong-phu':['Tàn Quyển Táng Kiếm'], 'hoa-quy':['Bính Hỏa Tinh'], 'hac-giao':['Quý Thủy Tinh', 'Lôi Tủy']};
  for (const [id, names] of Object.entries(rare)) {
    const {loot} = storyScenes[id], shown = tier => encounterTalk(everywhere(roamer(tier)), id, () => {}).reward;
    assert.deepEqual(foundationDrops(lootSources[loot]).map(({gift}) => gift.name), names);
    for (const name of names) assert.ok(shown('truc-co-1').includes(name) && !shown('luyen-khi-9').includes(name), `${id} ${name}`);
  }
});

test('Cảm ngộ: cộng Tâm Đắc cho bí kíp chưa ngộ, có trần, không ra bí kíp quá xa tu vi', () => {
  const player = roamer('luyen-khi-6');
  assert.equal(gainInsight(player, 35, () => .9), undefined);
  const seen = new Set();
  for (let i = 0; i < 400; i++) {
    const found = gainInsight(player, 100, () => (i * .37) % 1);
    if (!found) break;
    seen.add(found.id);
    assert.ok(swordStudyOrder.includes(found.id) && found.name);
    assert.ok(comprehensionInsight(player, found.id) <= encounterInsight.most);
  }
  assert.ok(seen.size > 0);
  assert.equal(gainInsight(player, 100, () => 0), undefined);
});

test('Trình duyệt không tự nhận được dấu cơ duyên', () => {
  for (const flag of encounterFlags) {
    const player = roamer(), saved = snapshotPlayer(player);
    assert.equal(recordChapterOne(player, flag).changed, false, flag);
    recordEncounter(player, flag);
    const {progress} = guardProgress(saved, snapshotPlayer(player));
    assert.equal(metEncounter(restorePlayer(progress).player, flag), false, flag);
    assert.equal(metEncounter(restorePlayer(snapshotPlayer(player)).player, flag), true, flag);
  }
});

test('Hồi I xong thì hết việc được giao, không còn bước nào đòi lên tầng', () => {
  const view = chapterOneView(roamer('luyen-khi-4', mainPath.filter(step => !step.complete).map(step => step.event)));
  assert.equal(view.step, 'complete');
  assert.match(view.objective, /cơ duyên/);
});

test('Máy chủ: thắng thì ghi dấu một lần, đồ và cảm ngộ chỉ có ở 1 lượt mỗi ngày', async t => {
  const folder = await mkdtemp(join(tmpdir(), 'encounters-'));
  const store = await openAccountStore(join(folder, 'game.sqlite'));
  t.after(async () => { store.close(); await rm(folder, {recursive:true, force:true}); });
  const now = Date.now(), hash = 'c'.repeat(64);
  const account = await store.openSession('co_duyen', {salt:'s', passwordHash:'h'}, hash, now + 86_400_000);
  assert.equal((await store.save(hash, 0, snapshotPlayer(roamer('luyen-khi-6'), {map:'tong-mon', x:2400, y:1500}), undefined, {trusted:true})).status, 200);
  const {id} = account, win = run => store.tower(id, {type:'story-win', scene:'ledger', runId:'run-' + run}, now);
  t.mock.method(Math, 'random', () => 0);
  const first = await win(1);
  assert.equal(first.first, true);
  assert.ok(first.loot.gifts.length > 1);
  assert.equal(first.insight.count, 1);
  assert.equal(first.study.insight[first.insight.id], 1);
  const second = await win(2);
  assert.equal(second.ok, true);
  assert.equal(second.first, false);
  assert.equal(second.loot, undefined);
  assert.equal(second.insight, undefined);
  // Sang ngày mới (0 giờ Việt Nam) thì có lại một lượt.
  const nextDay = await store.tower(id, {type:'story-win', scene:'ledger', runId:'run-3'}, now + 86_400_000);
  assert.ok(nextDay.loot && nextDay.insight);
  const {player} = restorePlayer((await store.publicAccount(account)).progress);
  assert.equal(metEncounter(player, 'ledger'), true);
  assert.equal(comprehensionInsight(player, first.insight.id), 2);
});

test('Hồ sơ của bản cũ: bỏ đan và bước nhiệm vụ đã gỡ, giữ kỷ vật đã có', () => {
  const old = snapshotPlayer(roamer('luyen-khi-6', ['token', 'rescue']));
  old.journeys[chapterOneKey].flags.push('unseal', 'posts', 'snow-silver', 'hunt/lake-posts/vu-lan-ngu/1');
  const pills = old.cultivation.initiation.alchemy.pills ??= {};
  pills['giai-han'] = 2;
  const {player} = restorePlayer(old), saved = snapshotPlayer(player);
  assert.ok(metEncounter(player, 'token') && metEncounter(player, 'rescue'));
  assert.ok(!saved.journeys[chapterOneKey].flags.some(flag => ['unseal', 'posts', 'snow-silver'].includes(flag) || flag.startsWith('hunt/')));
  assert.equal(saved.cultivation.initiation.alchemy.pills?.['giai-han'], undefined);
  assert.equal(chapterOneView(player).active, true);
});
