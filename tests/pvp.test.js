import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, rm} from 'node:fs/promises';
import {createServer} from 'node:http';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import WebSocket from 'ws';
import {createAccountApi} from '../scripts/accounts.mjs';
import {attachPresence} from '../scripts/presence.mjs';

function open(port) {
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`);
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

test('Thông báo phẩm Thượng đến mọi map sau khi server lưu và không lặp lại khi gửi lại', async t => {
  const folder = await mkdtemp(join(tmpdir(), 'luyen-kiem-forge-'));
  const api = await createAccountApi(join(folder, 'game.sqlite'), undefined, {databaseUrl:null});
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
  let cookie;
  const call = (path, method, body) => fetch(`http://127.0.0.1:${port}/api/${path}`, {
    method, headers:{'Content-Type':'application/json', ...(cookie && {Cookie:cookie})},
    body:body && JSON.stringify(body)
  });
  const registered = await call('register', 'POST', {username:'kiem_thu', password:'test-password-123'});
  assert.equal(registered.status, 201);
  cookie = registered.headers.get('set-cookie').split(';')[0];
  const saved = await call('progress', 'PUT', {revision:0, progress:{equipment:{materials:{fang:4}}}});
  assert.equal(saved.status, 200);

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
  const presence = attachPresence(server, async () => undefined);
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
  for (let round = 0; round < 20 && !last.ko; round++) {
    const index = round % 3;
    a.send({t:'s', m:'sa-mac', x:500, y:500, d:1, st:0, f:[index, 1, .15], da:0, w:null});
    await new Promise(resolve => setTimeout(resolve, 270));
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

test('Tông Môn là vùng an toàn, quái đánh chết thì cũng gục', async t => {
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

  b.send({t:'hurt', dmg:30});
  const hurt = await b.next(m => m.t === 'w' && m.me?.h === victim.mh - 30);
  assert.equal(hurt.me.ko, 0);
  b.send({t:'hurt', dmg:1000000});
  await b.next(m => m.t === 'w' && m.me?.ko === 1 && m.me.h === 0);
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
