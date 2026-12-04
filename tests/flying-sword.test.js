import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import WebSocket from 'ws';
import {attachPresence} from '../scripts/presence.mjs';
import {createFlyingSwordCast, flyingSwordEffect, flyingSwordTiming, pickFlyingSwordTarget} from '../src/skills/flying-sword.js';

function run(cast, seconds, targets, hooks, step = 1 / 60) {
  for (let t = 0; t < seconds; t += step) cast.update(step, typeof targets === 'function' ? targets(cast.t) : targets, hooks);
}

test('Kết kiếm luân 20 thanh sau lưng rồi phóng thành tràng, người thi triển đứng vận chiêu đến khi thanh cuối rời vòng', () => {
  const cast = createFlyingSwordCast({x:100, y:100, axis:{x:1, y:0}, direction:1});
  assert.equal(cast.blades.length, 20);
  run(cast, .5, []);
  assert.ok(cast.blades.every(blade => blade.state === 'ring' && blade.z > 0));
  // Vòng đứng sau lưng: các thanh rải đều quanh tâm cao ~50.
  const heights = cast.blades.map(blade => blade.z);
  assert.ok(Math.max(...heights) > 80 && Math.min(...heights) < 20);
  run(cast, .2, []);
  const flying = cast.blades.filter(blade => blade.state !== 'ring').length;
  assert.ok(flying > 3 && flying < 20, `${flying} thanh đã rời vòng`);
  assert.equal(cast.busy(), true);
  run(cast, 1, []);
  assert.equal(cast.busy(), false);
  assert.ok(cast.blades.every(blade => blade.state !== 'ring'));
});

test('Đứng yên thì ăn trọn 20 thanh và vụ nổ cuối', () => {
  let hits = 0, blasts = [];
  const target = {key:'wolf', x:200, y:120};
  const cast = createFlyingSwordCast({x:100, y:100, axis:{x:1, y:0}, direction:1, target:() => target});
  run(cast, 3.2, [target], {hit:() => hits++, explode:(explosion, caught) => blasts.push(caught.map(c => c.key))});
  assert.equal(hits, 20);
  assert.deepEqual(blasts, [['wolf']]);
  const explosion = cast.events.find(event => event.type === 'explosion');
  assert.ok(Math.abs(explosion.t - flyingSwordTiming.explosion) < .02);
  assert.ok(cast.events.filter(event => event.type === 'mark').length === 20);
});

test('Mỗi thanh chốt vị trí lúc rời vòng: chạy liên tục thì kiếm cắm sau lưng và trượt, vụ nổ cũng trượt', () => {
  let hits = 0, blasted = 0;
  const target = {key:'p:x', x:180, y:100};
  const cast = createFlyingSwordCast({x:100, y:100, axis:{x:1, y:0}, direction:1, target:() => target});
  // Chạy dọc 140 đơn vị/giây kể từ lúc thanh đầu rời vòng.
  const running = t => {
    if (t > flyingSwordTiming.launch(0)) target.y = 100 + (t - flyingSwordTiming.launch(0)) * 140;
    return [target];
  };
  run(cast, 3.2, running, {hit:() => hits++, explode:(explosion, caught) => { blasted = caught.length; }});
  assert.equal(hits, 0);
  assert.equal(blasted, 0);
  // Điểm cắm nối thành vệt đuổi theo đường chạy.
  const points = cast.blades.map(blade => blade.to.y);
  assert.ok(points.every((y, index) => index === 0 || y >= points[index - 1]));
});

test('Không có mục tiêu thì cả tràng cắm vào vùng phía trước rồi nổ ở đó', () => {
  const cast = createFlyingSwordCast({x:100, y:100, axis:{x:0, y:1}, direction:2});
  run(cast, 3.2, []);
  for (const blade of cast.blades) assert.ok(blade.to.y > 160 && blade.to.y < 220 && Math.abs(blade.to.x - 100) < 20);
  const explosion = cast.events.find(event => event.type === 'explosion');
  assert.ok(explosion.y > 160);
});

test('Tự ngắm kẻ gần nhất phía trước, bỏ qua kẻ sau lưng và ngoài tầm', () => {
  const origin = {x:0, y:0}, axis = {x:1, y:0};
  const behind = {key:'a', x:-30, y:0}, far = {key:'b', x:400, y:0}, side = {key:'c', x:60, y:40}, front = {key:'d', x:90, y:0};
  assert.equal(pickFlyingSwordTarget(origin, axis, [behind, far, side, front]).key, 'c');
  assert.equal(pickFlyingSwordTarget(origin, axis, [behind, far]), undefined);
});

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

test('Máy chủ kiểm Ngự Kiếm Phi Hồng: đã học, hồi chiêu, vị trí lúc kiếm rời vòng, mỗi thanh một lần, vụ nổ', async t => {
  let offset = 0;
  const clock = Date.now.bind(Date);
  t.mock.method(Date, 'now', () => clock() + offset);
  const stats = {maxHp:400, maxQi:60, maxStamina:100, attack:40, defense:5};
  const profiles = {
    kiem_tu:{name:'kiem_tu', stats, learnedSkills:['kiem-khi', 'ngu-kiem-phi-hong']},
    tan_thu:{name:'tan_thu', stats, learnedSkills:['kiem-khi']}
  };
  const server = createServer();
  const presence = attachPresence(server, async req => profiles[req.headers['x-test-account']]);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const {port} = server.address();
  const [caster, victim, novice] = await Promise.all([open(port, 'kiem_tu'), open(port, 'tan_thu'), open(port, 'tan_thu')]);
  t.after(() => { for (const client of [caster, victim, novice]) client.ws.close(); presence.close(); server.close(); });
  const map = 'sa-mac';
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  caster.send({t:'s', m:map, x:500, y:500, d:1, st:0});
  victim.send({t:'s', m:map, x:600, y:500, d:-1, st:0});
  novice.send({t:'s', m:map, x:520, y:700, d:1, st:0});
  const seen = await caster.next(event => event.t === 'w' && event.p.length === 2);
  const victimId = seen.p.find(other => other.x === 600).id;
  offset = 3000;                                    // qua thời gian bảo vệ lúc mới vào map

  // Chưa học thì không thi triển được, người khác không thấy gì.
  novice.send({t:'fsc', m:map, c:1, d:1, tg:null});
  await wait(120);
  assert.equal(caster.inbox.some(event => event.t === 'fsc'), false);

  caster.send({t:'fsc', m:map, c:1, d:1, tg:victimId});
  const seenCast = await victim.next(event => event.t === 'fsc');
  assert.equal(seenCast.mine, true);
  assert.equal((await novice.next(event => event.t === 'fsc')).mine, false);
  victim.send({t:'s', m:map, x:600, y:500, d:-1, st:0});           // đứng yên
  await wait(60);

  // Báo trúng trước lúc kiếm chạm đất: bỏ qua.
  caster.send({t:'fsh', c:1, b:5, v:victimId});
  await wait(80);
  assert.equal(victim.inbox.some(event => event.t === 'hit'), false);

  offset += flyingSwordTiming.impact(0) * 1000 + 20;
  caster.send({t:'fsh', c:1, b:0, v:victimId});
  const first = await victim.next(event => event.t === 'hit');
  assert.deepEqual([first.s, first.b, first.i], ['fs', 0, -1]);
  assert.ok(first.dmg > 0);
  caster.send({t:'fsh', c:1, b:0, v:victimId});     // báo trùng một thanh: chỉ tính một lần
  await wait(80);
  assert.equal(victim.inbox.some(event => event.t === 'hit'), false);

  // Người bị nhắm chạy đi: các thanh sau đã chốt chỗ cũ nên trượt.
  victim.send({t:'s', m:map, x:600, y:560, d:2, st:3});
  await wait(60);
  offset = 3000 + flyingSwordTiming.impact(9) * 1000 + 20;
  caster.send({t:'fsh', c:1, b:9, v:victimId});
  await wait(80);
  assert.equal(victim.inbox.some(event => event.t === 'hit'), false);

  // Vụ nổ: phải nổ đúng chỗ người bị khóa đứng lúc thanh cuối rời vòng (đã chạy sang 600,560).
  offset = 3000 + flyingSwordTiming.explosion * 1000 + 20;
  caster.send({t:'fsx', c:1, x:600, y:500, v:victimId});
  await wait(80);
  assert.equal(victim.inbox.some(event => event.t === 'hit'), false);
  caster.send({t:'fsx', c:1, x:600, y:560, v:victimId});
  const blast = await victim.next(event => event.t === 'hit');
  assert.equal(blast.b, 'x');
  assert.ok(blast.dmg > first.dmg);
  caster.send({t:'fsx', c:1, x:600, y:560, v:victimId});
  await wait(80);
  assert.equal(victim.inbox.some(event => event.t === 'hit'), false);

  // Còn hồi chiêu: lần thi triển thứ hai bị từ chối.
  caster.send({t:'fsc', m:map, c:2, d:1, tg:victimId});
  await wait(120);
  assert.equal(victim.inbox.some(event => event.t === 'fsc'), false);
});
