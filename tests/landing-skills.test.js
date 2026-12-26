import assert from 'node:assert/strict';
import test from 'node:test';
import {createServer} from 'node:http';
import WebSocket from 'ws';
import {attachPresence} from '../scripts/presence.mjs';
import {createRegionalHunts} from '../scripts/regional-hunts.mjs';
import {snowCanWalk} from '../scripts/pve-wolf.mjs';
import {createTrialRoom} from '../scripts/trial-room.mjs';
import {strikeBlocked, traceWalk} from '../src/engine/walk-collision.js';
import {sealRuin} from '../src/maps/snow-camp-layout.js';
import {trialSpawns, trials} from '../src/maps/trials.js';
import {heavenSwordSkill} from '../src/skills/heaven-sword.js';
import {elementBurstContains, swordDomainContains, swordDomainEffect, swordDomainSkillId} from '../src/skills/sword-domain.js';
import {convergence, fiveElements} from '../src/skills/five-elements.js';
import {huntCamps} from '../src/maps/regional-hunts.js';
import {battlefield, tideId} from '../src/maps/tran-uyen/event.js';
import {calculateHitDamage} from '../src/skills/combat-stats.js';
import {getSkillCatalog} from '../src/skills/skill-catalog.js';

const map = 'rung-tuyet';
// Đúng thế đứng bị báo lỗi: người ở phía đông Bãi Phù Tàn, cụm cây nằm giữa người và cả bốn con Phù Ảnh.
const stand = {x:528, y:1035}, landing = {x:372, y:1056};
const ghosts = (hunts, at) => hunts.nearby(map, at).filter(({key}) => key.startsWith('phu-anh'));
const hero = (state, realmId = 'truc-co') => ({accountId:1, realmId, map, state:{...state, d:1}, trail:[],
  stats:{attack:40, defense:12, maxHp:900, maxQi:90, maxStamina:100}, health:{hp:900, deadUntil:0, lastCombatAt:0}});
const field = () => createRegionalHunts(new Map([[map, snowCanWalk]]), {store:async () => {}, notify() {}, hitPlayer:() => true});

test('Đại kiếm rơi giữa bầy quái thì trúng, dù có cây đứng giữa người và quái', () => {
  for (const [x, y] of sealRuin.spawns) assert.equal(strikeBlocked(snowCanWalk, stand, {x, y}, 13), true);
  const hunts = field(), player = hero(stand), now = Date.now();
  const near = ghosts(hunts, stand).filter(({home}) => Math.hypot(home.x - landing.x, home.y - landing.y) < 82);
  assert.equal(near.length, 2);
  for (const ghost of near) {
    const full = ghost.snapshot(now).hp;
    assert.equal(ghost.hit(player, 1, now), false, 'chém thẳng vẫn bị cây chắn');
    assert.equal(ghost.hit(player, 1, now, {over:landing}), true);
    assert.ok(ghost.snapshot(now).hp < full);
  }
});

test('Chỗ rơi trúng ngay gốc cây vẫn lan ra được', () => {
  const [x, y] = [450, 1050];
  assert.equal(snowCanWalk(x, y), false);
  const ghost = ghosts(field(), stand).find(({home}) => home.x === 352);
  assert.equal(ghost.hit(hero(stand), 1, Date.now()), false);
  assert.equal(ghost.hit(hero(stand), 1, Date.now(), {over:{x, y}}), true);
});

test('Trong bí cảnh, chiêu giáng xuống không đánh vọng qua cửa phong ấn', () => {
  const plan = trials[0], trial = createTrialRoom(plan, {mode:0}, 1, () => true, () => 1, () => {});
  let tried = 0;
  for (const spawn of trialSpawns(plan).slice(0, -1)) for (const unit of trial.nearby(spawn)) {
    const {x, y} = unit.target() ?? {};
    for (let a = 0; a < 24 && x !== undefined; a++) {
      const from = {x:x + 150 * Math.cos(a * Math.PI / 12), y:y + 150 * Math.sin(a * Math.PI / 12)};
      const direct = unit.hit(hero(from), 1, 0, {reflected:1e-9});
      assert.equal(unit.hit(hero(from), 1, 0, {over:{x, y}, reflected:1e-9}), direct);
      if (!direct) tried++;
    }
  }
  assert.ok(tried > 20, `${tried}`);
});

test('Người Trúc Cơ đi vào giữa bầy Phù Ảnh thì bị đánh, quái không chạy ra chạy vào', () => {
  const bitten = new Set(), spot = {x:304, y:1058}, player = hero(spot);
  const hunts = createRegionalHunts(new Map([[map, snowCanWalk]]), {store:async () => {}, notify() {},
    hitPlayer:(_player, _species, _power, key) => { bitten.add(key); return true; }});
  const units = ghosts(hunts, spot), last = new Map();
  let now = Date.now(), away = 0;
  for (let i = 0; i < 300; i++) {
    hunts.tick([player], now += 66, .066);
    for (const unit of units) {
      const {x, y} = unit.snapshot(now), gap = Math.hypot(x - spot.x, y - spot.y);
      if (gap > (last.get(unit.key) ?? gap) + .5) away++;
      last.set(unit.key, gap);
    }
  }
  assert.ok(bitten.size >= 2, [...bitten].join());
  assert.ok(away < 20, `lùi ra ${away} nhịp`);
});

test('Máy chủ: Thiên Kiếm Liệt Địa qua cụm cây làm Phù Ảnh mất máu', async t => {
  const server = createServer();
  const service = attachPresence(server, async () => ({accountId:7, name:'kiem', realmId:'truc-co', learnedSkills:[heavenSwordSkill.id],
    stats:{maxHp:900, maxQi:90, maxStamina:100, attack:40, defense:0}}));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const ws = new WebSocket(`ws://127.0.0.1:${server.address().port}/ws`), packs = [];
  t.after(() => { ws.close(); service.close(); server.close(); });
  ws.on('message', raw => { const e = JSON.parse(raw); if (e.t === 'w' && e.hunts) packs.push(e.hunts.filter(({species}) => species === 'phu-anh')); });
  await new Promise(resolve => ws.on('open', resolve));
  const send = message => ws.send(JSON.stringify(message)), stay = () => send({t:'s', m:map, ...stand, d:1, st:0});
  stay();
  const until = async (ready, ms) => { for (const end = Date.now() + ms; Date.now() < end;) { stay(); if (ready()) return true; await new Promise(resolve => setTimeout(resolve, 60)); } return false; };
  assert.ok(await until(() => packs.at(-1)?.length === 4, 5000));
  send({t:'heaven-sword', m:map, ...landing});
  assert.ok(await until(() => packs.at(-1)?.filter(({hp, maxHp}) => hp < maxHp).length === 2, 3000));
});

test('Đi thẳng qua cụm cây vẫn không được', () => {
  assert.equal(traceWalk(snowCanWalk, stand.x, stand.y, landing.x - stand.x, landing.y - stand.y).blocked, true);
});

// Đúng chỗ đứng trong ảnh báo lỗi: gần Vọng Tuyết Lĩnh, ba Tuyết Đinh Trùng phía tây và Hàn Sơn Trư Vương phía đông đều khuất sau cây, tinh thể băng.
const ridge = {x:2070, y:506};
const homes = huntCamps.get(map).flatMap(({points}) => points.map(([x, y]) => ({x, y})));

test('Kiếm Vực và Ngũ Hành Quy Nguyên: quái ngoài đồng đứng trong vòng là trúng, dù khuất cây đá hay xa tổ', () => {
  let shaded = 0, far = 0;
  for (const home of homes) for (let a = 0; a < 24; a++) for (const reach of [90, 180, 250, 300]) {
    const center = {x:home.x + reach * Math.cos(a * Math.PI / 12), y:home.y + reach * .64 * Math.sin(a * Math.PI / 12)};
    if (!snowCanWalk(center.x, center.y)) continue;
    const unit = field().nearby(map, center).find(({home:{x, y}}) => x === home.x && y === home.y);
    if (!unit.hit(hero(center), 1, 0, {over:center, reflected:1e-9})) reach > 240 ? far++ : shaded++;
    assert.equal(unit.hit(hero(center), 1, 0, {over:center, area:true, reflected:1e-9}), true);
  }
  assert.ok(shaded > 50 && far > 50, `${shaded} ${far}`);
});

test('Trong bí cảnh, chiêu phủ vùng vẫn không đánh vọng qua cửa phong ấn', () => {
  const plan = trials[0], trial = createTrialRoom(plan, {mode:0}, 1, () => true, () => 1, () => {});
  let sealed = 0;
  for (const spawn of trialSpawns(plan).slice(0, -1)) for (const unit of trial.nearby(spawn)) {
    const {x, y} = unit.target() ?? {};
    for (let a = 0; a < 24 && x !== undefined; a++) {
      const from = {x:x + 150 * Math.cos(a * Math.PI / 12), y:y + 150 * Math.sin(a * Math.PI / 12)};
      const direct = unit.hit(hero(from), 1, 0, {reflected:1e-9});
      assert.equal(unit.hit(hero(from), 1, 0, {over:from, area:true, reflected:1e-9}), direct);
      if (!direct) sealed++;
    }
  }
  assert.ok(sealed > 20, `${sealed}`);
});

async function ridgeFight(t, attack) {
  let offset = 0;
  const real = Date.now.bind(Date);
  t.mock.method(Date, 'now', () => real() + offset);
  const server = createServer();
  const service = attachPresence(server, async () => ({accountId:7, name:'kiem', realmId:'truc-co', learnedSkills:[heavenSwordSkill.id, swordDomainSkillId],
    spiritRoots:{awakened:true, convergenceAwakened:true, rootIds:fiveElements.map(({id}) => id)},
    stats:{maxHp:90000, maxQi:90, maxStamina:100, attack, defense:0}}));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const ws = new WebSocket(`ws://127.0.0.1:${server.address().port}/ws`), packs = [];
  let step;
  t.after(() => { ws.close(); service.close(); server.close(); });
  ws.on('message', raw => { const e = JSON.parse(raw); if (e.t === 'w' && e.hunts) { packs.push(e.hunts); step = e.me; } });
  await new Promise(resolve => ws.on('open', resolve));
  const send = message => ws.send(JSON.stringify(message)), stay = () => send({t:'s', m:map, ...ridge, d:1, st:0});
  const until = async (ready, ms = 3000) => { for (const end = real() + ms; real() < end;) { stay(); if (ready()) return true; await new Promise(resolve => setTimeout(resolve, 40)); } return false; };
  assert.ok(await until(() => packs.at(-1)?.length >= 4));
  return {send, until, now:() => packs.at(-1), me:() => step, skip:ms => { offset += ms; }};
}

test('Máy chủ: Kiếm Vực ở Vọng Tuyết Lĩnh trúng cả bốn con khuất sau cây và tinh thể', async t => {
  const {send, until, now} = await ridgeFight(t, 20);
  const inside = now().filter(unit => swordDomainContains(ridge, unit)).map(({id}) => id);
  assert.equal(inside.length, 4);
  for (const id of inside) { const {x, y} = now().find(unit => unit.id === id); assert.equal(strikeBlocked(snowCanWalk, ridge, {x, y}, 12), true); }
  send({t:'sdc', m:map, c:1});
  assert.ok(await until(() => inside.every(id => { const unit = now().find(entry => entry.id === id); return unit.hp < unit.maxHp; })),
    JSON.stringify(now().map(({id, hp, maxHp}) => [id, hp, maxHp])));
});

test('Máy chủ: Ngũ Hành Quy Nguyên nổ trúng cả bầy khuất sau cây, dù chỉ đánh con phía đông để tích hành', async t => {
  const {send, until, now, me, skip} = await ridgeFight(t, 6);
  const boar = () => now().find(({species}) => species === 'han-son-tru');
  const west = () => now().filter(({species}) => species === 'tuyet-dinh-trung');
  for (let step = 1; step <= 5; step++) {
    skip(heavenSwordSkill.cooldown * 1000 + 100);
    await until(() => false, 90);
    const {x, y} = boar();
    send({t:'heaven-sword', m:map, x, y});
    assert.ok(await until(() => step < 5 ? me().ng === step : me().ngBurst), `hành ${step} ${me().ng}`);
  }
  const packed = west().filter(unit => elementBurstContains(ridge, unit)).map(({id}) => id);
  assert.equal(packed.length, 3);
  assert.ok(west().every(({hp, maxHp}) => hp === maxHp));
  skip(convergence.windupMs);
  assert.ok(await until(() => packed.every(id => { const unit = now().find(entry => entry.id === id); return unit.hp < unit.maxHp; })),
    JSON.stringify(west().map(({id, hp}) => [id, hp])));
});

// Cạnh Ma Môn phía tây của Trấn Uyên: quái vừa ra cổng đều khuất sau trụ cổng.
const gate = {x:1430, y:813};

async function gateFight(t, attack) {
  let offset = 0;
  const real = Date.now.bind(Date);
  t.mock.method(Date, 'now', () => real() + offset);
  const opened = real() - 330_000, server = createServer();
  const service = attachPresence(server, async () => ({accountId:7, name:'kiem', realmId:'truc-co', learnedSkills:[swordDomainSkillId],
    location:{map:tideId, ...gate}, spiritRoots:{awakened:true, convergenceAwakened:true, rootIds:fiveElements.map(({id}) => id)},
    stats:{maxHp:9e6, maxQi:90, maxStamina:100, attack, defense:0}}), {},
  {strictTravel:true, tideSchedule:() => ({open:true, windowStart:opened, closesAt:opened + 3.6e6, nextStart:opened + 7.2e6})});
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const ws = new WebSocket(`ws://127.0.0.1:${server.address().port}/ws`), packs = [];
  let self;
  t.after(() => { ws.close(); service.close(); server.close(); });
  ws.on('message', raw => {
    const e = JSON.parse(raw);
    if (e.t !== 'w' || !e.tide) return;
    self = e.me;
    packs.push(new Map(e.tide.mobs.map(mob => Array.isArray(mob) ? {unit:mob[0], x:mob[2], y:mob[3], hp:mob[4], maxHp:mob[5]} : mob).map(mob => [mob.unit, mob])));
  });
  await new Promise(resolve => ws.on('open', resolve));
  const send = message => ws.send(JSON.stringify(message));
  const until = async (ready, ms = 6000) => { for (const end = real() + ms; real() < end;) { if (ready()) return true; await new Promise(resolve => setTimeout(resolve, 25)); } return false; };
  send({t:'map', m:tideId, request:1});
  const hidden = contains => [...packs.at(-1)?.values() ?? []].filter(mob => mob.hp && contains(gate, mob) && strikeBlocked(battlefield.canWalk, gate, mob, 14)).map(({unit}) => unit);
  return {send, until, hidden, packs, me:() => self, skip:ms => { offset += ms; }};
}

test('Trấn Uyên: Kiếm Vực trúng mọi quái trong vòng dù khuất sau trụ cổng', async t => {
  const {send, until, hidden, packs} = await gateFight(t, 40);
  assert.ok(await until(() => hidden(swordDomainContains).length >= 3), 'quái chưa ra cổng');
  const inside = hidden(swordDomainContains);
  send({t:'sdc', m:tideId, c:1});
  assert.ok(await until(() => inside.every(unit => { const mob = packs.at(-1).get(unit); return mob && mob.hp < mob.maxHp; }), 2500),
    JSON.stringify(inside.map(unit => [unit, packs.at(-1).get(unit)?.hp])));
});

test('Trấn Uyên: Ngũ Hành Quy Nguyên nổ trúng mọi quái trong vòng dù khuất sau trụ cổng', async t => {
  const {send, until, hidden, packs, me, skip} = await gateFight(t, 16);
  const cooldown = getSkillCatalog('kiem-tu').find(({id}) => id === swordDomainSkillId).cooldown;
  for (let step = 1; step <= 5; step++) {
    assert.ok(await until(() => hidden(swordDomainContains).length >= 2), `quái chưa ra cổng ${step}`);
    if (step > 1) skip(cooldown * 1000);
    send({t:'sdc', m:tideId, c:step});
    assert.ok(await until(() => step < 5 ? me().ng === step : me().ngBurst, 3000), `hành ${step} ${me().ng}`);
  }
  const from = packs.length, caught = hidden(elementBurstContains);
  assert.ok(caught.length >= 2);
  // Trong lúc chờ nổ chỉ có nhịp nhỏ của Kiếm Vực, nên lần mất máu lớn là do Ngũ Hành.
  const bite = unit => Math.max(0, ...packs.slice(from).map((pack, i) => (packs[from + i - 1].get(unit)?.hp ?? 0) - (pack.get(unit)?.hp ?? 0)));
  const pulse = calculateHitDamage(swordDomainEffect.pulseMultiplier, 16, 12, {direct:false});
  assert.ok(await until(() => caught.every(unit => bite(unit) > pulse * 5), 1500), JSON.stringify({pulse, bites:caught.map(bite)}));
});
