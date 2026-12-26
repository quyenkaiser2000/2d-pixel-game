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

test('Uy áp Trúc Cơ: quái lùi ra rồi đứng nhìn, không chạy ra chạy vào', () => {
  for (const spot of [{x:304, y:1058}, {x:262, y:1040}, {x:350, y:1055}]) {
    const hunts = field(), player = hero(spot), units = ghosts(hunts, spot), seen = new Map();
    let now = Date.now(), turns = 0;
    for (let i = 0; i < 200; i++) {
      hunts.tick([player], now += 66, .066);
      for (const unit of units) {
        const {x, y, hp, maxHp} = unit.snapshot(now), gap = Math.hypot(x - spot.x, y - spot.y), last = seen.get(unit.key);
        const way = Math.sign(Math.round((gap - (last?.gap ?? gap)) * 100));
        if (way && last?.way && way !== last.way) turns++;
        seen.set(unit.key, {gap, way:way || last?.way});
        assert.equal(hp, maxHp);
        if (i > 60) assert.ok(gap > 55, `${unit.key} còn ở ${gap}`);
      }
    }
    assert.ok(turns <= 4, `đổi hướng ${turns} lần`);
    // Người đi khỏi thì quái về đúng ổ.
    Object.assign(player.state, {x:700, y:1300});
    for (let i = 0; i < 90; i++) hunts.tick([player], now += 66, .066);
    for (const unit of units) {
      const {x, y} = unit.snapshot(now);
      assert.ok(Math.hypot(x - unit.home.x, y - unit.home.y) <= 3);
    }
  }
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
