import {restoreSpirit} from '../src/characters/linh-thu.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, rm} from 'node:fs/promises';
import {createServer} from 'node:http';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import WebSocket from 'ws';
import {createAccountApi} from '../scripts/accounts.mjs';
import {seedLegacyAccounts} from './helpers/seed.js';
import {attachPresence} from '../scripts/presence.mjs';
import {calculateHitDamage} from '../src/skills/combat-stats.js';
import {phaPhongKiemEffect, phaPhongKiemSkill} from '../src/skills/pha-phong-kiem.js';
import {createPresenceTimeline} from '../src/net/presence-timeline.js';
import {createRemoteRenderer, presence} from '../src/net/presence.js';
import {swordVisuals,costumeSwordVisuals} from '../src/characters/sword-visuals.js';
import {techniques} from '../src/skills/sword-combo.js';
import {dashLanding} from '../src/net/pvp-rules.js';
import {canWalk as lakeCanWalk} from '../src/maps/lien-vu/layout.js';
import {directions} from '../src/characters/directions.js';
import {arenaTargetAt, meleeTargetAt, observeGroundDash} from '../scripts/pvp-dash.mjs';
import {createSwordActionBuffer} from '../src/skills/sword-action-buffer.js';
import {arenaPosition, createArenaPrediction} from '../src/net/arena-motion.js';
import {createSwordsman} from '../src/characters/swordsman.js';

function open(port, account) {
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`, account ? {headers:{'X-Test-Account':account}} : undefined);
  const inbox = [];
  ws.on('message', data => inbox.push(JSON.parse(data)));
  return new Promise(resolve => ws.on('open', () => resolve({ws, inbox,
    send:data => ws.send(JSON.stringify(data)),
    next:(match, ms = 1500) => new Promise((done, fail) => {
      const started = Date.now();
      const look = () => {
        const index = inbox.findIndex(match);
        if (index >= 0) return done(inbox.splice(index, 1)[0]);
        if (Date.now() - started > ms) return fail(new Error('hết giờ chờ tin nhắn'));
        setTimeout(look, 10);
      };
      look();
    })
  })));
}

test('Snapshot PvP nội suy theo nhịp máy chủ, đứng yên khi thiếu mẫu và đặt lại khi dịch chuyển tức thời', () => {
  const timeline = createPresenceTimeline();
  const first = {x:100,y:50, f:0};
  const second = {x:118,y:56, f:[0,1,.04]};
  timeline.push(first, 1000, 200);
  timeline.push(second, 1060, 280);
  assert.deepEqual(timeline.sample(320), {state:first, age:.03, x:109, y:53});
  assert.deepEqual(timeline.sample(370), {state:second, age:.02, x:118, y:56});
  timeline.push({x:2000,y:60}, 1120, 390);
  assert.equal(timeline.sample(390).x, 2000);
});

test('Mẫu PvP đến muộn chỉ tăng đệm hiển thị, không tua vị trí nhân vật ngược lại', () => {
  const timeline = createPresenceTimeline();
  timeline.push({x:100,y:0},1000,200);
  timeline.push({x:110,y:0},1060,260);
  const before = timeline.sample(345).x;
  timeline.push({x:130,y:0},1180,355);
  assert.ok(timeline.sample(355).x >= before);
  assert.equal(timeline.sample(540).x,130);
});

test('Nhân vật từ xa vừa đi ngang vừa tung chiêu, giữ hướng kiếm và nhịp chân riêng',t=>{
  const timeline=createPresenceTimeline();
  const state={x:0,y:0,d:2,sc:['sword-sweep',2,.1]};
  timeline.push(state,100,100);
  timeline.push({...state,x:20},160,160);
  presence.remotes().set('remote',{timeline,state,shown:{x:0,y:0}});
  t.after(()=>presence.remotes().delete('remote'));
  const images=Object.fromEntries(Object.keys({...swordVisuals,...costumeSwordVisuals}).map(id=>[id,{dataset:{}}]));
  const renderer=createRemoteRenderer({},images,{reducedEffects:{matches:true}},.225);
  renderer.update(.016,220);
  const [actor]=renderer.actors();
  assert.equal(actor.castingPose.action,'sword-sweep');
  assert.equal(actor.castingPose.direction,2);
  assert.equal(actor.hero.moveDirection,1);
  assert.equal(actor.hero.stride,10);
  renderer.update(.016,1800);
  assert.equal(actor.castingPose,undefined);
});

test('Tàn ảnh Phá Phong Kiếm từ xa giữ hướng nhắm và biến mất khi hết nhịp',t=>{
  const timeline=createPresenceTimeline();
  const state={x:100,y:100,d:1,sl:[1,.10,.96,.28]};
  timeline.push(state,100,100);
  timeline.push({...state,x:148,y:114},160,160);
  presence.remotes().set('remote',{timeline,state,shown:{x:100,y:100}});
  t.after(()=>presence.remotes().delete('remote'));
  const images=Object.fromEntries(Object.keys({...swordVisuals,...costumeSwordVisuals}).map(id=>[id,{dataset:{}}]));
  const renderer=createRemoteRenderer({},images,{reducedEffects:{matches:false}},.225);
  renderer.update(.016,220);
  const [actor]=renderer.actors();
  const [ghost]=actor.combat.dashGhosts;
  assert.equal(ghost.swordLunge,true);
  assert.deepEqual(ghost.swordAim,{x:.96,y:.28});
  assert.ok(ghost.progress>0 && ghost.progress<1);
  renderer.update(.4,620);
  assert.equal(actor.combat.dashGhosts.length,0);
});

test('Máy chủ chỉ truyền tư thế chiêu đã duyệt, Hộ Thể không xóa tư thế đang vận kiếm',async t=>{
  const server=createServer();
  const service=attachPresence(server,async()=>({
    stats:{maxHp:500,maxQi:60,maxStamina:100,attack:20,defense:0},
    learnedSkills:['thien-kiem-liet-dia','kiem-khi-ho-the']
  }));
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const [caster,observer]=await Promise.all([open(server.address().port),open(server.address().port)]);
  t.after(()=>{ caster.ws.close();observer.ws.close();service.close();server.close(); });
  const m='sa-mac';
  observer.send({t:'s',m,x:300,y:300,d:1});
  caster.send({t:'s',m,x:500,y:500,d:2,sc:['sword-sweep',-1,.1]});
  const initial=await observer.next(e=>e.t==='w' && e.p.length);
  assert.equal(initial.p[0].sc,undefined);
  caster.send({t:'heaven-sword',m,x:600,y:500});
  caster.send({t:'grc',m});
  await observer.next(e=>e.t==='grd');
  const frame=await observer.next(e=>e.t==='w' && e.p[0]?.gd);
  assert.deepEqual(frame.p[0].sc.slice(0,2),['heaven-sword',1]);
  assert.ok(frame.p[0].sc[2]>=0);
  await observer.next(e=>e.t==='w' && e.p[0]?.gd && !e.p[0].sc);
});

test('Server giữ đường lướt đã tính nếu mất mẫu giữa đường và xét đòn theo lúc lệnh đến', () => {
  const first = {x:80,y:900,da:[-1,0]};
  const dash = observeGroundDash(first,undefined,undefined,1000,lakeCanWalk);
  const next = {x:74,y:900,da:[-1,.09]};
  assert.equal(observeGroundDash(next,first,dash,1090,lakeCanWalk),dash);
  const history = [{at:1000,x:first.x,y:first.y,dash},{at:1090,x:next.x,y:next.y,dash},
    {at:1240,x:45,y:900}];
  assert.deepEqual(meleeTargetAt(history,1130),{position:history[1],point:dash.landing,dodging:true});
  assert.deepEqual(meleeTargetAt(history,1226),{position:history[1],point:dash.landing,dodging:false});
  assert.equal(meleeTargetAt(history,1240).point,history[2]);
});

test('Liên Vụ Đàm: đổi hướng không trôi thêm theo hướng cũ, thả phím dừng trong vài pixel', () => {
  let x = 1;
  const {hero, move} = createSwordsman([1000,970], lakeCanWalk, () => false, {axes:() => ({x,y:0})},
    undefined, undefined, undefined, undefined, undefined, undefined, () => true);
  for (let frame = 0; frame < 12; frame++) move(1/60);
  const before = hero.x;
  x = -1;
  move(1/60);
  assert.ok(hero.x < before);
  assert.equal(hero.direction,-1);
  for (let frame = 0; frame < 12; frame++) move(1/60);
  const release = hero.x;
  x = 0;
  for (let frame = 0; frame < 40; frame++) move(1/60);
  assert.ok(release - hero.x > 0 && release - hero.x < 3);
  assert.equal(hero.stride,0);
});

test('Liên Vụ Đàm: tọa độ xác nhận giữ người chơi trước tường, bù vị trí một lần', () => {
  const blocked = arenaPosition(lakeCanWalk,{x:407,y:1455},{x:407,y:1502},[1310,1848]);
  assert.ok(blocked.y >= 1466 && blocked.y <= 1469 && lakeCanWalk(blocked.x,blocked.y));
  assert.deepEqual(arenaPosition(lakeCanWalk,{x:1000,y:970},{x:1065,y:970},[1310,1848]),{x:1065,y:970});
  const prediction = createArenaPrediction(), hero = {x:1050,y:970};
  const first = prediction.sent(hero.x,hero.y);
  const second = prediction.sent(hero.x,hero.y);
  prediction.acknowledge([first,1045,970]);
  for (let frame = 0; frame < 30; frame++) prediction.correct(hero,lakeCanWalk,1/60);
  prediction.acknowledge([second,1045,970]);
  for (let frame = 0; frame < 30; frame++) prediction.correct(hero,lakeCanWalk,1/60);
  assert.ok(Math.abs(hero.x - 1045) < .3);
});

test('Liên Vụ Đàm: chốt tại nhịp va chạm, lướt sau nhịp hoặc lướt về phía đòn vẫn trúng', () => {
  const stand = {at:1000,x:1060,y:970};
  const start = {at:1050,x:1060,y:970};
  const dash = observeGroundDash({...start,da:[-2,0]},undefined,undefined,start.at,lakeCanWalk);
  const move = {at:1120,x:1060,y:958,dash};
  const history = [stand,{...start,dash},move];
  assert.deepEqual(arenaTargetAt(history,1040,lakeCanWalk).point,stand);
  const early = arenaTargetAt(history,1140,lakeCanWalk);
  assert.equal(early.dodging,true);
  assert.deepEqual(early.origin,{x:1060,y:970});
  assert.ok(early.point.y < 955);
  const incoming = observeGroundDash({x:1060,y:945,da:[2,0]},undefined,undefined,start.at,lakeCanWalk);
  const into = arenaTargetAt([{at:1050,x:1060,y:945,dash:incoming}],1110,lakeCanWalk);
  assert.ok(Math.abs(into.point.y - 980) <= 15);
  const run = arenaTargetAt([stand,{at:1060,x:1060,y:990}],1030,lakeCanWalk);
  assert.deepEqual(run.point,{x:1060,y:980});
});

test('Hàng đợi kỹ năng thử lại trong cửa thi triển và huỷ khi quá hạn hoặc rời PvP', () => {
  let now = 0, attempts = 0, ready = false, online = true;
  const actions = createSwordActionBuffer({swordActionBuffer:action => action === 'sword-domain' ? .16 : 0},
    () => online, () => now);
  const cast = () => { attempts++; return ready; };
  actions.queue('basic-attack',cast);
  actions.flush();
  assert.equal(attempts,0);
  actions.queue('sword-domain',cast);
  actions.flush();
  ready = true;
  now = 90;
  actions.flush();
  actions.flush();
  assert.equal(attempts,2);
  actions.queue('sword-domain',cast);
  now = 250;
  actions.flush();
  actions.queue('sword-domain',cast);
  online = false;
  actions.flush();
  assert.equal(attempts,2);
});

test('Lướt tại Liên Vụ Đàm dừng trước mép bản đồ và chân đình', () => {
  const shore = dashLanding(35,900,directions[-1],0,lakeCanWalk);
  assert.equal(shore.blocked,true);
  assert.ok(shore.x >= 16 && shore.x < 19);
  const pavilion = dashLanding(407,1455,directions[2],0,lakeCanWalk);
  assert.equal(pavilion.blocked,true);
  assert.ok(pavilion.y >= 1466 && pavilion.y <= 1469);
  assert.deepEqual(dashLanding(1000,970,directions[1],0,lakeCanWalk),{x:1065,y:970,blocked:false});
});

test('Kiếm Khí xét vùng chém trên server, giữ đúng nhịp và không tính lặp một đòn', async t => {
  const server = createServer();
  const presence = attachPresence(server, async () => undefined, undefined, {movementLimit:false});
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => { presence.close(); server.close(); });
  const clients = await Promise.all(Array.from({length:3}, () => open(server.address().port)));
  t.after(() => { for (const client of clients) client.ws.close(); });
  const [attacker, front, side] = clients;
  const m = 'lien-vu';
  const move = (client, x, y, extra) => client.send({t:'s', m,x,y,d:1,...extra});
  const melee = () => attacker.send({t:'melee', m});
  const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
  for (const client of clients) client.send({t:'map',m});
  await delay(2550);
  move(front, 550, 500);
  move(side, 521, 550);
  move(attacker, 500, 500, {f:[0,1,.08]});
  await attacker.next(message => message.t === 'w' && message.p.length === 2);
  melee();
  await delay(90);
  assert.equal(attacker.inbox.some(message => message.t === 'hit'), false);

  move(front, 550, 500);
  await attacker.next(message => message.t === 'w' && message.p.some(player => player.x === 550));
  move(attacker, 500, 500, {f:[0,1,techniques[0].strike]});
  melee();
  melee();
  const hit = await front.next(message => message.t === 'hit');
  const confirmed = await attacker.next(message => message.t === 'hit');
  assert.equal(confirmed.v, hit.v);
  assert.equal(hit.d, 1);
  await delay(100);
  assert.equal(attacker.inbox.some(message => message.t === 'hit'), false);

  move(front, 550, 500, {da:[1,0]});
  await attacker.next(message => message.t === 'w' && message.p.some(player => player.da));
  move(attacker, 500, 500, {f:[1,1,techniques[1].strike]});
  melee();
  await attacker.next(message => message.t === 'melee-result' && message.result === 'miss' && message.i === 1);
  await front.next(message => message.t === 'melee-result' && message.result === 'dodge' && message.i === 1);
  assert.equal(attacker.inbox.some(message => message.t === 'hit'), false);

  move(front, 600, 500, {da:[-1,0]});
  await attacker.next(message => message.t === 'w' && message.p.some(player => player.x === 600 && player.da));
  move(attacker, 500, 500, {f:[2,1,techniques[2].strike]});
  melee();
  const enteringHit = await front.next(message => message.t === 'hit');
  assert.equal(enteringHit.v, hit.v);
  assert.ok(enteringHit.hp < hit.hp);
  assert.equal(enteringHit.down,undefined);

  move(front, 35, 900, {da:[-1,0]});
  await attacker.next(message => message.t === 'w' && message.p.some(player => player.x === 35 && player.da));
  move(attacker, 100, 900, {f:[0,-1,techniques[0].strike]});
  melee();
  const wallHit = await front.next(message => message.t === 'hit');
  assert.equal(wallHit.v, hit.v);
  assert.equal(wallHit.d,-1);

  // The next two swings connect with the same player as the first one.
  for (const i of [1,2]) {
    await delay(i === 1 ? 200 : 360);
    move(front,35,900,{da:0});
    await attacker.next(message => message.t === 'w' && message.p.some(player => player.id === hit.v && !player.da));
    move(attacker,100,900,{f:[i,-1,techniques[i].strike]});
    melee();
    const result = await front.next(message => message.t === 'hit' && message.i === i);
    assert.equal(result.down,i === 2 ? 400 : undefined);
  }
  attacker.inbox.length = 0;
  move(front,45,900,{da:[1,0],j:[4,.1]});
  const down = await attacker.next(message => message.t === 'w' && message.p.some(player => player.id === hit.v && player.sn));
  const downPlayer = down.p.find(player => player.id === hit.v);
  assert.equal(downPlayer.x,35);
  assert.equal(downPlayer.da,0);
  assert.equal(downPlayer.j,undefined);
  await attacker.next(message => message.t === 'w' && message.p.some(player => player.id === hit.v && !player.sn));
  move(front,45,900,{da:[1,0]});
  await attacker.next(message => message.t === 'w' && message.p.some(player => player.id === hit.v && player.x === 45 && player.da));
});

test('Thông báo phẩm Thượng đến mọi map sau khi server lưu và không lặp lại khi gửi lại', async t => {
  const folder = await mkdtemp(join(tmpdir(), 'luyen-kiem-forge-'));
  const seeded = await seedLegacyAccounts(folder, [{username:'kiem_thu', progress:{equipment:{materials:{fang:4}}}}]);
  const api = await createAccountApi(join(folder, 'game.sqlite'), seeded.file, {databaseUrl:null});
  const server = createServer((req, res) => api(req, res, req.url));
  const presence = attachPresence(server, api.identify);
  api.onUpperGradeCrafted = presence.announceForge;
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    presence.close();
    await new Promise(resolve => server.close(resolve));
    api.close();
    await rm(folder, {recursive:true, force:true});
  });
  const {port} = server.address();
  const first = await open(port), second = await open(port);
  first.send({t:'map', m:'tong-mon'});
  second.send({t:'map', m:'rung-tuyet'});
  await Promise.all([first.next(event => event.m === 'tong-mon'), second.next(event => event.m === 'rung-tuyet')]);
  const cookie = seeded.cookies.kiem_thu;
  const call = (path, method, body) => fetch(`http://127.0.0.1:${port}/api/${path}`, {
    method, headers:{'Content-Type':'application/json', ...(cookie && {Cookie:cookie})},
    body:body && JSON.stringify(body)
  });

  const rolls = [0, .99];
  t.mock.method(Math, 'random', () => rolls.shift() ?? 0);
  const request = {revision:1, recipeId:'hoang-tung-moc-weapon', mode:'forge'};
  const response = await call('forge', 'POST', request);
  assert.equal(response.status, 200);
  const {revision, result, equipment} = await response.json();
  assert.equal(result.item.gradeId, 'thuong');
  assert.ok(equipment.inventory.includes(result.item.id));
  const notices = await Promise.all([first, second].map(client => client.next(event => event.t === 'forge-news')));
  assert.deepEqual(notices, Array(2).fill({t:'forge-news', username:'kiem_thu', item:result.item.name}));
  assert.equal((await call('forge', 'POST', request)).status, 409);
  const sale = await call('forge/sell', 'POST', {revision, itemId:result.item.id});
  const sold = await sale.json();
  assert.equal(sold.currency.linhThach, 20);
  assert.ok(!sold.equipment.inventory.includes(result.item.id));
  assert.ok([first, second].every(client => !client.inbox.some(event => event.t === 'forge-news')));
});

test('đòn PvP được server kiểm tra rồi mới trừ máu', async t => {
  const server = createServer();
  const presence = attachPresence(server, async () => undefined, undefined, {movementLimit:false});
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => { presence.close(); server.close(); });
  const {port} = server.address();
  const a = await open(port), b = await open(port);
  t.after(() => { a.ws.close(); b.ws.close(); });

  for (const player of [a, b]) player.send({t:'map', m:'sa-mac'});
  a.send({t:'s', m:'sa-mac', x:500, y:500, d:1, st:0, f:0, da:0, w:null});
  b.send({t:'s', m:'sa-mac', x:560, y:500, d:-1, st:0, f:0, da:0, w:null});
  const seen = await a.next(m => m.t === 'w' && m.p.length === 1);
  const victim = seen.p[0];
  assert.equal(victim.h, victim.mh);

  // Chưa vung kiếm, hoặc mới vào map (đang được bảo vệ): không có tác dụng.
  a.send({t:'hit', v:victim.id, i:0});
  await new Promise(resolve => setTimeout(resolve, 2600));
  assert.equal(a.inbox.some(m => m.t === 'hit'), false);

  // Đứng quá xa so với tầm chiêu: không trúng.
  b.send({t:'s', m:'sa-mac', x:900, y:500, d:-1, st:0, f:0, da:0, w:null});
  a.send({t:'s', m:'sa-mac', x:500, y:500, d:1, st:0, f:[0, 1, .15], da:0, w:null});
  await new Promise(resolve => setTimeout(resolve, 80));
  a.send({t:'hit', v:victim.id, i:0});
  await new Promise(resolve => setTimeout(resolve, 150));
  assert.equal(a.inbox.some(m => m.t === 'hit'), false);

  // Trong tầm, đang ra đúng chiêu: trúng, trừ máu theo công thức chung.
  b.send({t:'s', m:'sa-mac', x:560, y:500, d:-1, st:0, f:0, da:0, w:null});
  await new Promise(resolve => setTimeout(resolve, 80));
  a.send({t:'hit', v:victim.id, i:0});
  const hit = await b.next(m => m.t === 'hit');
  assert.equal(hit.v, victim.id);
  assert.ok(hit.dmg > 0);
  assert.equal(hit.hp, victim.mh - hit.dmg);
  for (const client of [a,b]) {
    client.send({t:'meditate', m:'sa-mac', active:true, request:1});
    const rejected = await client.next(event => event.t === 'meditation-state' && event.request === 1);
    assert.equal(rejected.active, false);
    assert.equal(rejected.reason, 'combat');
    assert.ok(rejected.wait > 0 && rejected.wait <= 5000);
  }

  // Báo trùng một đòn: chỉ tính một lần.
  a.send({t:'hit', v:victim.id, i:0});
  await new Promise(resolve => setTimeout(resolve, 120));
  assert.equal(b.inbox.some(m => m.t === 'hit'), false);

  // Lướt ra khỏi vùng chém: né được, không mất máu.
  a.send({t:'s', m:'sa-mac', x:500, y:500, d:1, st:0, f:[1, 1, .15], da:0, w:null});
  await new Promise(resolve => setTimeout(resolve, 80));
  b.send({t:'s', m:'sa-mac', x:575, y:500, d:1, st:0, f:0, da:[1, 0], w:null});   // vừa lướt ra xa (điểm dừng ~640)
  await new Promise(resolve => setTimeout(resolve, 20));
  a.send({t:'hit', v:victim.id, i:1});
  await new Promise(resolve => setTimeout(resolve, 150));
  assert.equal(b.inbox.some(m => m.t === 'hit'), false);

  // Lướt vào trong vùng chém: vẫn trúng.
  b.send({t:'s', m:'sa-mac', x:600, y:500, d:-1, st:0, f:0, da:[-1, .02], w:null});
  await new Promise(resolve => setTimeout(resolve, 300));
  a.send({t:'s', m:'sa-mac', x:500, y:500, d:1, st:0, f:[2, 1, .15], da:0, w:null});
  await new Promise(resolve => setTimeout(resolve, 80));
  b.send({t:'s', m:'sa-mac', x:600, y:500, d:-1, st:0, f:0, da:[-1, .02], w:null});
  await new Promise(resolve => setTimeout(resolve, 20));
  a.send({t:'hit', v:victim.id, i:2});
  const dashedIn = await b.next(m => m.t === 'hit');
  assert.ok(dashedIn.dmg > 0);
  b.send({t:'s', m:'sa-mac', x:560, y:500, d:-1, st:0, f:0, da:0, w:null});
  await new Promise(resolve => setTimeout(resolve, 300));

  // Chém tiếp tới khi gục.
  let last = hit;
  for (let round = 0; round < 80 && !last.ko; round++) {
    const index = round % 3;
    a.send({t:'s', m:'sa-mac', x:500, y:500, d:1, st:0, f:[index, 1, .15], da:0, w:null});
    await new Promise(resolve => setTimeout(resolve, 100));
    a.send({t:'hit', v:victim.id, i:index});
    last = await b.next(m => m.t === 'hit');
  }
  assert.equal(last.ko, true);
  assert.equal(last.hp, 0);
  const down = await b.next(m => m.t === 'w' && m.me?.ko === 1);
  assert.equal(down.me.h, 0);
  // 3 giây sau hồi sinh đầy máu (client tự truyền tống về Tông Môn).
  const back = await b.next(m => m.t === 'w' && m.me?.ko === 0, 4000);
  assert.equal(back.me.h, back.me.mh);
});

test('Tông Môn chặn đánh người và bỏ qua sát thương client tự báo', async t => {
  const server = createServer();
  const presence = attachPresence(server, async () => undefined);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => { presence.close(); server.close(); });
  const {port} = server.address();
  const a = await open(port), b = await open(port);
  t.after(() => { a.ws.close(); b.ws.close(); });
  for (const player of [a, b]) player.send({t:'map', m:'tong-mon'});
  b.send({t:'s', m:'tong-mon', x:560, y:500, d:-1, st:0, f:0, da:0, w:null});
  const victim = (await a.next(m => m.t === 'w' && m.p.length === 1)).p[0];
  await new Promise(resolve => setTimeout(resolve, 2600));
  a.send({t:'s', m:'tong-mon', x:500, y:500, d:1, st:0, f:[0, 1, .15], da:0, w:null});
  await new Promise(resolve => setTimeout(resolve, 80));
  a.send({t:'hit', v:victim.id, i:0});
  await new Promise(resolve => setTimeout(resolve, 200));
  assert.equal(b.inbox.some(m => m.t === 'hit'), false);

  b.inbox.length=0;
  b.send({t:'hurt',dmg:30});
  const health=await b.next(m=>m.t==='w' && m.me);
  assert.equal(health.me.h,victim.mh);
  assert.equal(health.me.ko,0);
});

test('lưu tiến độ mới thì chỉ số PK cập nhật ngay', async t => {
  const server = createServer();
  const presence = attachPresence(server, async () => ({name:'thanh_van', stats:{maxHp:100, maxQi:60, maxStamina:100, attack:10, defense:3}}));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => { presence.close(); server.close(); });
  const a = await open(server.address().port);
  t.after(() => a.ws.close());
  a.send({t:'map', m:'sa-mac'});
  a.send({t:'s', m:'sa-mac', x:500, y:500, d:1, st:0, f:0, da:0, w:null});
  await a.next(m => m.t === 'w' && m.me?.mh === 100);
  presence.updateStats('thanh_van', {stats:{maxHp:118, maxQi:66, maxStamina:120, attack:14, defense:11}, realm:'Luyện Khí', power:200});
  const updated = await a.next(m => m.t === 'w' && m.me?.mh === 118);
  assert.equal(updated.me.h, 118);
});

async function mountDuel(t, support, map='lien-vu', deer) {
  let offset = 0;
  const clock = Date.now.bind(Date);
  t.mock.method(Date, 'now', () => clock() + offset);
  const stats = {maxHp:1000, maxQi:60, maxStamina:100, attack:140, defense:0};
  const crane = {id:'hac', tier:4, deployed:true, attributes:{guard:10, life:0},
    skills:['vu-ho','thanh-phong','dan-phong'], support};
  // Ở Sa Mạc đứng phía nam, ngoài tầm Hậu Thổ Thạch Quân.
  const y = map==='sa-mac' ? 900 : 970;
  const profiles = {
    attacker:{accountId:1, name:'attacker', stats, learnedSkills:['kiem-vuc'], location:{map,x:1000,y}},
    victim:{accountId:2, name:'victim', stats, crane:deer?undefined:crane, deer, location:{map,x:1040,y}}
  };
  const server = createServer();
  const presence = attachPresence(server, req => profiles[req.headers['x-test-account']], undefined, {strictTravel:true});
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  const {port} = server.address();
  const [attacker,victim] = await Promise.all([open(port,'attacker'),open(port,'victim')]);
  t.after(async () => {
    attacker.ws.terminate();
    victim.ws.terminate();
    await presence.close();
    await new Promise(resolve => server.close(resolve));
  });
  for (const client of [attacker,victim]) client.send({t:'map',m:map});
  const initial = await victim.next(event => event.t==='w' && event.p.length===1);
  const other=(await attacker.next(event => event.t==='w' && event.p.length===1)).p[0];
  assert.equal((initial.me.deerSupport??initial.me.craneSupport)?.id,deer && !deer.deployed?undefined:support);
  assert.equal(deer?other.lc:other.hc,deer?(deer.deployed?deer.tier:undefined):4);
  offset += 3000;
  async function cast() {
    victim.send({t:'crane-support',m:map});
    return (await victim.next(event => event.t==='crane-support')).message;
  }
  async function strike() {
    offset += 300;
    attacker.send({t:'s',m:map,x:1000,y,d:1,f:[0,1,techniques[0].strike]});
    attacker.send({t:'hit',v:initial.me.id,i:0});
    return victim.next(event => event.t==='hit');
  }
  return {attacker,victim,cast,strike,advance:ms=>{ offset+=ms; },
    update:mount=>presence.updateStats('victim',{stats,...mount})};
}

const combatDeer={id:'loc',tier:4,deployed:true,skills:['bang-doc','van-bo'],skill:'bang-doc',
  attributes:{agility:0,spirit:0,stamina:0},gearOn:[]};

test('Hai người chơi thấy cùng một linh thú, không thể gửi lệnh cưỡi để kích hoạt con thứ hai',async t=>{
  const map='lien-vu';
  const deer={...combatDeer,spirit:restoreSpirit({}),name:'Ngọc Lộc',level:20};
  const {victim,attacker,update,strike}=await mountDuel(t,undefined,map,deer);
  update({tiger:{id:'ho',tier:4,skills:['loi-anh'],skill:'loi-anh',attributes:{},gearOn:[]}});
  victim.send({t:'s',m:map,x:1040,y:970,mt:'bach-ho',cm:'bach-ho'});
  const hit=await strike();
  assert.ok(hit.dmg<50 && hit.dmg>=45);
  const {me}=await victim.next(e=>e.me?.spiritPet?.hp<e.me?.spiritPet?.max);
  assert.equal(me.spiritPet.name,'Ngọc Lộc');
  assert.equal(me.tigerSupport,undefined);
  const peer=await attacker.next(e=>e.p?.some(p=>p.lc===4 && p.spiritPet?.hp===me.spiritPet.hp));
  assert.ok(peer.p.every(p=>!p.mt&&!p.tc));
});

test('Băng Dốc khi Lộc xuất chiến tăng tốc sau đòn PvP và không thể bỏ hồi chiêu bằng cách đổi sang Hạc',async t=>{
  const {attacker,victim,strike,advance,update}=await mountDuel(t,'bang-doc','lien-vu',combatDeer);
  assert.equal((await strike()).dmg,50);
  const boosted=await victim.next(e=>e.me?.deerBoost===1.18);
  assert.equal(boosted.me.deerSupport.duration,15000);
  assert.equal(boosted.me.deerSupport.effect.duration,3000);
  await attacker.next(e=>e.t==='w' && e.p.some(other=>other.lc===4 && other.deerBoost===1.18));
  advance(3200);
  await victim.next(e=>!e.me?.deerBoost && e.me?.deerSupport?.remaining>0 && !e.me.deerSupport.effect);
  update({deer:{...combatDeer,deployed:false},crane:{id:'hac',tier:4,deployed:true,attributes:{life:0},
    skills:['vu-ho'],support:'vu-ho'}});
  await victim.next(e=>!e.me?.deerSupport && e.me?.craneSupport?.remaining>0);
});

test('Vân Bộ tôn trọng choáng, thời lượng, thiên phú, Chuông Linh Lộc và lệnh thu về',async t=>{
  const deer={...combatDeer,skill:'van-bo',trait:2,talent:2,attributes:{agility:0,spirit:5,stamina:10},
    gear:{chuong:2},gearOn:['chuong']};
  const {attacker,victim,advance,update}=await mountDuel(t,'van-bo','sa-mac',deer);
  attacker.send({t:'sdc',m:'sa-mac',c:1,pvp:true});
  await victim.next(e=>e.t==='sdc');
  advance(800);
  await victim.next(e=>e.me?.deerSupport?.blocked);
  advance(700);
  const boosted=await victim.next(e=>e.me?.deerBoost===1.13);
  assert.equal(boosted.me.deerSupport.effect.duration,5780);
  assert.equal(boosted.me.deerSupport.duration,14860);
  update({deer:{...deer,deployed:false}});
  await victim.next(e=>e.me && !e.me.deerSupport && !e.me.deerBoost);
});

test('Linh Lộc chưa xuất chiến không thể dùng kỹ năng bằng gói cưỡi cũ',async t=>{
  const deer={...combatDeer,tier:2,deployed:false,skills:['bang-doc']};
  const {victim,strike}=await mountDuel(t,'bang-doc','lien-vu',deer);
  const ride=(mt,q)=>victim.send({t:'s',m:'lien-vu',x:1040,y:970,mt,q});
  ride('van-loc',1);
  await strike();
  await victim.next(e=>e.me?.h===950 && !e.me.deerSupport);
  ride('linh-loc',2);
  await strike();
  await victim.next(e=>e.me?.h===900 && !e.me.deerSupport && !e.me.deerBoost);
});

test('Vũ Hộ chặn sát thương PvP sau khi giao chiến, trừ khiên từng đòn và chỉ trừ máu phần dư', async t => {
  const {victim,strike,advance} = await mountDuel(t,'vu-ho');
  assert.equal((await strike()).dmg,50);
  const shield = await victim.next(e => e.me?.craneSupport?.effect?.shield===80);
  assert.equal(shield.me.craneSupport.duration,22000);
  const first = await strike();
  assert.deepEqual([first.dmg,first.craneAbsorbed,first.hp,first.ko],[0,50,950,false]);
  await victim.next(e => e.me?.craneSupport?.effect?.shield===30);
  const second = await strike();
  assert.deepEqual([second.dmg,second.craneAbsorbed,second.hp],[20,30,930]);
  await victim.next(e => e.me?.h===930 && !e.me.craneSupport.effect && e.me.craneSupport.remaining>0);
  advance(22000);
  await strike();
  await victim.next(e=>e.me?.craneSupport?.effect?.shield===80);
  advance(4800);
  assert.equal((await strike()).dmg,50);
});

test('Thanh Phong dùng được sau choáng Kiếm Vực, giải chậm một lần và tăng tốc khi đang giao chiến', async t => {
  const {attacker,victim,advance} = await mountDuel(t,'thanh-phong','sa-mac');
  attacker.send({t:'sdc',m:'sa-mac',c:1,pvp:true});
  await victim.next(e => e.t==='sdc');
  advance(800);
  await victim.next(e => e.t==='status' && e.slow>0);
  await victim.next(e => e.me?.craneSupport?.blocked);
  advance(700);
  await victim.next(e => e.t==='status' && e.cleanseSlow);
  const boosted = await victim.next(e => e.me?.craneBoost && e.me.craneSupport?.effect?.id==='thanh-phong');
  assert.equal(boosted.me.craneSupport.duration,14000);
  advance(3300);
  await victim.next(e => !e.me?.craneBoost && e.me?.craneSupport?.remaining>0 && !e.me.craneSupport.effect);
  assert.equal(victim.inbox.some(e => e.cleanseSlow),false);
});

test('Dẫn Phong trở về một lần sau khi trúng đòn PvP, kiểm tra tầm và giữ thời gian hồi', async t => {
  const {victim,cast,strike} = await mountDuel(t,'dan-phong');
  assert.equal((await strike()).dmg,50);
  await victim.next(e=>e.me?.craneSupport?.returning);
  const move = (x,q) => victim.send({t:'s',m:'lien-vu',x,y:970,q});
  move(1145,1);
  assert.match(await cast(),/quá xa/);
  move(1100,2);
  const marked = await victim.next(e => e.me?.motion?.[1]===1100 && e.me.craneSupport.returning);
  assert.match(await cast(),/Đã về/);
  const returned = await victim.next(e => e.t==='position-correction' && e.teleport);
  assert.deepEqual([returned.x,returned.y],[1040,970]);
  move(1100,3); // Gói vị trí đang trên đường đến máy chủ khi nhân vật quay về.
  const after = await victim.next(e => e.me?.motion && !e.me.craneSupport.returning && e.me.craneSupport.remaining>0);
  assert.equal(after.me.motion[1],1040);
  victim.send({t:'s',m:'lien-vu',x:1050,y:970,q:4,teleport:returned.teleport});
  await victim.next(e => e.me?.motion?.[1]===1050);
  assert.ok(after.me.craneSupport.remaining>0 && after.me.craneSupport.remaining<=marked.me.craneSupport.remaining);
  await strike();
  await victim.next(e=>e.me?.h===900 && !e.me.craneSupport.returning && e.me.craneSupport.remaining>0);
});

test('Liên Vụ Đàm xét vị trí trước và sau Dẫn Phong, bỏ qua đoạn dịch chuyển tức thời', () => {
  const trail = [{at:1000,x:1100,y:970},{at:1050,x:1040,y:970,teleport:true}];
  assert.equal(arenaTargetAt(trail,1049,lakeCanWalk).point.x,1100);
  assert.equal(arenaTargetAt(trail,1050,lakeCanWalk).point.x,1040);
});

test('Phá Phong Kiếm dùng quãng lao đã đi, trúng một lần và có hồi chiêu trong PvP', async t => {
  let offset = 0;
  const clock = Date.now.bind(Date);
  t.mock.method(Date, 'now', () => clock() + offset);
  const stats = {maxHp:100, maxQi:60, maxStamina:100, attack:10, defense:3};
  const profiles = {
    attacker:{name:'attacker', stats, learnedSkills:[phaPhongKiemSkill.id]},
    victim:{name:'victim', stats}
  };
  const server = createServer();
  const presence = attachPresence(server, async req => profiles[req.headers['x-test-account']]);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    presence.close();
    await new Promise(resolve => server.close(resolve));
  });

  const {port} = server.address();
  const [attacker, victim] = await Promise.all([open(port,'attacker'), open(port,'victim')]);
  const map = 'sa-mac';
  const move = (client, x, sl = false, y = 500) => client.send({t:'s', m:map, x, y, d:1, sl});
  const launch = (aim = {}) => attacker.send({t:'sword-lunge', m:map, d:1, ...aim});
  const seen = (x, match = () => true) => victim.next(event => event.t === 'w' &&
    event.p.some(other => other.n === 'attacker' && other.x === x && match(other)));
  move(attacker,500);
  move(victim,552);
  await attacker.next(event => event.t === 'w' && event.p.length === 1);
  offset = 3000;

  move(attacker,500,true);
  launch();
  const started = await seen(500,other => other.sl);
  assert.equal(started.p[0].da, 0);
  assert.deepEqual(started.p[0].sl.slice(2), [1,0]);
  offset += 80;
  move(attacker,520,true);
  assert.equal((await seen(520)).me.h, 100);

  move(attacker,530,true);
  const hit = await victim.next(event => event.t === 'hit');
  assert.equal(hit.s, 'sword-lunge');
  assert.equal(hit.dmg, calculateHitDamage(phaPhongKiemEffect.damageMultiplier,stats.attack,stats.defense));
  move(attacker,550,true);
  await seen(550);
  move(attacker,578);
  assert.equal((await seen(578,other => !other.sl)).me.h, hit.hp);

  move(attacker,500,true);
  launch();
  offset += 80;
  move(attacker,570,true);
  assert.equal((await seen(570,other => !other.sl)).me.h, hit.hp);
  assert.equal(victim.inbox.some(event => event.t === 'hit'), false);

  offset += phaPhongKiemSkill.cooldown * 1000;
  move(victim,649,false,543);
  await attacker.next(event => event.t === 'w' && event.p.some(other => other.x === 649));
  move(attacker,500,true);
  launch({ax:.96,ay:.28});
  const aimed = await seen(500,other => other.sl);
  assert.deepEqual(aimed.p[0].sl.slice(2), [.96,.28]);
  offset += 80;
  move(attacker,630,false,538);
  const aimedHit = await victim.next(event => event.t === 'hit');
  assert.equal(aimedHit.hp, hit.hp - hit.dmg);
});

test('Mộc hồi máu chậm tự động khi giao chiến online và máy chủ bỏ yêu cầu dùng chiêu Mộc cũ', async t => {
  let offset = 0;
  const clock = Date.now.bind(Date);
  t.mock.method(Date, 'now', () => clock() + offset);
  const server = createServer();
  const stats = {maxHp:100, maxQi:60, maxStamina:100, attack:10, defense:3};
  const profiles = {
    thanh_van:{accountId:1,name:'thanh_van', stats, spiritRoots:{awakened:true, rootIds:['moc'], primaryId:'moc'}},
    mac_linh:{accountId:2,name:'mac_linh', stats, spiritRoots:{awakened:true, rootIds:['moc'], primaryId:'moc'}}
  };
  const presence = attachPresence(server, async req => profiles[req.headers['x-test-account']],{
    readHealth:id=>id===1?{hp:65,lastCombatAt:Date.now()}:undefined,
    saveHealth:async()=>{}
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => { presence.close(); server.close(); });
  const {port} = server.address();
  const [healer, duelist, guest] = await Promise.all([open(port, 'thanh_van'), open(port, 'mac_linh'), open(port)]);
  const map = 'sa-mac';
  function move(player, x, f = 0) {
    player.send({t:'s', m:map, x, y:500, d:1, st:0, f});
  }
  move(healer, 650);
  move(duelist, 560);
  move(guest, 500);
  await guest.next(m => m.t === 'w' && m.p.length === 2);
  offset = 3000;
  const ready = await guest.next(m => m.t === 'w' && m.me.safe === 0 && m.p.length === 2);
  const targetId = ready.p.find(player => player.n === 'mac_linh').id;

  move(healer, 650);
  move(duelist, 560);
  move(guest, 500);
  const guestHealthy=await guest.next(m=>m.t==='w' && m.me.h===100);
  assert.equal(guestHealthy.me.h,guestHealthy.me.mh);

  move(guest, 500, [0, 1, .15]);
  guest.send({t:'hit', v:targetId, i:0});
  const hit = await duelist.next(m => m.t === 'hit');
  assert.equal(hit.hp, 97);
  await duelist.next(m => m.t === 'w' && m.me.h === 98);
  healer.send({t:'spirit-heal', m:map, amount:1000});
  const after = await healer.next(m => m.t === 'w' && m.me.h > 65 && m.me.h < m.me.mh);
  assert.equal(after.me.spiritHeal, undefined);
  assert.equal(healer.inbox.some(m => m.t === 'spirit-heal-effect'), false);
});

test('Thiền tiếp tục hồi máu trên máy chủ khi khách không gửi thêm trạng thái', async t => {
  let offset = 0;
  const clock = Date.now.bind(Date);
  t.mock.method(Date, 'now', () => clock() + offset);
  const server = createServer();
  const presence = attachPresence(server,async req=>({accountId:req.headers['x-test-account']??'observer'}),{
    readHealth:id=>id==='player'?{hp:50,hurtAt:Date.now(),lastCombatAt:Date.now()}:undefined,
    saveHealth:async()=>{}
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    presence.close();
    await new Promise(resolve => server.close(resolve));
  });

  const {port} = server.address();
  const player = await open(port,'player'), observer = await open(port,'observer');
  const map = 'rung-tuyet';
  const resting = {t:'s', m:map, x:500, y:500, d:1, st:0};
  const setMeditating = (active, request) => {
    player.send({t:'meditate', m:map, active, request});
    return player.next(event => event.t === 'meditation-state' && event.request === request).catch(()=>assert.fail('Thiếu xác nhận thiền '+request));
  };
  observer.send({t:'map', m:map});
  player.send(resting);
  const hurt = await player.next(event=>event.t==='w' && event.me.h===50).catch(()=>assert.fail('Thiếu HP lúc vào bản đồ'));
  const rejected = await setMeditating(true, 1);
  assert.equal(rejected.active, false);
  assert.equal(rejected.reason, 'combat');
  assert.ok(rejected.wait > 0 && rejected.wait <= 5000);

  offset = 6000;
  assert.equal((await setMeditating(true, 2)).active, true);
  await observer.next(event => event.t === 'w' && event.p.some(other => other.meditating)).catch(()=>assert.fail('Thiếu trạng thái thiền của người bên cạnh'));
  offset = 7200;
  const recovered = await player.next(event => event.t === 'w' && event.me.h >= hurt.me.h + event.me.mh * .1).catch(()=>assert.fail('Thiếu hồi máu khi đang thiền'));
  assert.equal(recovered.me.meditating, true);
  assert.ok(recovered.me.h < recovered.me.mh);
  offset = 20_000;
  const full = await player.next(event => event.t === 'w' && event.me.h === event.me.mh && event.me.meditating).catch(()=>assert.fail('Thiền không hồi đầy máu'));

  player.send({...resting, x:502, st:2});
  await observer.next(event => event.t === 'w' && event.p.some(other => other.x === 502 && !other.meditating)).catch(()=>assert.fail('Thiếu trạng thái dừng thiền khi di chuyển'));
  assert.equal((await setMeditating(true, 3)).active, true);
  assert.equal((await setMeditating(false, 4)).active, false);
  assert.equal((await setMeditating(true, 5)).active, true);
  player.send({...resting,x:505,st:3});
  await player.next(event=>event.t==='w' && event.at>=full.at && event.me.meditating===false).catch(()=>assert.fail('Thiếu trạng thái nhân vật dừng thiền'));

  offset = 26_000;
  assert.equal((await setMeditating(true, 7)).active, true);
  player.send({t:'map', m:'tong-mon'});
  const changedMap = await player.next(event => event.t === 'w' && event.m === 'tong-mon').catch(()=>assert.fail('Thiếu xác nhận đổi bản đồ'));
  assert.equal(changedMap.me.meditating, false);
});

test('Hồi sinh do máy chủ truyền tống về Tông Môn, kể cả khi trình duyệt của người gục không chạy game', async t => {
  let offset = 0;
  const clock = Date.now.bind(Date);
  t.mock.method(Date, 'now', () => clock() + offset);
  const server = createServer();
  const presence = attachPresence(server,async req=>({accountId:req.headers['x-test-account']}),{
    readHealth:id=>id==='victim'?{hp:0,deadUntil:Date.now()+3000}:undefined,
    saveHealth:async()=>{}
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => { presence.close(); server.close(); });
  const {port} = server.address();
  const watcher = await open(port,'watcher'), victim = await open(port,'victim');
  t.after(() => { watcher.ws.close(); victim.ws.close(); });
  watcher.send({t:'s', m:'sa-mac', x:500, y:500, d:1, st:0});
  victim.send({t:'s', m:'sa-mac', x:560, y:500, d:-1, st:0});
  await watcher.next(m => m.t === 'w' && m.p.length === 1);
  await victim.next(m => m.t === 'w' && m.me?.ko === 1);

  // Hết 3 giây: lệnh truyền tống đến ngay, người cùng Sa Mạc không còn thấy người vừa hồi sinh.
  offset = 3200;
  const respawn = await victim.next(m => m.t === 'respawn');
  assert.deepEqual([respawn.m, respawn.x, respawn.y], ['tong-mon', 1700, 1095]);
  watcher.inbox.length = 0;
  await watcher.next(m => m.t === 'w');
  assert.equal((await watcher.next(m => m.t === 'w')).p.length, 0);

  // Tab bị khuất rồi mở lại: tin vị trí cũ ở Sa Mạc bị bỏ qua và được nhắc truyền tống lần nữa.
  offset = 4500;
  victim.inbox.length = 0;
  victim.send({t:'s', m:'sa-mac', x:560, y:500, d:-1, st:0});
  await victim.next(m => m.t === 'respawn');
  await new Promise(resolve => setTimeout(resolve, 150));
  assert.equal(watcher.inbox.filter(m => m.t === 'w').at(-1).p.length, 0);

  // Trình duyệt đã về Tông Môn: đi lại bình thường, sau đó vẫn sang Sa Mạc được.
  victim.send({t:'map', m:'tong-mon'});
  victim.send({t:'s', m:'tong-mon', x:1700, y:1095, d:1, st:0});
  const home = await victim.next(m => m.t === 'w' && m.m === 'tong-mon');
  assert.equal(home.me.ko, 0);
  victim.send({t:'s', m:'sa-mac', x:600, y:500, d:1, st:0});
  await watcher.next(m => m.t === 'w' && m.p.length === 1);
});

test('Hồi sinh ghi vị trí Tông Môn xuống kho và chặn bản lưu cũ ghi đè khi trình duyệt chưa chuyển', async t => {
  let offset = 0;
  const clock = Date.now.bind(Date);
  t.mock.method(Date, 'now', () => clock() + offset);
  const saved = [];
  const server = createServer();
  const presence = attachPresence(server, async () => ({accountId:7, username:'nan_nhan', name:'Nạn Nhân',location:{map:'rung-tuyet',x:445,y:316}}), {
    readHealth:async ()=>({hp:0,deadUntil:Date.now()+3000}),
    saveHealth:async () => {},
    saveLocation:async (accountId, location) => { saved.push([accountId, {...location}]); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => { presence.close(); server.close(); });
  const victim = await open(server.address().port);
  t.after(() => victim.ws.close());
  victim.send({t:'map',m:'rung-tuyet',request:1});
  await victim.next(m=>m.t==='travel-result' && m.position);
  await victim.next(m => m.t === 'w');
  assert.equal(presence.pendingRespawn(7), undefined);
  await victim.next(m => m.t === 'w' && m.me?.ko === 1);

  offset = 3200;
  await victim.next(m => m.t === 'respawn');
  await new Promise(resolve => setTimeout(resolve, 50));
  assert.deepEqual(saved, [[7, {map:'tong-mon', x:1700, y:1095}]]);
  // Chưa xác nhận về Tông Môn: bản lưu từ trình duyệt cũ phải bị ghi đè vị trí.
  assert.deepEqual(presence.pendingRespawn(7), {map:'tong-mon', x:1700, y:1095});
  assert.equal(presence.pendingRespawn(8), undefined);
  victim.send({t:'map', m:'tong-mon'});
  victim.send({t:'s', m:'tong-mon', x:1700, y:1095, d:1, st:0});
  await new Promise(resolve => setTimeout(resolve, 100));
  assert.equal(presence.pendingRespawn(7), undefined);
});

test('Máy chủ không cho dịch chuyển tức thời ngoài trường đấu', async t => {
  const server = createServer();
  const presence = attachPresence(server, async () => undefined);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => { presence.close(); server.close(); });
  const [runner, watcher] = await Promise.all([open(server.address().port), open(server.address().port)]);
  t.after(() => { runner.ws.close(); watcher.ws.close(); });
  for (const client of [runner, watcher]) client.send({t:'map', m:'sa-mac'});
  runner.send({t:'s', m:'sa-mac', x:500, y:500, d:1, st:0});
  watcher.send({t:'s', m:'sa-mac', x:300, y:300, d:1, st:0});
  await watcher.next(m => m.t === 'w' && m.p.some(p => p.x === 500));
  runner.send({t:'s', m:'sa-mac', x:1900, y:500, d:1, st:0});
  const seen = await watcher.next(m => m.t === 'w' && m.p.some(p => p.x !== 500));
  const x = seen.p.find(p => p.x !== 500).x;
  assert.ok(x > 500 && x <= 500 + 260, `x = ${x}`);
});

const testDungeonRooms=(positionFor,preview=false)=>({
  play:async()=>({status:200}),
  enterDungeonRun:async()=>true,
  dungeonRun:async account=>({preview,id:account==='other'?'second-room':'first-room',
    expiresAt:Date.now()+60_000,position:positionFor(account)})
});

test('Băng Mạch chỉ mở thẳng Hồ Lõi cho phòng thử boss của admin local',async t=>{
  const {rooms,spawn,iceVeinMapId:m}=await import('../src/maps/dong-bang-mach/layout.js');
  const server=createServer();
  const multiplayer=attachPresence(server,req=>{
    const name=req.headers['x-test-account'];
    return {name,accountId:name,localAdmin:name==='admin',play:{}};
  },testDungeonRooms(()=>undefined),{strictTravel:true});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(async()=>{await multiplayer.close();await new Promise(resolve=>server.close(resolve));});
  for(const name of ['admin','member']){
    const peer=await open(server.address().port,name);
    peer.send({t:'map',m:'tong-mon',request:1});
    await peer.next(e=>e.t==='travel-result' && e.position);
    peer.send({t:'map',m,request:2,preview:'boss'});
    const result=await peer.next(e=>e.t==='travel-result' && e.request===2);
    const preview=name==='admin';
    assert.deepEqual(result.position,preview?{x:rooms.lake.x,y:rooms.lake.y+170}:{x:spawn[0],y:spawn[1]});
    assert.deepEqual(result.iceProgress,{crystal:preview,bats:preview?3:0,camp:preview});
    const {trial}=await peer.next(e=>e.trial);
    assert.ok(Number.isFinite(trial.remaining) && trial.remaining>0);
  }
});

test('Băng Mạch đồng bộ truyền lực Tinh Trụ, ngắt khi rời bệ và chỉ mở cổng của phòng đủ người',async t=>{
  const {crystalPads,chargeMs}=await import('../src/maps/dong-bang-mach/crystal-pads.js');
  const m='dong-bang-mach',server=createServer();
  const [a,b]=crystalPads(2);
  const multiplayer=attachPresence(server,req=>{
    const name=req.headers['x-test-account'];
    return {accountId:name,name,play:{}};
  },testDungeonRooms(name=>name==='right'?b:a,true));
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(async()=>{await multiplayer.close();await new Promise(resolve=>server.close(resolve));});
  const connect=async name=>{
    const peer=await open(server.address().port,name);
    peer.send({t:'map',m});
    await peer.next(e=>e.iceBats);
    // Client claims about its coordinates and the open gate are ignored.
    peer.send({t:'s',m,q:1,d:1,move:[0,0],...crystalPads(1)[0],iceProgress:{crystal:true}});
    return peer;
  };
  const [left,right,other]=await Promise.all(['left','right','other'].map(connect));
  const ritual=e=>e.me?.iceProgress?.ritual;
  const charging=e=>ritual(e)?.charge>0;
  const first=await left.next(charging);
  assert.equal(ritual(first).mask,3);
  const same=await right.next(e=>e.at===first.at);
  assert.deepEqual(ritual(first),ritual(same));
  for(let q=2;q<5;q++) {
    right.send({t:'s',m,q,d:2,move:[0,0],to:[b.x,b.y+40]});
    await new Promise(resolve=>setTimeout(resolve,110));
  }
  const exit=await left.next(e=>e.at>first.at && ritual(e)?.mask===1);
  assert.deepEqual(ritual(exit),{required:2,mask:1,durationMs:chargeMs,charge:0});
  for(let q=5;q<8;q++){
    right.send({t:'s',m,q,d:2,move:[0,0],to:[b.x,b.y]});
    await new Promise(resolve=>setTimeout(resolve,110));
  }
  const resumed=await left.next(e=>e.at>exit.at && charging(e));
  await new Promise(resolve=>{right.ws.once('close',resolve);right.ws.close();});
  const alone=await left.next(e=>e.at>resumed.at && ritual(e)?.required===1);
  assert.deepEqual(ritual(alone),{required:1,mask:0,durationMs:chargeMs,charge:0});
  const back=await connect('right');
  const start=await left.next(e=>e.at>alone.at && ritual(e)?.mask===3);
  assert.equal(ritual(start).charge,0);
  const opened=await left.next(e=>e.me?.iceProgress?.crystal,chargeMs+1500);
  assert.ok(opened.at-start.at>=chargeMs);
  assert.deepEqual((await back.next(e=>e.at===opened.at)).me.iceProgress,{crystal:true,bats:0,camp:false});
  const separate=await other.next(e=>e.at===opened.at);
  assert.equal(separate.me.iceProgress.crystal,false);
  assert.deepEqual(ritual(separate),{required:1,mask:0,durationMs:chargeMs,charge:0});
});

test('Hồ Lõi: kéo hướng Phá Phong Kiếm giữ quãng cố định, bấm nhanh vẫn lao qua boss',async t=>{
  const m='dong-bang-mach';
  const {home}=(await import('../src/maps/dong-bang-mach/boss-rules.js')).iceBoss;
  const {distance,passDistance}=phaPhongKiemEffect;
  const origin={x:home.x-distance,y:home.y};
  // Keep the boss in melee range of the observer so it stays at its spawn.
  const positionFor=name=>name==='tank'?{x:home.x-38,y:home.y}:origin;
  const server=createServer();
  const multiplayer=attachPresence(server,req=>{
    const name=req.headers['x-test-account'];
    return {accountId:name,name,play:{},location:{map:m,...positionFor(name)},learnedSkills:[phaPhongKiemSkill.id],
      stats:{attack:64,defense:25,maxHp:360,maxQi:120,maxStamina:120}};
  },testDungeonRooms(positionFor));
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(async()=>{ await multiplayer.close(); await new Promise(resolve=>server.close(resolve)); });
  const [tank,drag,tap,legacy]=await Promise.all(['tank','drag','tap','legacy'].map(name=>open(server.address().port,name)));
  for (const peer of [tank,drag,tap,legacy]) peer.send({t:'map',m});
  await Promise.all([tank,drag,tap,legacy].map(peer=>peer.next(event=>event.iceBoss)));
  const idle={t:'s',m,q:1,d:1,move:[0,0]};
  tank.send(idle);
  await tank.next(event=>event.iceBoss?.target==='tank');
  for (const peer of [drag,tap,legacy]) peer.send(idle);
  await tank.next(event=>event.p?.length===3);
  const launch={t:'sword-lunge',m,d:1,ax:1,ay:0};
  drag.send({...launch,manual:true,ax:.96,ay:.28});
  tap.send(launch);
  legacy.send({...launch,manual:'true'});
  const end=await tank.next(event=>event.p?.length===3 && event.p.every(actor=>!actor.sl && actor.x>origin.x));
  for (const actor of end.p) {
    const dx=actor.n==='drag' ? .96*distance : distance+passDistance;
    const dy=actor.n==='drag' ? .28*distance : 0;
    assert.ok(Math.hypot(actor.x-origin.x-dx,actor.y-origin.y-dy)<.01,actor.n);
  }
});

test('Hang Dơi Hàn Dực: đòn chém làm mất máu dơi trong phòng, cú lao gây chảy máu và không mở cổng Hồ Lõi', async t=>{
  const map='dong-bang-mach';
  const {iceBatCampEntrance:{x,y}}=await import('../src/maps/dong-bang-mach/bat-rules.js');
  const origin={x:x-42,y};
  const positionFor=name=>name==='observer'?{x:x-206,y:y+57}:origin;
  const server=createServer();
  const multiplayer=attachPresence(server,req=>{
    const name=req.headers['x-test-account'];
    return {accountId:name,name,play:{},location:{map,...positionFor(name)},
      stats:{attack:64,defense:12,maxHp:600,maxQi:120,maxStamina:120}};
  },testDungeonRooms(positionFor));
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(async()=>{ await multiplayer.close(); await new Promise(resolve=>server.close(resolve)); });
  const [fighter,observer,other]=await Promise.all(['fighter','observer','other'].map(name=>open(server.address().port,name)));
  for(const peer of [fighter,observer,other]) peer.send({t:'map',m:map});
  await Promise.all([fighter,observer,other].map(peer=>peer.next(m=>m.iceBats?.length===3)));
  const pose=(q,f=0)=>({t:'s',m:map,q,f,d:1,move:[0,0]});
  fighter.send(pose(1));
  observer.send(pose(1));
  other.send(pose(1));
  await fighter.next(m=>m.iceBats?.[0].phase==='windup').catch(()=>assert.fail('Thiếu nhịp báo đòn dơi'));
  fighter.send(pose(2,[0,1,.02]));
  await new Promise(resolve=>setTimeout(resolve,95));
  fighter.send(pose(3,[0,1,.159]));
  fighter.send({t:'melee',m:map});
  const hurtBat=m=>m.iceBats && m.iceBats[0].hp<m.iceBats[0].maxHp;
  const [local,shared]=await Promise.all([fighter,observer].map(peer=>peer.next(hurtBat)))
    .catch(()=>assert.fail('Thiếu sát thương đòn chém trong gói bãi dơi'));
  assert.equal(local.iceBats[0].hp,shared.iceBats[0].hp);
  assert.equal(local.iceBoss.phase,'idle');
  assert.deepEqual(local.me.iceProgress,{crystal:true,bats:0,camp:false});
  // Mỗi tổ đội có bãi dơi riêng: phòng khác không mất máu theo.
  const otherRun=await other.next(m=>m.iceBats && m.at>=local.at);
  assert.equal(otherRun.iceBats[0].hp,otherRun.iceBats[0].maxHp);
  const strike=await fighter.next(m=>m.me?.iceBatHit?.damage && m.me.iceBatBleed,4500)
    .catch(()=>assert.fail('Thiếu hiệu ứng trúng đòn dơi'));
  assert.equal(strike.me.iceBatHit.x,origin.x);
  assert.ok(Math.hypot(strike.me.iceBatHit.dx,strike.me.iceBatHit.dy)>.99 && strike.me.h<600);
  const bleed=await fighter.next(m=>m.me?.iceBatBleed && m.me.h<strike.me.h && m.at>=strike.at+700);
  assert.ok(bleed.me.iceBatBleed.remainingMs<strike.me.iceBatBleed.remainingMs);
});

test('Hồ Lõi: mỗi tổ đội có boss riêng và bỏ sát thương client khai', async t => {
  const map='dong-bang-mach';
  const {home,maxHp}= (await import('../src/maps/dong-bang-mach/boss-rules.js')).iceBoss;
  const {spawn}=await import('../src/maps/dong-bang-mach/layout.js');
  const server=createServer();
  const positionFor=name=>name==='teleport' ? undefined : name==='fighter'
    ? {x:home.x-100,y:home.y} : {x:home.x,y:home.y+330};
  const profile=req=>{
    const name=req.headers['x-test-account'];
    const point=positionFor(name);
    return name && {accountId:name,name,play:{},location:name==='teleport'?undefined:{map,...point},
      stats:{attack:64,defense:25,maxHp:360,maxQi:120,maxStamina:120}};
  };
  const multiplayer=attachPresence(server,profile,testDungeonRooms(positionFor));
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(async()=>{ await multiplayer.close(); await new Promise(resolve=>server.close(resolve)); });
  const port=server.address().port;
  const [fighter,watcher,teleport,other]=await Promise.all(['fighter','watcher','teleport','other'].map(name=>open(port,name)));
  for (const peer of [fighter,watcher,teleport,other]) peer.send({t:'map',m:map});
  await Promise.all([fighter,watcher,teleport,other].map(peer=>peer.next(m=>m.iceBoss)));
  let sequence=0;
  const pose=(x,y,f=0,move)=>({t:'s',m:map,q:++sequence,x,y,d:1,f,move});
  fighter.send(pose(home.x-100,home.y));
  watcher.send(pose(home.x,home.y+330));
  teleport.send(pose(home.x,home.y));
  other.send(pose(home.x,home.y));
  const initial=await watcher.next(m=>m.iceBoss && m.p.some(actor=>actor.n==='teleport'));
  assert.equal(initial.iceBoss.hp,maxHp);
  assert.equal(initial.p.find(actor=>actor.n==='teleport').x,spawn[0]);
  assert.equal(initial.p.find(actor=>actor.n==='teleport').y,spawn[1]);

  fighter.send({t:'hit',v:'ice-boss',i:0,damage:99999});
  fighter.send({t:'hurt',dmg:99999,n:'Hàn Băng Huyền Thú'});
  fighter.send(pose(home.x-100,home.y,[0,1,.158]));
  fighter.send({t:'melee',m:map});
  assert.equal((await fighter.next(m=>m.iceBoss && m.at>initial.at)).me.h,360);
  assert.equal((await watcher.next(m=>m.iceBoss && m.at>initial.at)).iceBoss.hp,maxHp);
  fighter.send(pose(home.x-100,home.y,0));
  fighter.send(pose(home.x-100,home.y,[0,1,.02]));
  await new Promise(resolve=>setTimeout(resolve,95));
  fighter.send(pose(home.x-100,home.y,[0,1,.159]));
  fighter.send({t:'melee',m:map});
  fighter.send({t:'melee',m:map});
  const damage=calculateHitDamage(.36,64,16,{direct:true});
  const [left,right]=await Promise.all([fighter,watcher].map(peer=>peer.next(m=>m.iceBoss?.hp!==undefined && m.iceBoss.hp<maxHp)));
  assert.equal(left.iceBoss.hp,maxHp-damage);
  assert.equal(right.iceBoss.hp,left.iceBoss.hp);
  // Phòng khác giữ boss đầy máu và không thấy người của đội này.
  const otherRun=await other.next(m=>m.iceBoss && m.at>=right.at);
  assert.equal(otherRun.iceBoss.hp,maxHp);
  assert.ok(!otherRun.p.some(actor=>actor.n==='fighter'));
  const hit=await fighter.next(m=>m.t==='ice-boss-result' && m.result==='hit',5500);
  assert.ok(hit.damage>0);
  assert.ok((await fighter.next(m=>m.iceBoss && m.me.h<360,4000)).me.h<360);
});

test('Băng Mạch chia sẻ ba ấn dơi giữa đồng đội và giữ nguyên khi người chơi kết nối lại',async t=>{
  const map='dong-bang-mach';
  const {createIceBatCamp}=await import('../scripts/pve-ice-bats.mjs');
  const homes=createIceBatCamp(()=>{}).map(bat=>bat.target());
  const positionFor=name=>{
    const home=homes[Number(name)];
    return home && {x:home.x-42,y:home.y};
  };
  const server=createServer();
  const multiplayer=attachPresence(server,req=>{
    const name=req.headers['x-test-account'];
    return {accountId:name,name,play:{},stats:{attack:5000,defense:12,maxHp:600,maxQi:120,maxStamina:120}};
  },testDungeonRooms(positionFor));
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(async()=>{await multiplayer.close();await new Promise(resolve=>server.close(resolve));});
  const connect=async name=>{
    const peer=await open(server.address().port,name);
    peer.send({t:'map',m:map});
    await peer.next(event=>event.iceBats);
    peer.send({t:'s',m:map,q:1,move:[0,0],d:1});
    return peer;
  };
  const [other,...team]=await Promise.all(['other','0','1','2'].map(connect));
  await team[0].next(event=>event.p?.length===2);
  for(const peer of team)peer.send({t:'s',m:map,q:2,move:[0,0],d:1,f:[0,1,.02]});
  await new Promise(resolve=>setTimeout(resolve,95));
  for(const peer of team){
    peer.send({t:'s',m:map,q:3,move:[0,0],d:1,f:[0,1,.159]});
    peer.send({t:'melee',m:map});
  }
  const finished=await Promise.all(team.map(peer=>peer.next(e=>e.me?.iceProgress?.bats===3)));
  for(const msg of finished)assert.deepEqual(msg.me.iceProgress,{crystal:true,bats:3,camp:false});
  const untouched=await other.next(e=>e.iceBats && e.at>=finished[0].at);
  assert.deepEqual(untouched.me.iceProgress,{crystal:false,bats:0,camp:false});
  await new Promise(resolve=>{team[0].ws.once('close',resolve);team[0].ws.close();});
  const back=await connect('0');
  assert.equal((await back.next(e=>e.iceBats)).me.iceProgress.bats,3);
});

test('Hồ Lõi: ba người cùng trận nhận đúng kết quả riêng của cùng một đòn', async t => {
  const map='dong-bang-mach';
  const server=createServer();
  const {iceBoss:{home:{x,y}}}=await import('../src/maps/dong-bang-mach/boss-rules.js');
  const spots={tank:{x:x-115,y},guard:{x:x-270,y:y+30},dodge:{x:x-70,y:y+220}};
  const multiplayer=attachPresence(server,req=>{
    const name=req.headers['x-test-account'];
    return {accountId:name,name,play:{},location:{map,...spots[name]},learnedSkills:['kiem-khi-ho-the'],
      stats:{attack:55,defense:35,maxHp:800,maxQi:100,maxStamina:110}};
  },testDungeonRooms(account=>spots[account]));
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(async()=>{ await multiplayer.close(); await new Promise(resolve=>server.close(resolve)); });
  const port=server.address().port;
  const [tank,guard,dodge]=await Promise.all(Object.keys(spots).map(name=>open(port,name)));
  for (const peer of [tank,guard,dodge]) peer.send({t:'map',m:map});
  await Promise.all([tank,guard,dodge].map(peer=>peer.next(m=>m.iceBoss)));
  const move=(peer,q,move)=>peer.send({t:'s',m:map,q,move,d:2});
  move(tank,1,[0,0]); move(guard,1,[0,0]); move(dodge,1,[0,0]);
  const first=await tank.next(m=>m.iceBoss?.phase==='windup');
  assert.equal(first.iceBoss.target,'tank');
  await new Promise(resolve=>setTimeout(resolve,2500));
  const report=await tank.next(m=>m.iceBoss?.phase==='windup' && m.iceBoss.attack?.kind==='swipe' && m.at>first.at+2200,5000);
  assert.equal(report.iceBoss.target,'tank');
  const attackId=report.iceBoss.attack.id;
  guard.send({t:'grc',m:map});
  move(dodge,2,[0,1]);
  const verdicts=await Promise.all([tank,guard,dodge].map(peer=>peer.next(m=>m.t==='ice-boss-result' &&
    m.attackId===attackId,2400)));
  assert.deepEqual(verdicts.map(m=>m.result),['hit','block','dodge']);
  assert.ok(verdicts[0].damage>0 && !verdicts[1].damage && !verdicts[2].damage);
  const observed=await tank.next(m=>m.at>=report.at && m.p?.some(actor=>actor.n==='dodge' && actor.y>spots.dodge.y));
  assert.ok(observed.p.find(actor=>actor.n==='dodge').y<spots.dodge.y+35);
});

test('Biển Bắc Minh: hai kết nối cùng nhận HP Côn, server bỏ qua vị trí và sát thương client tự khai', async t => {
  const map='bac-minh';
  const {kunBoss}=await import('../src/maps/bac-minh/boss-rules.js');
  const {spawn}=await import('../src/maps/bac-minh/layout.js');
  const {home,maxHp}=kunBoss;
  const server=createServer();
  const multiplayer=attachPresence(server,req=>{
    const name=req.headers['x-test-account'];
    const location=name==='fighter'?{map,x:home.x-151,y:home.y}:undefined;
    return {accountId:name,name,location,stats:{attack:64,defense:25,maxHp:360,maxQi:120,maxStamina:120}};
  },undefined,{bossSchedule:()=>({open:true,windowStart:0,closesAt:Date.now()+3_600_000,nextStart:0})});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(async()=>{ await multiplayer.close(); await new Promise(resolve=>server.close(resolve)); });
  const [fighter,watcher]=await Promise.all(['fighter','watcher'].map(name=>open(server.address().port,name)));
  let q=0;
  const pose=(f=0)=>({t:'s',m:map,q:++q,x:home.x-151,y:home.y,d:1,f});
  fighter.send({t:'map',m:map});
  watcher.send({t:'map',m:map});
  await new Promise(resolve=>setTimeout(resolve,100));
  fighter.send(pose());
  watcher.send(pose());
  const initial=await fighter.next(m=>m.kunBoss && m.p.some(actor=>actor.n==='watcher'));
  const observer=initial.p.find(actor=>actor.n==='watcher');
  assert.deepEqual([observer.x,observer.y],spawn);
  fighter.send({t:'hit',v:kunBoss.id,i:0,damage:99999});
  fighter.send({t:'hurt',dmg:99999,n:kunBoss.name});
  assert.equal((await fighter.next(m=>m.kunBoss && m.at>initial.at)).me.h,360);
  assert.equal((await watcher.next(m=>m.kunBoss && m.at>initial.at)).kunBoss.hp,maxHp);
  fighter.send(pose([0,1,.02]));
  await new Promise(resolve=>setTimeout(resolve,95));
  fighter.send(pose([0,1,.159]));
  fighter.send({t:'melee',m:map});
  fighter.send({t:'melee',m:map});
  const [a,b]=await Promise.all([fighter,watcher].map(peer=>peer.next(m=>m.kunBoss?.hp<maxHp)));
  assert.equal(a.kunBoss.hp,maxHp-calculateHitDamage(.36,64,19,{direct:true}));
  assert.equal(a.kunBoss.hp,b.kunBoss.hp);
  assert.ok(a.kunBoss.poise<a.kunBoss.guard);
  assert.equal(a.kunBoss.poise,b.kunBoss.poise);
  assert.equal(a.me.impact.amount,maxHp-a.kunBoss.hp);
  assert.equal(b.me.impact,undefined);
  assert.equal(a.kunBoss.attack.id,b.kunBoss.attack.id);
  // No idle snapshot in between the two first-stage attacks. The second
  // opener and strike arrive while strafing across the previous aim.
  await new Promise(resolve=>setTimeout(resolve,180));
  fighter.send({...pose([0,1,.016]),move:[0,1]});
  await new Promise(resolve=>setTimeout(resolve,120));
  fighter.send({...pose([0,1,techniques[0].strike]),move:[0,1]});
  fighter.send({t:'melee',m:map});
  const repeat=await watcher.next(m=>m.kunBoss?.hp<b.kunBoss.hp);
  assert.equal(repeat.kunBoss.hp,b.kunBoss.hp-calculateHitDamage(.36,64,19,{direct:true}));
  assert.ok(repeat.p.find(actor=>actor.n==='fighter').y>home.y);
});

test('Quy Nguyên ở Biển Bắc Minh: năm lần trúng được xác nhận, hai người thấy cùng tâm nổ', async t=>{
  const map='bac-minh';
  const {kunBoss:{home,maxHp}}=await import('../src/maps/bac-minh/boss-rules.js');
  const {convergence,fiveElements}=await import('../src/skills/five-elements.js');
  const x=home.x-151,y=home.y;
  const server=createServer();
  const multiplayer=attachPresence(server,req=>{
    const name=req.headers['x-test-account'];
    return {accountId:name,name,location:name==='fighter'?{map,x,y}:undefined,
      stats:{attack:64,defense:90,maxHp:2000,maxQi:120,maxStamina:120},
      spiritRoots:{awakened:true,convergenceAwakened:true,rootIds:fiveElements.map(({id})=>id)}};
  },undefined,{bossSchedule:()=>({open:true,windowStart:0,closesAt:Date.now()+3_600_000,nextStart:0})});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(async()=>{ await multiplayer.close(); await new Promise(resolve=>server.close(resolve)); });
  const [fighter,watcher]=await Promise.all(['fighter','watcher'].map(name=>open(server.address().port,name)));
  let q=0;
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  const pose=(f=0)=>({t:'s',m:map,q:++q,x,y,d:1,f});
  fighter.send({t:'map',m:map});
  watcher.send({t:'map',m:map});
  await wait(100);
  fighter.send(pose());
  watcher.send(pose());
  await fighter.next(m=>m.kunBoss?.hp===maxHp && m.p.some(actor=>actor.n==='watcher'));
  fighter.send(pose([0,1,.02]));
  await wait(95);
  fighter.send(pose([0,1,.159]));
  fighter.send({t:'melee',m:map});
  const normalHit=await fighter.next(m=>m.kunBoss?.hp<maxHp);
  assert.equal(normalHit.me.ng,undefined);
  fighter.send(pose());
  for (let step=1;step<=5;step++) {
    fighter.send(pose());
    fighter.send({t:'pve-cast',m:map,skill:'truy-phu',lock:true});
    const state=await fighter.next(m=>m.me?.ng===step,2500).catch(error=>{
      throw new Error(`Không nhận hành ${step}`,{cause:error});
    });
    if (step===5) {
      const burst=state.me.ngBurst;
      assert.deepEqual(burst.slice(0,2),[x,y]);
      const shared=await watcher.next(m=>m.p?.some(actor=>actor.ngBurst?.[2]===burst[2]));
      assert.deepEqual(shared.p.find(actor=>actor.ngBurst?.[2]===burst[2]).ngBurst.slice(0,3),burst.slice(0,3));
      const before=await fighter.next(m=>m.me?.ng===5 && m.me.ngBurst?.[2]===burst[2] && m.me.ngBurst[3]>=300);
      const result=await fighter.next(m=>m.me?.ngCooldown>0 && m.kunBoss?.hp<before.kunBoss.hp && m.me?.ngBurst?.[2]===burst[2],convergence.lifeMs);
      assert.equal(result.kunBoss.hp,before.kunBoss.hp-calculateHitDamage(convergence.damage,64,19,{direct:false}));
      assert.ok(result.me.ngCooldown>29_700 && result.me.ngCooldown<=30_000);
    } else {
      // Allow the last Hỏa tick to land before the fifth hit, so the HP difference is the burst alone.
      await wait(convergence.stepMs+(step===4?650:35));
    }
  }
});

test('Hổ Vồ sau đòn PvP đồng bộ với người khác, thu Hổ không xóa hồi chiêu',async t=>{
  const {attacker,victim,update,strike}=await mountDuel(t,'bang-doc','lien-vu',combatDeer);
  const tiger={...combatDeer,id:'ho',skills:['ho-vo'],skill:'ho-vo'};
  update({deer:null,tiger});
  await victim.next(e=>e.me?.tigerSupport?.id==='ho-vo');
  assert.equal((await strike()).dmg,50);
  const {me}=await victim.next(e=>e.me?.tigerBoost===1.25);
  assert.equal(me.tigerSupport.duration,15000);
  assert.equal(me.tigerSupport.effect.duration,2400);
  await attacker.next(e=>e.t==='w' && e.p.some(p=>p.tc===4 && p.tigerBoost===1.25));
  update({tiger:{...tiger,deployed:false},deer:combatDeer});
  await victim.next(e=>e.me?.deerSupport?.remaining>0 && !e.me.tigerBoost && !e.me.tc);
});

test('Côn xuất chiến chặn sát thương PvP và đồng bộ hiệu lực với cả hai người chơi',async t=>{
  const {attacker,victim,strike,update}=await mountDuel(t,'vu-ho');
  const skill='huyen-thuy-giap';
  update({crane:null,kun:{...combatDeer,id:'kun',skill,skills:[skill]}});
  await attacker.next(event=>event.p?.some(other=>other.kc===4 && !other.hc));
  assert.equal((await strike()).dmg,50);
  await victim.next(event=>event.me?.kunSupport?.effect?.shield===100);
  const hit=await strike();
  assert.deepEqual([hit.dmg,hit.hp],[0,950]);
  await victim.next(event=>event.me?.kunSupport?.effect?.shield===50);
  await strike();
  await victim.next(event=>event.me?.kunSupport?.remaining>0 && !event.me.kunSupport.effect);
});

test('Linh thú · hai phía thấy Hổ Thế khi chủ vào PvP, không có đòn phản kích từ Hổ',async t=>{
  const {update,strike,attacker,victim,advance}=await mountDuel(t,'bang-doc','lien-vu',combatDeer);
  const tiger={id:'ho',tier:5,level:35,deployed:true,skills:[],attributes:{},gearOn:[],name:'Thần Hổ',spirit:restoreSpirit({})};
  update({deer:null,tiger});
  const opening=await strike();
  const self=await victim.next(e=>e.me?.spiritPet?.events?.some(v=>v.i===0));
  const peer=await attacker.next(e=>e.p?.some(p=>p.spiritPet?.events?.some(v=>v.i===0)));
  assert.deepEqual(self.me.spiritPet.events,peer.p[0].spiritPet.events);
  assert.equal(peer.me.h,1000);
  assert.equal(opening.a,peer.me.id);
  for(const ms of [1700,2300,3000]){
    advance(ms);
    const previous=attacker.inbox.at(-1);
    const state=await attacker.next(e=>e.t==='w'&&e.p[0]?.tc===5&&attacker.inbox.indexOf(e)>attacker.inbox.indexOf(previous));
    assert.equal(state.me.h,1000);
    assert.ok(!attacker.inbox.some(e=>e.t==='hit'&&e.a===opening.v));
  }
});

for(const finish of [false,true])test(finish
  ? 'Trấn Uyên: hết giờ khi gục vẫn xem được tổng kết cho tới khi đóng trận'
  : 'Trấn Uyên: chết ở Ma Môn, sau 5 giây hồi đầy máu tại Tập kết và bảo hộ 3 giây',async t=>{
  const {tideId:m,gatheringMs}=await import('../src/maps/tran-uyen/event.js');
  const {approaches,spawn,zoneAt}=await import('../src/maps/tran-uyen/layout.js');
  const [x,y]=approaches[1][0];
  let offset=0;
  const clock=Date.now.bind(Date);
  t.mock.method(Date,'now',()=>clock()+offset);
  const server=createServer(),saved=[],windowStart=clock();
  const multiplayer=attachPresence(server,()=>({accountId:101,name:'Đạo hữu',location:{map:m,x,y:y+50},
    stats:{attack:60,defense:0,maxHp:1,maxQi:120,maxStamina:120}}),
    {saveLocation:async(id,pos)=>saved.push(pos),saveHealth:async()=>{}},
    {tideSchedule:()=>({open:true,windowStart,closesAt:windowStart+3_600_000,nextStart:windowStart+7_200_000})});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(async()=>{await multiplayer.close();server.close();});
  const peer=await open(server.address().port,'101');
  t.after(()=>peer.ws.close());
  peer.send({t:'map',m});
  const gathering=await peer.next(msg=>msg.tide?.status==='gather');
  offset=gatheringMs+100;
  const death=await peer.next(msg=>msg.me?.ko,5000);
  assert.ok(death.me.rallyIn>4800 && death.me.rallyIn<=5000,String(death.me.rallyIn));
  if(finish){
    const {resetMs}=await import('../src/maps/tran-uyen/event.js');
    offset+=death.tide.remaining+100;
    await peer.next(msg=>msg.t==='respawn' && msg.m===m);
    await peer.next(msg=>msg.tide?.reason==='timeout' && msg.me?.ko===0);
    offset+=resetMs;
    await peer.next(msg=>msg.t==='dungeon-denied' && msg.m===m);
    return;
  }
  offset+=4200;
  await peer.next(msg=>msg.me?.rallyIn<1000);
  assert.ok(!peer.inbox.some(msg=>msg.t==='respawn'));
  offset+=900;
  const revived=await peer.next(msg=>msg.t==='respawn');
  assert.equal(revived.m,m);
  assert.deepEqual([revived.x,revived.y],spawn);
  assert.equal(zoneAt(...spawn),'Tập kết');
  peer.send({t:'s',m,q:1,d:1,st:0,move:[0,0]});
  const alive=await peer.next(msg=>msg.me?.caveMotion?.[0]===1);
  assert.equal(alive.me.h,alive.me.mh);
  assert.equal(alive.me.safe,1);
  assert.deepEqual(alive.me.caveMotion.slice(1,3),spawn);
  assert.equal(alive.tide.event,gathering.tide.event);
  assert.equal(alive.tide.count,1);
  offset+=2450;
  peer.inbox.length=0;
  await peer.next(msg=>msg.me?.safe===1);
  offset+=650;
  peer.inbox.length=0;
  await peer.next(msg=>msg.me?.safe===0);
  assert.deepEqual(saved,[]);
});
