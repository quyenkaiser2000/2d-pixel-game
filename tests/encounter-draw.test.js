import assert from 'node:assert/strict';
import test from 'node:test';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openAccountStore} from '../scripts/account-store.mjs';
import {applyPlayAction} from '../scripts/play-session.mjs';
import {guardProgress} from '../scripts/progress-guard.mjs';
import {createTowerRooms} from '../scripts/tower-room.mjs';
import {cultivationTiers} from '../src/characters/cultivation-tiers.js';
import {restorePlayer, snapshotPlayer} from '../src/characters/player-save.js';
import {realmLevel} from '../src/characters/realm.js';
import {createCraterStory} from '../src/maps/dung-nham/story.js';
import {createLakeStory} from '../src/maps/lien-vu/story.js';
import {createSnowStory} from '../src/maps/snow-story.js';
import {createJourney, getJourneyState} from '../src/maps/tong-mon/activities.js';
import {guides} from '../src/maps/tong-mon/layout.js';
import {astrolabe} from '../src/maps/tong-mon/moon-layout.js';
import {chapterOneKey} from '../src/quests/chapter-one.js';
import {dailyDay} from '../src/quests/daily-quests.js';
import {closeEncounter, drawEncounters, encounterDraw, encounterJourney, encounterPlaces, encounterState, encountersPerDay, restoreEncounterDraw} from '../src/quests/encounters.js';
import {encounterTalk, entryRefusal, omenLine, omenTalk, openToday, sceneAt, storyScenes, winStory} from '../src/story/scenes.js';
import {createOmenNotice} from '../src/ui/omen-notice.js';

const dayMs = 86_400_000, minute = 60_000;
const moonGate = storyScenes['tran-linh'].place;
const at = (hour, day = 0) => Date.parse('2026-12-25T00:00:00+07:00') + hour * 3_600_000 + day * dayMs;
const all = Object.keys(encounterPlaces), lake = 'thanh-dang-yeu-tuong';
function roamer(tier = 'luyen-khi-6', {flags = [], stage, journeys = {}} = {}) {
  return restorePlayer({tier, spiritRoots:{awakened:true, rootIds:['kim', 'moc'], primaryId:'kim'},
    cultivation:{progress:0, initiation:{learned:true, practiced:true, element:'kim'}},
    journeys:{'tong-mon':{sealed:true}, [chapterOneKey]:{flags, work:['gate-errand/1']}, ...stage && {'vong-trieu':{stage}}, ...journeys}}).player;
}
const drawn = (places, {done = [], now = at(12), ...options} = {}) =>
  roamer(options.tier, {...options, journeys:{[encounterJourney]:{day:dailyDay(now), places, done}}});

test('Mỗi ngày đủ ba nơi khác nhau, ở cảnh giới nào cũng có ít nhất một nơi vừa sức', () => {
  for (const {id:tier} of cultivationTiers) for (let account = 1; account <= 40; account++) {
    const player = roamer(tier, {stage:account % 2 ? 'bell' : 'ferry'}), level = realmLevel(player.tier);
    assert.equal(drawEncounters(player, account, at(9)), true);
    const {day, places, done} = encounterDraw(player);
    assert.equal(day, '2026-12-25');
    assert.deepEqual(done, []);
    assert.equal(new Set(places).size, encountersPerDay);
    assert.ok(places.some(id => level >= encounterPlaces[id].fit[0] && level <= encounterPlaces[id].fit[1]), `${tier} ${places}`);
    assert.deepEqual(places, all.filter(id => places.includes(id)), 'thứ tự không được lộ nơi nào vừa sức');
  }
});

test('Bản rút giữ nguyên tới 0 giờ Việt Nam, kể cả khi vừa đột phá; sang ngày thì rút lại', () => {
  const player = roamer('luyen-khi-9', {stage:'bell'});
  drawEncounters(player, 7, at(0));
  const first = structuredClone(encounterDraw(player));
  player.tier = cultivationTiers.find(({id}) => id === 'truc-co-1');
  assert.equal(drawEncounters(player, 7, at(23.99)), false);
  assert.deepEqual(encounterDraw(player), first);
  assert.equal(drawEncounters(player, 7, at(24)), true);
  assert.equal(encounterDraw(player).day, '2026-12-26');
  // Cùng tài khoản, cùng ngày thì rút lại vẫn ra như cũ: thoát ra vào lại không đổi được nơi.
  const again = roamer('luyen-khi-9', {stage:'bell'});
  drawEncounters(again, 7, at(5));
  assert.deepEqual(encounterDraw(again), first);
});

test('Mỗi người một khác, mỗi ngày một khác, nơi nào cũng có lúc tới lượt', () => {
  const people = new Set(), days = new Set(), seen = new Set();
  for (let i = 0; i < 120; i++) {
    const one = roamer('truc-co-9', {stage:'done'}), other = roamer('luyen-khi-6', {stage:'done'});
    drawEncounters(one, i, at(8));
    drawEncounters(other, 1, at(8, i));
    people.add(encounterDraw(one).places.join());
    days.add(encounterDraw(other).places.join());
    for (const id of encounterDraw(one).places) seen.add(id);
  }
  assert.ok(people.size > 15 && days.size > 15, `${people.size} ${days.size}`);
  assert.deepEqual([...seen].sort(), all.toSorted());
});

test('Ba nơi của người Trúc Cơ không chiếm lượt của người chưa có cửa thắng', () => {
  const high = ['dong-phu-kiem-tu', 'hoa-quy-ngan-nam', 'hac-giao-do-kiep'];
  const seen = tier => {
    const found = new Set();
    for (let seed = 0; seed < 150; seed++) {
      const player = roamer(tier, {stage:'done'});
      drawEncounters(player, seed, at(8));
      for (const id of encounterDraw(player).places) found.add(id);
    }
    return high.filter(id => found.has(id));
  };
  for (const [tier, places] of [['luyen-khi-1', []], ['luyen-khi-9', []], ['luyen-khi-vien-man', []], ['truc-co-1', high.slice(0, 1)], ['truc-co-4', high.slice(0, 2)], ['truc-co-5', high], ['gia-dan', high]]) assert.deepEqual(seen(tier), places, tier);
});

test('Đáy sông chỉ vào vòng rút khi nước đã rút, Phàm Nhân thì chưa có cơ duyên', () => {
  const river = stage => Array.from({length:80}, (_, seed) => {
    const player = roamer('luyen-khi-8', {stage});
    drawEncounters(player, seed, at(8));
    return encounterDraw(player).places.includes('trieu-tich-xa-quan');
  }).some(Boolean);
  assert.deepEqual([undefined, 'ferry', 'sluice', 'bell', 'done'].map(river), [false, false, false, true, true]);
  const mortal = restorePlayer({}).player;
  assert.equal(drawEncounters(mortal, 1, at(8)), false);
  assert.equal(encounterDraw(mortal), undefined);
  assert.equal(omenTalk(mortal), undefined);
  assert.deepEqual(omenLine(mortal), []);
});

test('Hồ sơ: đọc lại đúng bản rút, bỏ phần lạ', () => {
  const player = drawn(['ta-hanh', lake, 'han-khi-tran-uyen'], {done:['ta-hanh']});
  assert.deepEqual(encounterDraw(player), {day:'2026-12-25', places:[lake, 'han-khi-tran-uyen', 'ta-hanh'], done:['ta-hanh']});
  assert.deepEqual(encounterDraw(restorePlayer(snapshotPlayer(player)).player), encounterDraw(player));
  for (const broken of [undefined, null, 'x', {}, {day:'hôm nay'}, {day:20261225}]) assert.equal(restoreEncounterDraw(broken), undefined);
  assert.deepEqual(restoreEncounterDraw({day:'2026-12-25', places:'ta-hanh', done:7}), {day:'2026-12-25', places:[], done:[]});
  assert.deepEqual(restoreEncounterDraw({day:'2026-12-25', places:[...all, 'constructor'], done:['ta-hanh', 'mac-tam']}),
    {day:'2026-12-25', places:all.slice(0, 3), done:[]});
});

test('Trình duyệt không tự đổi nơi, không tự mở lại nơi đã qua', () => {
  const honest = drawn(['ta-hanh', lake, 'han-khi-tran-uyen'], {done:['ta-hanh']}), saved = snapshotPlayer(honest);
  const cheat = structuredClone(saved);
  cheat.journeys[encounterJourney] = {day:'2026-12-25', places:['han-nguyet-tran-linh', 'ta-hanh', lake], done:[]};
  assert.deepEqual(guardProgress(saved, cheat).progress.journeys[encounterJourney], encounterDraw(honest));
  assert.equal(guardProgress(snapshotPlayer(roamer()), cheat).progress.journeys[encounterJourney], undefined);
});

test('Chỉ vào được nơi được rút; thắng thì tan, thua thì vẫn còn', () => {
  const now = at(12), player = drawn(['tuyet-lang-vuong', 'ta-hanh', 'han-khi-tran-uyen']);
  assert.equal(entryRefusal(player, 'wolf-king', now), undefined);
  assert.match(entryRefusal(player, 'ledger', now), /yên ắng/);
  assert.match(entryRefusal(player, 'wolf-king', at(24)), /ngày mới/);
  assert.match(entryRefusal(roamer(), 'wolf-king', now), /ngày mới/);
  assert.equal(winStory(player, 'wolf-king', now), true);
  assert.deepEqual(encounterDraw(player).done, ['tuyet-lang-vuong']);
  assert.match(entryRefusal(player, 'wolf-king', now), /đã tan/);
  assert.equal(entryRefusal(player, 'ta-hanh', now), undefined);
  closeEncounter(player, 'kiem-tu-an-gia', now);
  winStory(player, 'wolf-king', now);
  assert.deepEqual(encounterDraw(player).done, ['tuyet-lang-vuong']);
});

test('Mạc Tầm: đã cứu rồi thì hôm nào cũng dìu về được, bãi rễ đi cùng một lượt với trận cứu', () => {
  const now = at(12), player = drawn([lake, 'ta-hanh', 'han-khi-tran-uyen']);
  assert.equal(sceneAt(player, lake), 'rescue');
  winStory(player, 'rescue', now);
  assert.equal(sceneAt(player, lake), 'hunt');
  assert.match(entryRefusal(player, 'hunt', now), /đã tan/);
  for (const when of [now, at(24), at(24 * 9)]) assert.equal(entryRefusal(player, 'escort', when), undefined);
  winStory(player, 'escort', now);
  assert.deepEqual(encounterDraw(player).done, [lake]);
  assert.ok(entryRefusal(player, 'escort', now));
});

test('Bản đồ: hôm yên ắng thì sói bỏ đi, bãi rễ và người trong tông không có chuyện; Mạc Tầm vẫn đợi', () => {
  const fields = () => Object.fromEntries(['journey', 'journeyZone', 'journeyObjective', 'journeySpeech', 'interactButton', 'interactLabel'].map(id => [id, {textContent:'', hidden:true}]));
  const labels = (create, player) => {
    const story = create({player, x:0, y:0, hp:100}, fields());
    story.update(0);
    return story.markers().filter(({act}) => act).map(({label}) => label);
  };
  const snow = (hero, hud) => createSnowStory({snowLocation:() => ''}, hero, hud, {}, () => true);
  assert.deepEqual(labels(snow, drawn(['tuyet-lang-vuong'])), ['Tới gần Tuyết Lang Vương']);
  assert.deepEqual(labels(snow, drawn(['tuyet-lang-vuong'], {done:['tuyet-lang-vuong']})), []);
  assert.deepEqual(labels(snow, drawn([lake])), []);
  assert.deepEqual(labels(createLakeStory, drawn(['ta-hanh'])), []);
  assert.deepEqual(labels(createLakeStory, drawn([lake])), ['Gọi người bên cọc gãy']);
  assert.deepEqual(labels(createLakeStory, drawn(['ta-hanh'], {flags:['rescue']})), ['Nói chuyện với Mạc Tầm']);
  assert.deepEqual(labels(createLakeStory, drawn([lake], {flags:['rescue', 'escort']})), ['Lội vào bãi rễ']);
  assert.deepEqual(labels(createLakeStory, drawn(['hac-giao-do-kiep'])), ['Nhìn lên kiếp vân']);
  assert.deepEqual(labels(createLakeStory, drawn(['hac-giao-do-kiep'], {done:['hac-giao-do-kiep']})), []);
  assert.deepEqual(labels(createCraterStory, drawn(['hoa-quy-ngan-nam'])), ['Nhìn tảng đá đang thở']);
  assert.deepEqual(labels(createCraterStory, drawn(['ta-hanh'])), []);

  const sect = player => {
    const state = Object.assign(getJourneyState(player), {guided:true, drilled:true, elder:true, library:true, trialReady:true, warden:true, sealed:true});
    const hero = {player, x:0, y:0, hp:100}, hud = fields(), journey = createJourney(state, hero, hud, [], []);
    let shown;
    hud.openQuestDialogue = talk => { shown = talk; return true; };
    const visit = ({x, y}) => { Object.assign(hero, {x, y}); journey.update(0); };
    return {journey, hud, visit, topics:id => { visit(guides.find(guide => guide.id === id)); return journey.npcTopics(id).map(({label}) => label); }, talk:() => { journey.interact(); return shown; }};
  };
  const busy = sect(drawn(['kiem-tu-an-gia', 'han-khi-tran-uyen', 'han-nguyet-tran-linh'])), calm = sect(drawn(['ta-hanh', lake]));
  assert.ok(busy.topics('librarian').includes('Trang sổ trực bị cạo') && busy.topics('warden').includes('Hàn khí sau ấn môn'));
  assert.ok(!calm.topics('librarian').includes('Trang sổ trực bị cạo') && !calm.topics('warden').includes('Hàn khí sau ấn môn'));
  busy.visit(moonGate);
  calm.visit(moonGate);
  assert.deepEqual([busy.hud.interactButton.hidden, calm.hud.interactButton.hidden, calm.journey.moonOpen()], [false, true, false]);
  calm.visit({x:astrolabe.x, y:astrolabe.y + 20});
  assert.equal(calm.talk().kind, 'omen');
});

test('Tạ Hành hôm nào cũng bắt chuyện được, chỉ luận kiếm vào hôm được rút', () => {
  const {text, quiet, rest} = storyScenes['ta-hanh'].meet, talk = player => encounterTalk(player, 'ta-hanh', () => {}, at(12));
  const open = talk(drawn(['ta-hanh']));
  assert.deepEqual([open.kind, open.text, typeof open.onConfirm], ['encounter', text, 'function']);
  assert.match(open.reward, /Thắng thì cơ duyên tan/);
  for (const [player, line] of [[drawn([lake]), quiet], [drawn(['ta-hanh'], {done:['ta-hanh']}), rest]]) {
    const {kind, text:said, onConfirm} = talk(player);
    assert.deepEqual([kind, said, onConfirm], ['talk', line, undefined]);
  }
});

test('Điềm báo: một câu cho các nơi còn cơ duyên, Thiên Nghi kể rõ khí tức và nơi đã qua', () => {
  const player = drawn(['tuyet-lang-vuong', lake, 'han-nguyet-tran-linh']);
  assert.equal(omenLine(player).join(' '), 'Hôm nay Rừng Tuyết có yêu khí, Liên Vụ Đàm có tiếng người gọi trong sương, Nguyệt Đài hé cấm chế khi trăng lên.');
  winStory(player, 'rescue', at(12));
  assert.equal(omenLine(player).join(' '), 'Hôm nay Rừng Tuyết có yêu khí, Nguyệt Đài hé cấm chế khi trăng lên.');
  const {rows, text} = omenTalk(player);
  assert.deepEqual(rows.map(({label, spent}) => [label, spent]), [['Rừng Tuyết', false], ['Liên Vụ Đàm', true], ['Nguyệt Đài', false]]);
  assert.match(rows[0].value, /Luyện Khí tầng 4–5/);
  assert.match(rows[2].value, /18 giờ tới 6 giờ sáng/);
  encounterDraw(player).done = [...encounterDraw(player).places];
  assert.deepEqual(omenLine(player), []);
  assert.notEqual(omenTalk(player).text, text);
});

test('Dòng điềm báo: đợi màn hình trống, tự ẩn, sang ngày mới thì xin bản rút mới mỗi phút tối đa một lần', t => {
  const real = globalThis.document;
  globalThis.document = {createElement:() => ({})};
  t.after(() => { globalThis.document = real; });
  const player = roamer(), line = {hidden:true, replaceChildren(...nodes) { this.text = nodes.map(node => node.textContent ?? node).join('').trim(); }};
  let now = at(23), calm = false, asked = 0, reply = true;
  const tick = createOmenNotice(line, {player:() => player, clock:() => now, calm:() => calm,
    renew() { asked++; if (reply) drawEncounters(player, 3, now); }});
  tick();
  assert.deepEqual([asked, line.hidden], [1, true]);
  calm = true;
  tick();
  assert.deepEqual([asked, line.hidden, line.text], [1, false, omenLine(player).join(' ')]);
  now += 9_000; tick();
  assert.equal(line.hidden, false);
  now += 1_000; tick(); tick();
  assert.deepEqual([asked, line.hidden], [1, true]);
  // 0 giờ, máy chủ chưa trả lời: không nhắc lại điềm cũ, không hỏi dồn dập.
  reply = false;
  now = at(24); tick();
  now += 30_000; tick();
  assert.deepEqual([asked, line.hidden], [2, true]);
  reply = true;
  now = at(24) + minute; tick();
  assert.deepEqual([asked, line.hidden, line.text], [3, false, omenLine(player).join(' ')]);
});

test('Phiên chơi: rút lúc vào game và sau 0 giờ, trong ngày không ghi lại, rời game thì không rút', () => {
  let state, saved = {progress:snapshotPlayer(roamer())};
  const play = (action, now) => {
    const reply = applyPlayAction(state, saved, {accountId:11, hash:'h', tab:'t', action, now});
    state = reply.state;
    if (reply.progress) saved = {progress:reply.progress};
    return reply;
  };
  const midnight = at(24), today = () => encounterDraw(restorePlayer(saved.progress).player).day;
  const first = play('claim', midnight - 30_000);
  assert.equal(first.view.encounters.day, '2026-12-25');
  assert.deepEqual(first.progress.journeys[encounterJourney], first.view.encounters);
  assert.equal(play('sync', midnight - 10_000).progress, undefined);
  assert.equal(play('sync', midnight + 10_000).view.encounters.day, '2026-12-26');
  assert.equal(today(), '2026-12-26');
  play('disconnect', midnight + 20_000);
  play('release', at(49));
  assert.equal(today(), '2026-12-26');
  assert.equal(play('claim', at(50)).view.encounters.day, '2026-12-27');
});

test('Máy chủ: vào đúng nơi mới được, thắng thì đóng nơi đó và chỉ có đồ một lượt; trận qua 0 giờ tính cho ngày cũ', async t => {
  const folder = await mkdtemp(join(tmpdir(), 'encounter-draw-'));
  const store = await openAccountStore(join(folder, 'game.sqlite'));
  t.after(async () => { store.close(); await rm(folder, {recursive:true, force:true}); });
  const now = Date.now(), hash = 'd'.repeat(64), tab = 'a'.repeat(36);
  const account = await store.openSession('rut_co_duyen', {salt:'s', passwordHash:'h'}, hash, now + dayMs), {id} = account;
  const read = async () => { const {progress, revision} = await store.publicAccount(account); return {player:restorePlayer(progress).player, revision}; };
  const put = async change => { const {player, revision} = await read(); change(player); assert.equal((await store.save(hash, revision, snapshotPlayer(player, {map:'tong-mon', x:2400, y:1500}), tab, {trusted:true})).status, 200); };
  assert.equal((await store.save(hash, 0, snapshotPlayer(roamer(), {map:'tong-mon', x:2400, y:1500}), undefined, {trusted:true})).status, 200);

  // Vào game là có bản rút, số bản lưu giữ nguyên để không làm hỏng lần tự lưu đang chờ.
  const before = await read(), claimed = await store.play(hash, tab, 'claim');
  assert.equal(encounterDraw(before.player), undefined);
  assert.deepEqual(encounterDraw((await read()).player), claimed.view.encounters);
  assert.equal(claimed.revision, before.revision);

  const today = dailyDay(now), enter = (scene, when = now) => store.tower(id, {type:'story', scene}, when);
  const win = (scene, run, startedAt, when = now) => store.tower(id, {type:'story-win', scene, runId:run, startedAt}, when);
  await put(player => { player.journeys[encounterJourney] = {day:today, places:['tuyet-lang-vuong', 'kiem-tu-an-gia', 'ta-hanh'], done:[]}; });
  const {revision} = await read();
  assert.equal((await enter('wolf-king')).ok, true);
  for (const [scene, when] of [['wind', now], ['wolf-king', now + dayMs]]) {
    const refused = await enter(scene, when);
    assert.deepEqual([refused.ok, refused.closed, typeof refused.message], [false, true, 'string'], scene);
  }
  assert.equal((await read()).revision, revision);

  const won = await win('wolf-king', 'mot', now);
  assert.ok(won.loot && won.first);
  assert.deepEqual(won.encounters.done, ['tuyet-lang-vuong']);
  assert.equal(won.revision, revision + 1);
  assert.match((await enter('wolf-king')).message, /đã tan/);
  assert.equal((await enter('ledger')).ok, true);

  // Vào trước 0 giờ, tới lúc thắng thì ngày mới đã rút lại đúng nơi đó.
  const tomorrow = now + dayMs;
  await put(player => { player.journeys[encounterJourney] = {day:dailyDay(tomorrow), places:['tuyet-lang-vuong', 'kiem-tu-an-gia', 'ta-hanh'], done:[]}; });
  const late = await win('ledger', 'hai', now, tomorrow);
  assert.ok(late.loot);
  assert.deepEqual(late.encounters.done, []);
  const fresh = await win('ledger', 'ba', tomorrow, tomorrow);
  assert.ok(fresh.loot, 'lượt của ngày mới còn nguyên');
  assert.deepEqual(fresh.encounters.done, ['kiem-tu-an-gia']);
});

test('Phòng trên máy chủ gửi lúc vào trận khi báo thắng', async () => {
  const strong = drawn(['tuyet-lang-vuong'], {tier:'truc-co-9'}), {map, x, y} = storyScenes['wolf-king'].place;
  const slots = ['kiem-khi', 'thien-kiem-tram', 'kim-lang-phe', 'luong-nghi-hoi-kiem'];
  const progress = {...snapshotPlayer(strong), skills:{learned:slots, slots}};
  const sent = [], commands = [], ws = {readyState:1, OPEN:1, bufferedAmount:0}, actor = {accountId:5, map, name:'Thử', health:{hp:10}, state:{x, y}};
  const rooms = createTowerRooms({players:new Map([[ws, actor]]), send:(_, message) => sent.push(message),
    store:async (id, command) => { commands.push(command); return {ok:true, progress}; }});
  const start = Date.now(), attacks = ['basic-attack', 'heaven-sword', 'basic-attack', 'moon-sword'];
  await rooms.request(ws, actor, {request:1, command:{type:'story', scene:'wolf-king'}}, start);
  const {runId} = sent[0].result;
  let now = start;
  for (let i = 1; i <= 2400 && rooms.active(ws); i++) {
    rooms.input(ws, {runId, x:0, y:0, act:attacks[i % attacks.length]}, now += 50);
    rooms.tick(now);
    await Promise.resolve();
  }
  const win = commands.find(({type}) => type === 'story-win');
  assert.ok(win, sent.at(-1)?.result?.message);
  assert.deepEqual([win.scene, win.runId, win.startedAt], ['wolf-king', runId, start]);
  assert.ok(now > start);
});

test('Nơi ngoài vòng rút lúc nào cũng mở, hỏi mỗi khung hình không cần giờ', () => {
  assert.equal(encounterState(roamer(), 'mac-tam', at(1)), 'open');
  assert.equal(encounterState(roamer(), 'ta-hanh'), 'quiet');
  assert.equal(openToday(roamer(), 'escort'), true);
  assert.equal(openToday(drawn(['ta-hanh']), 'ta-hanh'), true);
});
