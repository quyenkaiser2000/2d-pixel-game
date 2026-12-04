import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import WebSocket from 'ws';
import {attachPresence} from '../scripts/presence.mjs';
import {createSwordsman} from '../src/characters/swordsman.js';
import {createPlayer} from '../src/characters/player.js';
import {createCombat} from '../src/skills/combat.js';
import {
  applySwordDomainStatus, createStatus, createSwordDomainCast, swordDomainEffect, swordDomainFlight, swordDomainPoint, swordDomainTiming
} from '../src/skills/sword-domain.js';

function run(cast, seconds, targets, hooks, step = 1 / 60) {
  for (let t = 0; t < seconds; t += step) cast.update(step, typeof targets === 'function' ? targets(cast.t) : targets, hooks);
}

test('Kiếm vút lên trên đầu rồi cong chúi xuống đúng điểm cắm', () => {
  const cast = {x:100, y:100, point:{x:200, y:150}};
  const rising = swordDomainFlight(cast, .1);
  assert.deepEqual([rising.x, rising.y], [100, 100]);
  assert.ok(rising.z > 40);
  const peak = Math.max(...Array.from({length:40}, (_, i) => swordDomainFlight(cast, i * swordDomainTiming.landed / 40).z));
  assert.ok(peak > 80);
  const landed = swordDomainFlight(cast, swordDomainTiming.landed);
  assert.deepEqual([Math.round(landed.x), Math.round(landed.y), landed.z], [200, 150, 0]);
  assert.deepEqual(swordDomainPoint({x:0, y:0}, {x:1, y:0}, {x:120, y:0}), {x:120, y:0});
  assert.deepEqual(swordDomainPoint({x:0, y:0}, {x:1, y:0}, {x:400, y:0}), {x:90, y:0});
  assert.deepEqual(swordDomainPoint({x:0, y:0}, {x:0, y:1}), {x:0, y:90});
});

test('Kiếm khí chém 10 nhịp trong vùng, mỗi mục tiêu chỉ "lần đầu" một lần, rồi nổ', () => {
  const inside = {key:'wolf', x:210, y:150}, outside = {key:'far', x:300, y:150};
  const pulses = [], blasts = [];
  const cast = createSwordDomainCast({x:100, y:100, point:{x:200, y:150}});
  run(cast, 5, [inside, outside], {pulse:(target, index, first) => pulses.push([target.key, index, first]), explode:caught => blasts.push(caught.map(c => c.key))});
  assert.equal(pulses.length, 10);
  assert.deepEqual(pulses[0], ['wolf', 0, true]);
  assert.ok(pulses.slice(1).every(([key, , first]) => key === 'wolf' && first === false));
  assert.deepEqual(blasts, [['wolf']]);
  assert.equal(cast.busy(), false);
  assert.ok(swordDomainTiming.busy < .3);                       // người thi triển được đi lại ngay
});

test('Choáng 3 giây (không đi được) rồi chậm 2 giây; bị chém tiếp không choáng lại', () => {
  assert.equal(swordDomainEffect.stunSeconds, 3);
  const api = createStatus();
  applySwordDomainStatus(api, 10, true);
  assert.equal(api.stunned(12.5), true);
  assert.equal(api.speedScale(12.5), 0);
  assert.equal(api.stunned(13.01), false);
  assert.ok(Math.abs(api.speedScale(14) - (1 - swordDomainEffect.slowFraction)) < 1e-9);
  assert.equal(api.speedScale(15.01), 1);
  applySwordDomainStatus(api, 20, false);
  assert.equal(api.stunned(20.1), false);
  assert.ok(api.speedScale(20.1) < 1);
});

test('Đang choáng thì không đi, không đánh, không lướt, không nhảy; hết choáng đi chậm', t => {
  let now = 1000;
  t.mock.method(performance, 'now', () => now);
  const axes = {x:0, y:0};
  const input = {axes:() => axes};
  const character = createSwordsman([300, 300], () => true, () => false, input, undefined, createPlayer());
  const {hero} = character;
  const noEffect = () => {};
  const effects = {update:noEffect, beginSwordWind:noEffect, scatterPowder:noEffect, burst:noEffect, impact:{force:0}, reducedEffects:{matches:true}};
  const hud = {showStatus:noEffect, showHero:noEffect, showTarget:noEffect,
    dashButton:{getAttribute:noEffect, setAttribute:noEffect, classList:{toggle:noEffect}, style:{getPropertyValue:noEffect, setProperty:noEffect}},
    dashCountdown:{}, comboCount:{}};
  const combat = createCombat(character, {canWalk:() => true, leavesFootprint:() => false, trainingPosts:[]}, input, effects, hud);
  combat.applyStatus({stun:1, slow:3});
  axes.x = 1;
  combat.update(.05);
  assert.equal(hero.x, 300);
  assert.equal(combat.attack(), false);
  combat.requestDash();
  assert.equal(combat.dash.active, false);
  assert.equal(combat.requestJump(), false);
  assert.equal(combat.castSwordDomain(), false);
  now += 1100;
  const before = hero.x;
  combat.update(.1);
  const slowStep = hero.x - before;
  assert.ok(slowStep > 0);
  now += 2100;
  const again = hero.x;
  combat.update(.1);
  assert.ok(hero.x - again > slowStep * 1.4);                   // hết chậm thì đi nhanh hơn rõ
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

test('Máy chủ chạy Kiếm Vực: đã học, tầm, choáng một lần, chặn đòn khi đang choáng, nổ, hồi chiêu', async t => {
  let offset = 0;
  const clock = Date.now.bind(Date);
  t.mock.method(Date, 'now', () => clock() + offset);
  const stats = {maxHp:800, maxQi:60, maxStamina:100, attack:40, defense:5};
  const profiles = {
    kiem_tu:{name:'kiem_tu', stats, learnedSkills:['kiem-khi', 'kiem-vuc']},
    tan_thu:{name:'tan_thu', stats, learnedSkills:['kiem-khi']}
  };
  const server = createServer();
  const presence = attachPresence(server, async req => profiles[req.headers['x-test-account']]);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const {port} = server.address();
  const [caster, victim, bystander] = await Promise.all([open(port, 'kiem_tu'), open(port, 'tan_thu'), open(port, 'tan_thu')]);
  t.after(() => { for (const client of [caster, victim, bystander]) client.ws.close(); presence.close(); server.close(); });
  const map = 'sa-mac', wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  caster.send({t:'s', m:map, x:500, y:500, d:1, st:0});
  victim.send({t:'s', m:map, x:600, y:500, d:-1, st:0});
  bystander.send({t:'s', m:map, x:500, y:700, d:1, st:0});
  const seen = await caster.next(event => event.t === 'w' && event.p.length === 2);
  const victimId = seen.p.find(other => other.x === 600).id;
  offset = 3000;

  bystander.send({t:'sdc', m:map, c:1, x:520, y:700});        // chưa học
  caster.send({t:'sdc', m:map, c:1, x:900, y:500});           // ngoài tầm
  await wait(120);
  assert.equal(victim.inbox.some(event => event.t === 'sdc'), false);

  caster.send({t:'sdc', m:map, c:2, x:600, y:500});
  const relayed = await victim.next(event => event.t === 'sdc');
  assert.deepEqual([relayed.px, relayed.py], [600, 500]);
  offset += swordDomainTiming.firstPulse * 1000 + 30;
  const status = await victim.next(event => event.t === 'status');
  assert.equal(status.stun, 3000);
  assert.equal(status.slow, 5000);
  const firstHit = await victim.next(event => event.t === 'hit' && event.s === 'kv');
  assert.ok(firstHit.dmg > 0);
  assert.equal(bystander.inbox.some(event => event.t === 'status'), false);   // ngoài vùng

  // Đang choáng: đòn chém thường bị máy chủ bỏ qua.
  victim.send({t:'s', m:map, x:600, y:500, d:-1, st:0, f:[0, -1, .1]});
  await wait(60);
  const casterId = (await victim.next(event => event.t === 'w' && event.p.some(o => o.x === 500 && o.y === 500))).p.find(o => o.x === 500 && o.y === 500).id;
  victim.send({t:'hit', v:casterId, i:0});
  await wait(100);
  assert.equal(caster.inbox.some(event => event.t === 'hit' && event.v === casterId), false);

  // Nhịp sau: vẫn trừ máu, không choáng lại.
  offset += swordDomainEffect.pulse * 1000;
  const second = await victim.next(event => event.t === 'status');
  assert.equal(second.stun, 0);
  offset = 3000 + swordDomainTiming.explosion * 1000 + 30;
  const blast = await victim.next(event => event.t === 'hit' && event.b === 'x');
  assert.ok(blast.dmg > firstHit.dmg);

  caster.send({t:'sdc', m:map, c:3, x:600, y:500});           // còn hồi chiêu
  await wait(120);
  assert.equal(victim.inbox.some(event => event.t === 'sdc'), false);
});
