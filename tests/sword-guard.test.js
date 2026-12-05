import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import WebSocket from 'ws';
import {attachPresence} from '../scripts/presence.mjs';
import {createGuardState, guardAgainst, raiseGuard, swordGuardEffect} from '../src/skills/sword-guard.js';
import {flyingSwordTiming} from '../src/skills/flying-sword.js';
import {swordDomainTiming} from '../src/skills/sword-domain.js';

test('Hộ thể đỡ trọn một lần thi triển rồi vỡ; lần thi triển khác thì trúng; hết 4 giây thì tan', () => {
  const guard = createGuardState();
  assert.deepEqual(guardAgainst(guard, 'a', 0), {blocked:false, broke:false});
  raiseGuard(guard, 1000);
  assert.deepEqual(guardAgainst(guard, 'fs:1', 1500), {blocked:true, broke:true});
  assert.deepEqual(guardAgainst(guard, 'fs:1', 1600), {blocked:true, broke:false});     // các nhát sau cùng lần thi triển
  assert.deepEqual(guardAgainst(guard, 'kv:2', 1700), {blocked:false, broke:false});    // lần khác: đã vỡ
  raiseGuard(guard, 10000);
  assert.deepEqual(guardAgainst(guard, 'kv:3', 14100), {blocked:false, broke:false});   // quá 4 giây
});

function open(port, account) {
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`, account ? {headers:{'X-Test-Account':account}} : undefined);
  const inbox = [];
  ws.on('message', data => inbox.push(JSON.parse(data)));
  return new Promise(resolve => ws.on('open', () => resolve({ws, inbox,
    send:data => ws.send(JSON.stringify(data)),
    next:(match, ms = 2500) => new Promise((done, fail) => {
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

test('Máy chủ: hộ thể chặn cả 20 thanh Ngự Kiếm và vụ nổ, không chặn chém thường, chặn Kiếm Vực kể cả choáng', async t => {
  let offset = 0;
  const clock = Date.now.bind(Date);
  t.mock.method(Date, 'now', () => clock() + offset);
  const stats = {maxHp:900, maxQi:60, maxStamina:100, attack:40, defense:5};
  const all = ['kiem-khi', 'ngu-kiem-phi-hong', 'kiem-vuc', 'kiem-khi-ho-the'];
  const profiles = {a:{name:'a', stats, learnedSkills:all}, b:{name:'b', stats, learnedSkills:all}};
  const server = createServer();
  const presence = attachPresence(server, async req => profiles[req.headers['x-test-account']]);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const {port} = server.address();
  const [attacker, defender] = await Promise.all([open(port, 'a'), open(port, 'b')]);
  t.after(() => { attacker.ws.close(); defender.ws.close(); presence.close(); server.close(); });
  const map = 'sa-mac', wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  attacker.send({t:'s', m:map, x:500, y:500, d:1, st:0});
  defender.send({t:'s', m:map, x:560, y:500, d:-1, st:0});
  const seen = await attacker.next(event => event.t === 'w' && event.p.length === 1);
  const defenderId = seen.p[0].id;
  offset = 3000;

  defender.send({t:'grc', m:map});
  await attacker.next(event => event.t === 'grd' && event.on);
  const flagged = await attacker.next(event => event.t === 'w' && event.p[0]?.gd === 1);
  assert.equal(flagged.p[0].gd, 1);
  assert.ok(flagged.p[0].gr > 0 && flagged.p[0].gr <= swordGuardEffect.duration * 1000);

  // Chém thường không làm vỡ hộ thể.
  attacker.send({t:'s', m:map, x:500, y:500, d:1, st:0, f:[0, 1, .15]});
  await wait(80);
  attacker.send({t:'hit', v:defenderId, i:0});
  const slash = await defender.next(event => event.t === 'hit');
  assert.ok(slash.dmg > 0);

  // Ngự Kiếm: nhát đầu làm vỡ hộ thể, các nhát sau và vụ nổ của cùng lần thi triển đều bị chặn.
  attacker.send({t:'fsc', m:map, c:1, d:1, tg:defenderId});
  await defender.next(event => event.t === 'fsc');
  offset += flyingSwordTiming.impact(0) * 1000 + 20;
  attacker.send({t:'fsh', c:1, b:0, v:defenderId});
  const broke = await attacker.next(event => event.t === 'grd' && event.broke);
  assert.equal(broke.a, defenderId);
  attacker.inbox.length = 0;
  const dispelled = await attacker.next(event => event.t === 'w' && event.p[0]?.id === defenderId);
  assert.equal(dispelled.p[0].gd, undefined);
  assert.equal(dispelled.p[0].gr, undefined);
  offset = 3000 + flyingSwordTiming.impact(1) * 1000 + 20;
  attacker.send({t:'fsh', c:1, b:1, v:defenderId});
  offset = 3000 + flyingSwordTiming.explosion * 1000 + 20;
  attacker.send({t:'fsx', c:1, x:560, y:500, v:defenderId});
  await wait(120);
  assert.equal(defender.inbox.some(event => event.t === 'hit'), false);

  // Hộ thể đã vỡ: chiêu khác (Kiếm Vực) trúng và choáng như thường.
  attacker.send({t:'sdc', m:map, c:1});
  await defender.next(event => event.t === 'sdc' && event.c === 1);
  const start = offset;
  offset = start + swordDomainTiming.firstPulse * 1000 + 30;
  const status = await defender.next(event => event.t === 'status');
  assert.equal(status.stun, 2000);

  // Hộ thể mới (sau hồi chiêu) chặn trọn Kiếm Vực: không trừ máu, không choáng, không chậm.
  offset = start + swordDomainTiming.explosion * 1000 + 30;   // để Kiếm Vực trước nổ xong
  await defender.next(event => event.t === 'hit' && event.b === 'x');
  offset += 25_000;
  await wait(150);
  defender.inbox.length = 0;
  defender.send({t:'grc', m:map});
  await attacker.next(event => event.t === 'grd' && event.on);
  attacker.send({t:'sdc', m:map, c:2});
  await defender.next(event => event.t === 'sdc' && event.c === 2);
  const second = offset;
  offset = second + swordDomainTiming.firstPulse * 1000 + 30;
  await attacker.next(event => event.t === 'grd' && event.broke);
  offset = second + swordDomainTiming.explosion * 1000 + 30;
  await wait(250);
  assert.equal(defender.inbox.some(event => event.t === 'status' || (event.t === 'hit' && event.s === 'kv')), false);
});
