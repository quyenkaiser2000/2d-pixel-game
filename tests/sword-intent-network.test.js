import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createServer} from 'node:http';
import {test} from 'node:test';
import {setTimeout as wait} from 'node:timers/promises';
import WebSocket from 'ws';
import {attachPresence} from '../scripts/presence.mjs';
import {verifiedSwordXP} from '../scripts/sword-ledger.mjs';
import {calculateHitDamage} from '../src/skills/combat-stats.js';
import {swordArts} from '../src/skills/sword-arts.js';
import {swordArtMultiplier} from '../src/skills/sword-forms.js';
import {swordIntentGain, swordIntentMax} from '../src/skills/sword-intent.js';

const stats = {maxHp:5000,maxQi:120,maxStamina:100,attack:40,defense:5};
const learnedSkills = ['kiem-khi', ...Object.values(swordArts).map(skill => skill.id)];
const practice = event => event.t === 'sword-practice';

// The sockets and world snapshots are real. Only the simulation clock is controlled.
async function scene(t, {sword, y = 600, fragile = false, protectedSpawn = false} = {}) {
  let now = Date.now();
  t.mock.method(Date, 'now', () => now);
  const server = createServer();
  const presence = attachPresence(server, req => {
    const name = req.headers['x-hero'];
    return {name, accountId:name, learnedSkills, sword:name === 'caster' ? sword : undefined,
      stats:fragile && name === 'caster' ? {...stats,maxHp:5} : stats};
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => { await presence.close(); server.close(); });
  async function connect(name, x) {
    const ws = new WebSocket('ws://127.0.0.1:' + server.address().port + '/ws', {headers:{'X-Hero':name}});
    const inbox = [];
    ws.on('message', raw => inbox.push(JSON.parse(raw)));
    await once(ws, 'open');
    const send = data => ws.send(JSON.stringify({m:'sa-mac',...data}));
    const next = async match => {
      const end = performance.now() + 4000;
      while (performance.now() < end) {
        const index = inbox.findIndex(match);
        if (index >= 0) return inbox.splice(index,1)[0];
        await wait(10);
      }
      assert.fail(name + ' timed out waiting for ' + match);
    };
    send({t:'s',x,y,d:1});
    return {ws, send, inbox, next};
  }
  const [caster, peer] = await Promise.all([connect('caster',500),connect('peer',570)]);
  const first = await caster.next(e => e.t === 'w' && e.p.length === 1);
  assert.equal(first.me.intent, 0);
  assert.equal(first.p[0].intent, undefined);
  now += protectedSpawn ? 1 : 3000;
  const advance = ms => now += ms;
  async function strike(i = 0) {
    advance(500);
    caster.send({t:'s',x:500,y,d:1,f:[i,1,.23]});
    caster.send({t:'hit',v:first.p[0].id,i});
    return caster.next(practice);
  }
  return {caster, peer, advance, strike, connect};
}

test('Máy chủ không nhận Kiếm Ý hay biến thức tự khai, chỉ cộng một lần cho bốn đợt và thần kiếm', async t => {
  const {caster, peer, advance} = await scene(t);
  const action = 'myriad-swords';
  caster.send({t:'sword-intent',intent:swordIntentMax});
  caster.send({t:'sword-art',action,c:1,x:570,y:600,form:'focus',empowered:true,intent:swordIntentMax});
  const cast = await peer.next(e => e.t === 'sword-art');
  assert.equal(cast.empowered,false);
  assert.equal(cast.form,null);
  assert.equal((await caster.next(e => e.t === 'sword-intent')).intent, 0);
  advance(2500);
  await caster.next(e => e.t === 'hit' && e.s === action && e.b === 'x');
  const credits = caster.inbox.filter(practice);
  assert.equal(credits.length, 1);
  const event = credits[0];
  assert.equal(event.skill,swordArts[action].id);
  assert.equal(verifiedSwordXP('caster',event.skill,event.proof),3);
  assert.equal(event.intent,swordIntentGain(undefined,event));
  assert.ok(event.intent > 0);
  assert.equal(peer.inbox.some(e => practice(e) || e.t === 'sword-intent'),false);
});

test('Tích đủ Kiếm Ý, thả hụt tầm không mất điểm, lướt đúng hướng tiêu một lần và không tự nạp', async t => {
  const action = 'rift-slash', {id,effect} = swordArts[action];
  const sword = {mastery:{[id]:300,'kiem-khi':60}, forms:{[id]:'focus','kiem-khi':'focus'}};
  const {caster, peer, advance, strike} = await scene(t,{sword});
  let intent = 0;
  for (let i=0; i<30 && intent<swordIntentMax; i++) {
    const hit = await strike(i % 3);
    assert.equal(hit.intent, Math.min(swordIntentMax, intent+swordIntentGain(sword,hit)));
    intent = hit.intent;
  }
  assert.equal(intent, swordIntentMax);
  caster.send({t:'s',x:500,y:600,d:1});
  // Lần bấm tự động không yêu cầu cường hóa, không tiêu thanh kể cả lúc đầy.
  caster.send({t:'sword-art',action:'star-vortex',c:1,x:570,y:600});
  assert.equal((await peer.next(e => e.t === 'sword-art')).empowered, false);
  assert.equal((await caster.next(e => e.t === 'sword-intent')).intent,swordIntentMax);
  advance(2100);
  assert.equal((await caster.next(practice)).intent,swordIntentMax);
  caster.send({t:'sword-art',action,c:1,x:990,y:600,empowered:true});
  caster.send({t:'sword-art',action,c:2,x:570,y:600,empowered:true,form:'flow'});
  const cast = await peer.next(e => e.t === 'sword-art');
  assert.equal(cast.c, 2);
  assert.equal(cast.empowered,true);
  assert.equal(cast.form,'focus');
  const spent = await caster.next(e => e.t === 'sword-intent');
  assert.equal(spent.c,2);
  assert.equal(spent.intent,0);
  const end = advance(710);
  const award = await caster.next(e => practice(e) && e.skill === id);
  assert.equal(award.intent,0);
  assert.equal(award.empowered,true);
  assert.equal((await caster.next(e => e.t === 'w' && e.at === end)).me.intent, 0);
  assert.equal(award.points,3);
  const hit = await caster.next(e => e.t === 'hit' && e.s === action);
  const adjusted = swordArtMultiplier(cast,effect.minDamage,true);
  assert.equal(hit.dmg,calculateHitDamage(adjusted,stats.attack,stats.defense));
});

test('Tinh Hà trúng quái vùng cộng điểm cho người thi triển, không phụ thuộc vào đòn PvP', async t => {
  const {caster,advance} = await scene(t,{y:1040,protectedSpawn:true});
  const action = 'star-vortex';
  caster.send({t:'sword-art',action,c:1,x:540,y:1040});
  await caster.next(e => e.t === 'sword-art');
  advance(2100);
  const credit = await caster.next(practice);
  assert.equal(credit.skill,swordArts[action].id);
  assert.ok(credit.intent > 0);
  assert.equal(credit.points,3);
  const snapshot = await caster.next(e => e.t === 'w' && e.me.intent > 0);
  assert.ok(snapshot.hunts.some(mob => mob.hp < mob.maxHp));
  assert.equal(caster.inbox.some(e => e.t === 'hit'),false);
});

test('Đổi bản đồ và nối lại ngắn giữ Kiếm Ý của đúng tài khoản, bị hạ thì hết', async t => {
  const {caster,peer,strike,connect,advance} = await scene(t,{fragile:true});
  const {intent} = await strike(2);
  assert.ok(intent > 0);
  caster.send({t:'s',m:'khe-truc',x:640,y:358,d:1});
  assert.equal((await caster.next(e => e.t === 'w' && e.m === 'khe-truc')).me.intent,intent);
  caster.ws.close();
  await once(caster.ws,'close');
  const next = await connect('caster',500);
  const world = await next.next(e => e.t === 'w');
  assert.equal(world.me.intent,intent);
  advance(3000);
  peer.send({t:'s',x:570,y:600,d:3,f:[0,3,.23]});
  peer.send({t:'hit',v:world.me.id,i:0});
  const death = await next.next(e => e.t === 'w' && e.me.ko);
  assert.equal(death.me.intent,0);
});
