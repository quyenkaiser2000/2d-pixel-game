import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import WebSocket from 'ws';
import {publicProfile} from '../scripts/accounts.mjs';
import {attachPresence} from '../scripts/presence.mjs';
import {rootGrades} from '../src/characters/root-grade.js';
import {drawSpiritSmoke, smokeGrades, smokeReach} from '../src/effects/spirit-smoke.js';

test('Bậc Linh căn càng cao, luồng khí càng dày, càng đặc và càng rõ', () => {
  assert.equal(smokeGrades.length, rootGrades.length);
  for (let i = 1; i < smokeGrades.length; i++) for (const key of ['spread', 'layers', 'opacity']) assert.ok(smokeGrades[i][key] > smokeGrades[i - 1][key], `${i} ${key}`);
  // Dải khói gốc chạm 92% bán kính, nở thêm vẫn phải nằm trong khung dựng sẵn.
  assert.ok(.92 * (1 + smokeGrades.at(-1).spread) < smokeReach);
});

test('Bậc nào cũng chỉ chép ảnh hai lần mỗi khung hình, nét khói dày dựng một lần rồi dùng lại', t => {
  let built = 0;
  const pen = draws => new Proxy({}, {get:(_, name) => name === 'createConicGradient' ? () => ({addColorStop(){}}) : name === 'drawImage' ? (...args) => draws.push(args) : () => {}, set:() => true});
  globalThis.document = {createElement:() => { built++; return {getContext:() => pen([])}; }};
  t.after(() => delete globalThis.document);
  const atlas = {naturalWidth:1536, naturalHeight:256}, sizes = [];
  for (const grade of [0, 1, 2, 3, 4, 4, 4]) {
    const draws = [];
    drawSpiritSmoke(pen(draws), atlas, 3, 30, .4, 1, .8, grade);
    assert.equal(draws.length, 2);
    sizes.push(draws[0].at(-1));
  }
  assert.equal(built, 4);
  assert.equal(sizes[0], 60);
  assert.ok(sizes.slice(1).every(size => size === 60 * smokeReach));
});

test('Người đứng gần nhận đúng bậc từng hành khi có người ngồi thiền, toàn bậc Hạ thì không gửi thêm', async t => {
  const save = rootGrades => publicProfile({tier:'truc-co-4', spiritRoots:{awakened:true, rootIds:['moc', 'kim', 'hoa'], primaryId:'moc'},
    cultivation:{initiation:{learned:true, practiced:true, element:'dao-co', rootGrades}}});
  const profiles = {cao:save({kim:{grade:2}, hoa:{grade:1}}), ha:save()};
  const server = createServer();
  const presence = attachPresence(server, async req => { const id = req.headers['x-test-account']; return {accountId:id, name:id, ...profiles[id]}; });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const sockets = [];
  t.after(async () => {
    for (const ws of sockets) ws.terminate();
    presence.close();
    await new Promise(resolve => server.close(resolve));
  });
  const join = async id => {
    const ws = new WebSocket(`ws://127.0.0.1:${server.address().port}/ws`, {headers:{'x-test-account':id}}), inbox = [];
    sockets.push(ws);
    ws.on('message', data => inbox.push(JSON.parse(data)));
    await new Promise((resolve, reject) => { ws.once('open', resolve); ws.once('error', reject); });
    return {inbox, send:message => ws.send(JSON.stringify(message))};
  };
  const until = async (check, label) => {
    for (let i = 0; i < 200; i++) {
      const found = check();
      if (found) return found;
      await new Promise(resolve => setTimeout(resolve, 20));
    }
    assert.fail(label);
  };
  const map = 'rung-tuyet', cao = await join('cao'), ha = await join('ha');
  for (const [player, x] of [[cao, 500], [ha, 540]]) {
    player.send({t:'s', m:map, x, y:500, d:1, st:0});
    await until(() => player.inbox.some(event => event.t === 'w' && event.me), 'Chưa vào bản đồ');
    player.send({t:'meditate', m:map, active:true, request:1});
  }
  const seated = watcher => until(() => watcher.inbox.filter(event => event.t === 'w').at(-1)?.p.find(other => other.meditating), 'Thiếu người đang thiền');
  const high = await seated(ha), low = await seated(cao);
  assert.deepEqual([high.ngRoots, high.ngGrades], [['moc', 'kim', 'hoa'], [0, 2, 1]]);
  assert.deepEqual([low.ngRoots, low.ngGrades], [['moc', 'kim', 'hoa'], undefined]);
});
