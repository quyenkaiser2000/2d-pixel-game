import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import WebSocket from 'ws';
import {attachPresence} from '../scripts/presence.mjs';
import {createSwordsman} from '../src/characters/swordsman.js';
import {createPlayer} from '../src/characters/player.js';
import {createCombat} from '../src/skills/combat.js';
import {
  applySwordDomainStatus, elementBurstContains, swordDomainContains, createStatus, createSwordDomainCast, swordDomainCasterPose, swordDomainEffect,
  swordDomainFlight, swordDomainTiming
} from '../src/skills/sword-domain.js';

function run(cast, seconds, targets, hooks, step = 1 / 60) {
  for (let t = 0; t < seconds; t += step) cast.update(step, typeof targets === 'function' ? targets(cast.t) : targets, hooks);
}

test('Người thi triển nâng kiếm rồi trở xuống, kiếm giữ tâm và lơ lửng trên trận', () => {
  const cast = createSwordDomainCast({x:100, y:100, direction:-4});
  const {release, busy, firstPulse} = swordDomainTiming;
  assert.equal(release,.56);
  assert.ok(Math.abs(firstPulse - .78) < 1e-9);
  const raised = swordDomainCasterPose(cast.direction,release);
  assert.equal(raised.type, 'domain');
  assert.equal(raised.direction, -4);
  assert.ok(raised.height > swordDomainCasterPose(cast.direction,.2).height);
  assert.ok(raised.height > swordDomainCasterPose(cast.direction,.85).height);
  assert.equal(swordDomainCasterPose(cast.direction,busy), undefined);
  assert.ok(Math.sin(swordDomainFlight(cast,.1).angle)<-.95);
  const released = swordDomainFlight(cast,release);
  assert.equal(released.z,swordDomainEffect.swordHeight);
  for (const t of [.1, release, busy, swordDomainTiming.explosion]) {
    const sword = swordDomainFlight(cast,t);
    assert.deepEqual([sword.x,sword.y],[100,100]);
    if (t >= release) assert.ok(sword.z > 120);
    if (t >= busy) assert.ok(Math.sin(sword.angle)>.95);
  }
});

test('Kiếm khí chém 10 nhịp trong vòng trận, mỗi mục tiêu chỉ "lần đầu" một lần, rồi nổ', () => {
  const {radius} = swordDomainEffect;
  const inside = {key:'wolf', x:100+radius, y:100}, outside = {key:'far', x:101+radius, y:100};
  const pulses = [], blasts = [];
  const cast = createSwordDomainCast({x:100, y:100});
  const targets = [inside, outside];
  const hooks = {pulse:(target, index, first) => pulses.push([target.key, index, first]), explode:caught => blasts.push(caught.map(c => c.key))};
  cast.update(swordDomainTiming.firstPulse - .01,targets,hooks);
  assert.equal(pulses.length, 0);
  assert.equal(cast.busy(), true);
  cast.update(.02,targets,hooks);
  assert.deepEqual(pulses,[['wolf',0,true]]);
  assert.equal(cast.busy(), true);
  run(cast,5,targets,hooks);
  assert.equal(pulses.length, 10);
  assert.deepEqual(pulses[0], ['wolf', 0, true]);
  assert.ok(pulses.slice(1).every(([key, , first]) => key === 'wolf' && first === false));
  assert.deepEqual(blasts, [['wolf']]);
  assert.equal(cast.busy(), false);
});

test('Vùng Kiếm Vực dẹt theo mặt sàn, vụ nổ Ngũ Hành cũng nằm phẳng đúng bằng trận đồ', () => {
  const {radius,tilt} = swordDomainEffect;
  for (const scale of [1,1.15]) for (const angle of [0,.7,Math.PI/2,2.5,4]) {
    const centre = {x:500,y:500,scale};
    const at = r => ({x:500+Math.cos(angle)*r*scale,y:500+Math.sin(angle)*r*scale*tilt});
    assert.equal(swordDomainContains(centre,at(radius-1)),true);
    assert.equal(swordDomainContains(centre,at(radius+1)),false);
  }
  for (const [x,y] of [[309,0],[0,197]]) assert.equal(elementBurstContains({x:0,y:0},{x,y}),true);
  for (const [x,y] of [[311,0],[0,199]]) assert.equal(elementBurstContains({x:0,y:0},{x,y}),false);
});

test('Choáng 2 giây rồi chậm 2 giây, bị chém tiếp không choáng lại', () => {
  assert.equal(swordDomainEffect.stunSeconds, 2);
  const api = createStatus();
  applySwordDomainStatus(api, 10, true);
  assert.equal(api.stunned(11.5), true);
  assert.equal(api.speedScale(11.5), 0);
  assert.equal(api.stunned(12.01), false);
  assert.ok(Math.abs(api.speedScale(13) - (1 - swordDomainEffect.slowFraction)) < 1e-9);
  assert.equal(api.speedScale(14.01), 1);
  applySwordDomainStatus(api, 20, false);
  assert.equal(api.stunned(20.1), false);
  assert.ok(api.speedScale(20.1) < 1);
});

test('Thanh Phong chỉ giải làm chậm đang có, giữ choáng và vẫn nhận làm chậm mới', () => {
  const api = createStatus();
  api.stun(10,.65);
  api.slow(10,1.5,.3);
  api.clearSlow();
  assert.equal(api.speedScale(10.5),0);
  assert.equal(api.speedScale(10.8),1);
  api.slow(11,1.5,.3);
  assert.equal(api.speedScale(11.5),.7);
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

test('Máy chủ chạy Kiếm Vực tại tâm xuất chiêu, đồng bộ tư thế, xử lý sát thương và choáng', async t => {
  let offset = 0, fixedTime;
  const clock = Date.now.bind(Date);
  t.mock.method(Date, 'now', () => fixedTime ?? clock() + offset);
  const stats = {maxHp:800, maxQi:60, maxStamina:100, attack:40, defense:5};
  const profiles = {
    kiem_tu:{name:'kiem_tu', stats, learnedSkills:['kiem-khi', 'kiem-vuc']},
    tan_thu:{name:'tan_thu', stats, learnedSkills:['kiem-khi']}
  };
  const server = createServer();
  const presence = attachPresence(server, async req => profiles[req.headers['x-test-account']], undefined, {movementLimit:false});
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const {port} = server.address();
  const [caster, victim, bystander] = await Promise.all([open(port, 'kiem_tu'), open(port, 'tan_thu'), open(port, 'tan_thu')]);
  t.after(() => { for (const client of [caster, victim, bystander]) client.ws.close(); presence.close(); server.close(); });
  const map = 'sa-mac', wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  caster.send({t:'s', m:map, x:500, y:500, d:-4, st:0});
  victim.send({t:'s', m:map, x:748, y:500, d:-1, st:0});
  bystander.send({t:'s', m:map, x:500, y:749, d:1, st:0});
  const seen = await caster.next(event => event.t === 'w' && event.p.length === 2);
  const bystanderId = seen.p.find(other => other.y === 749).id;
  offset = 3000;

  bystander.send({t:'sdc', m:map, c:1, x:520, y:749});        // chưa học
  await wait(120);
  assert.equal(victim.inbox.some(event => event.t === 'sdc'), false);

  caster.send({t:'sdc', m:map, c:2, x:1200, y:500});          // tọa độ từ bản cũ được bỏ qua
  const relayed = await victim.next(event => event.t === 'sdc');
  assert.deepEqual([relayed.x, relayed.y, relayed.px, relayed.py, relayed.d], [500, 500, 500, 500, -4]);
  const casterId = relayed.a;
  const casting = await victim.next(event => event.t === 'w' && event.p.some(other => other.id === casterId && other.sd));
  const pose = casting.p.find(other => other.id === casterId);
  assert.equal(pose.sd[0], -4);
  assert.ok(pose.sd[1] >= 0 && pose.sd[1] < swordDomainTiming.busy);
  assert.equal(pose.j, undefined);
  caster.send({t:'s', m:map, x:500, y:800, d:2, st:0});
  await victim.next(event => event.t === 'w' && event.p.some(other => other.id === casterId && other.y === 800));
  offset += swordDomainTiming.firstPulse * 1000 + 30;
  const status = await victim.next(event => event.t === 'status');
  assert.equal(status.stun, 2000);
  assert.equal(status.slow, 4000);
  assert.equal(status.fraction, .4);
  const firstHit = await victim.next(event => event.t === 'hit' && event.s === 'kv');
  assert.ok(firstHit.dmg > 0);
  assert.equal(bystander.inbox.some(event => event.t === 'status'), false);   // ngoài vùng
  assert.equal(bystander.inbox.some(event => event.t === 'hit' && event.v === bystanderId), false);

  // Đang choáng: đòn chém thường bị máy chủ bỏ qua.
  caster.send({t:'s', m:map, x:500, y:500, d:1, st:0});
  victim.send({t:'s', m:map, x:550, y:500, d:-1, st:0, f:[0, -1, .1]});
  await wait(60);
  victim.send({t:'hit', v:casterId, i:0});
  await wait(100);
  assert.equal(caster.inbox.some(event => event.t === 'hit' && event.v === casterId), false);

  // Qua 2 giây choáng, cửa khống chế đã hết dù còn đứng giữa trận.
  offset += swordDomainEffect.pulse * 7000;
  await victim.next(event => event.t === 'hit' && event.s === 'kv' && event.b === 7);
  victim.send({t:'s', m:map, x:550, y:500, d:-1, st:0, f:[0,-1,.16]});
  victim.send({t:'hit', v:casterId, i:0});
  await caster.next(event => event.t === 'hit' && event.v === casterId);
  assert.equal(victim.inbox.some(event => event.t === 'status'), false);
  offset = 3000 + swordDomainTiming.explosion * 1000 + 30;
  const blast = await victim.next(event => event.t === 'hit' && event.b === 'x');
  assert.ok(blast.dmg > firstHit.dmg);
  const laterPulses = victim.inbox.filter(event => event.t === 'hit' && event.s === 'kv' && Number.isInteger(event.b));
  assert.deepEqual([firstHit,...laterPulses].map(event => event.b),[0,1,2,3,4,5,6,8,9]);
  assert.equal(bystander.inbox.some(event => event.t === 'hit' && event.v === bystanderId), false);

  caster.send({t:'sdc', m:map, c:3});                        // còn hồi chiêu
  await wait(120);
  assert.equal(victim.inbox.some(event => event.t === 'sdc'), false);

  // Lướt đúng nhịp đầu vẫn ăn sát thương vùng nhưng không bị giữ chân.
  fixedTime = Date.now()+30_000;
  caster.send({t:'sdc', m:map, c:4});
  await victim.next(event => event.t === 'sdc' && event.c === 4);
  const pulseMs = swordDomainTiming.firstPulse*1000;
  fixedTime += pulseMs-105;
  victim.send({t:'s', m:map, x:550, y:500, d:1, da:[1,0]});
  await caster.next(event => event.t === 'w' && event.p.some(other => other.x === 550 && other.da));
  fixedTime += 185;
  assert.equal((await victim.next(event => event.t === 'status')).dodged, true);
  await victim.next(event => event.t === 'hit' && event.s === 'kv' && event.b === 0);
});

test('Ba bậc Kiếm Vực: máy chủ choáng và làm chậm người chơi đúng bằng quái', async t => {
  let offset = 0;
  const clock = Date.now.bind(Date);
  t.mock.method(Date, 'now', () => clock() + offset);
  const stats = {maxHp:9000, maxQi:60, maxStamina:100, attack:40, defense:5}, map = 'sa-mac';
  for (const [rank, stun, radius] of [[1, 0, 93], [2, 1, 186], [3, 2, 280]]) {
    const server = createServer();
    const presence = attachPresence(server, async req => ({accountId:req.headers['x-test-account'], name:'k', stats, domainRank:rank,
      learnedSkills:['kiem-khi', 'kiem-vuc']}), undefined, {movementLimit:false});
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const {port} = server.address();
    const [caster, near, far] = await Promise.all([open(port, 'a'), open(port, 'b'), open(port, 'c')]);
    caster.send({t:'s', m:map, x:500, y:500, d:1, st:0});
    near.send({t:'s', m:map, x:500+radius-8, y:500, d:1, st:0});
    far.send({t:'s', m:map, x:500+radius+12, y:500, d:1, st:0});
    await caster.next(event => event.t === 'w' && event.p.length === 2);
    offset += 3000;
    caster.send({t:'sdc', m:map, c:1});
    await near.next(event => event.t === 'sdc');
    offset += swordDomainTiming.firstPulse * 1000 + 30;
    const status = await near.next(event => event.t === 'status');
    assert.deepEqual([status.stun, status.slow, status.fraction], [stun*1000, (stun+swordDomainEffect.slowSeconds)*1000, swordDomainEffect.slowFraction]);
    assert.equal(far.inbox.some(event => event.t === 'status'), false);
    for (const client of [caster, near, far]) client.ws.close();
    await presence.close();
    server.close();
  }
});
