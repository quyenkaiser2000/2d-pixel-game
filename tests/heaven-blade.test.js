import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import WebSocket from 'ws';
import {attachPresence} from '../scripts/presence.mjs';
import {createHeavenBladeCast, heavenBladeAim, heavenBladeEffect, heavenBladeMultiplier, heavenBladeTiming} from '../src/skills/heaven-blade.js';
import {getSkillCatalog} from '../src/skills/skill-catalog.js';

test('Thiên Kiếm Trảm: 46 kiếm, dải 170×30, nửa gần 300%, nửa xa 280%, hồi 14 giây, 25 chân khí', () => {
  const skill = getSkillCatalog('kiem-tu').find(entry => entry.id === 'thien-kiem-tram');
  assert.equal(skill.action, 'heaven-blade');
  assert.deepEqual([skill.qiCost, skill.cooldown], [25, 14]);
  assert.equal(heavenBladeEffect.swords, 46);
  const origin = {x:100, y:100}, aim = {x:1, y:0};
  assert.ok(Math.abs(heavenBladeMultiplier(origin, aim, {x:150, y:105}) - 4.2) < 1e-9);
  assert.equal(heavenBladeMultiplier(origin, aim, {x:250, y:95}), 3.9);
  assert.equal(heavenBladeMultiplier(origin, aim, {x:150, y:120}), 0);    // ngoài bề rộng
  assert.equal(heavenBladeMultiplier(origin, aim, {x:280, y:100}), 0);    // quá xa
  assert.equal(heavenBladeMultiplier(origin, aim, {x:60, y:100}), 0);     // sau lưng
  // Hướng chém theo mục tiêu khóa, không có thì theo hướng nhìn.
  const toTarget = heavenBladeAim(origin, {x:1, y:0}, {x:100, y:160});
  assert.deepEqual([toTarget.x, toTarget.y], [0, 1]);
  assert.ok(heavenBladeTiming.busy > .9 && heavenBladeTiming.busy < 1.1);
});

test('Một lần thi triển chỉ chém một lần, đúng lúc cự kiếm chạm đất, ai trong dải mới dính', () => {
  const cast = createHeavenBladeCast({x:0, y:0, aim:{x:0, y:-1}});
  const targets = [{key:'a', x:0, y:-40}, {key:'b', x:5, y:-140}, {key:'c', x:40, y:-40}];
  const hits = [];
  const hooks = {strike:(target, multiplier) => hits.push([target.key, multiplier])};
  while (cast.t < heavenBladeTiming.strike - .02) cast.update(1 / 60, targets, hooks);
  assert.equal(hits.length, 0);
  assert.ok(cast.busy());
  while (!cast.done()) cast.update(1 / 60, targets, hooks);
  assert.deepEqual(hits.map(([key]) => key), ['a', 'b']);
  assert.ok(hits[0][1] > hits[1][1]);
  assert.equal(cast.busy(), false);
});

test('Thiên Kiếm PvP hở thế lâu hơn khi hụt hoặc bị đỡ', () => {
  const cast = createHeavenBladeCast({x:0,y:0,aim:{x:1,y:0}});
  cast.t = heavenBladeTiming.strike+.22;
  assert.equal(cast.busy(),false);
  cast.pvp = true;
  for (const result of ['miss','blocked']) {
    cast.result = result;
    assert.equal(cast.busy(),true);
  }
  cast.result = 'hit';
  assert.equal(cast.busy(),false);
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

test('Máy chủ: Thiên Kiếm Trảm chém người trong dải lúc chạm đất, kiểm hồi chiêu, hộ thể đỡ được', async t => {
  let offset = 0;
  const clock = Date.now.bind(Date);
  t.mock.method(Date, 'now', () => clock() + offset);
  const stats = {maxHp:5000, maxQi:60, maxStamina:100, attack:40, defense:5};
  const all = ['kiem-khi', 'kiem-khi-ho-the', 'thien-kiem-tram'];
  const profiles = {a:{name:'a', stats, learnedSkills:all}, b:{name:'b', stats, learnedSkills:all}, c:{name:'c', stats, learnedSkills:['kiem-khi']}};
  const server = createServer();
  const presence = attachPresence(server, async req => profiles[req.headers['x-test-account']]);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const {port} = server.address();
  const [attacker, near, aside] = await Promise.all([open(port, 'a'), open(port, 'b'), open(port, 'c')]);
  t.after(() => { attacker.ws.close(); near.ws.close(); aside.ws.close(); presence.close(); server.close(); });
  const map = 'sa-mac', wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  attacker.send({t:'s', m:map, x:500, y:500, d:1, st:0});
  near.send({t:'s', m:map, x:560, y:504, d:-1, st:0});
  aside.send({t:'s', m:map, x:560, y:560, d:-1, st:0});
  await attacker.next(event => event.t === 'w' && event.p.length === 2);
  offset = 3000;

  attacker.send({t:'tkc', m:map, c:1, ax:1000, ay:0, pvp:true});
  const seen = await near.next(event => event.t === 'tkc');
  assert.deepEqual([seen.x, seen.y, seen.ax, seen.ay], [500, 500, 1000, 0]);
  await wait(100);
  assert.equal(near.inbox.some(event => event.t === 'hit'), false);        // chưa tới lúc chạm đất
  offset += heavenBladeTiming.strike * 1000 + 30;
  const hit = await near.next(event => event.t === 'hit' && event.s === 'tk');
  assert.ok(hit.dmg > 0);
  assert.equal((await attacker.next(event => event.t === 'tkc-result' && event.c === 1)).result,'hit');
  await wait(120);
  assert.equal(aside.inbox.some(event => event.t === 'hit' && event.v !== hit.v), false);   // đứng ngoài dải

  // Còn hồi chiêu: bỏ qua.
  attacker.send({t:'tkc', m:map, c:2, ax:1000, ay:0});
  await wait(120);
  assert.equal(near.inbox.some(event => event.t === 'tkc' && event.c === 2), false);

  // Hết hồi chiêu, đối thủ bật hộ thể: hộ thể vỡ, không mất máu.
  offset += 15_000;
  near.inbox.length = 0;
  near.send({t:'grc', m:map});
  await attacker.next(event => event.t === 'grd' && event.on);
  attacker.send({t:'tkc', m:map, c:3, ax:1000, ay:0, pvp:true});
  await near.next(event => event.t === 'tkc' && event.c === 3);
  offset += heavenBladeTiming.strike * 1000 + 30;
  await attacker.next(event => event.t === 'grd' && event.broke);
  assert.equal((await attacker.next(event => event.t === 'tkc-result' && event.c === 3)).result,'blocked');
  await wait(120);
  assert.equal(near.inbox.some(event => event.t === 'hit' && event.s === 'tk'), false);

  offset += 15_000;
  attacker.send({t:'tkc', m:map, c:4, ax:0, ay:1000, pvp:true});
  await near.next(event => event.t === 'tkc' && event.c === 4);
  offset += heavenBladeTiming.strike*1000+30;
  assert.equal((await attacker.next(event => event.t === 'tkc-result' && event.c === 4)).result,'miss');
  const nearId = (await attacker.next(event => event.t === 'w' && event.p.some(player => player.n === 'b')))
    .p.find(player => player.n === 'b').id;
  attacker.send({t:'s', m:map, x:500, y:500, d:1, f:[0,1,.16]});
  attacker.send({t:'hit', v:nearId, i:0});
  await wait(75);
  assert.equal(near.inbox.some(event => event.t === 'hit' && event.v === nearId),false);
  offset += 360;
  attacker.send({t:'s', m:map, x:500, y:500, d:1, f:[0,1,.16]});
  attacker.send({t:'hit', v:nearId, i:0});
  await near.next(event => event.t === 'hit' && event.v === nearId && event.i === 0);
});
