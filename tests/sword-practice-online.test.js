import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createServer} from 'node:http';
import {test} from 'node:test';
import {setTimeout as wait} from 'node:timers/promises';
import WebSocket from 'ws';
import {attachPresence} from '../scripts/presence.mjs';
import {createPveMotion} from '../scripts/pve-motion.mjs';
import {creditSwordHit, pendingSwordXP, verifiedSwordXP} from '../scripts/sword-ledger.mjs';
import {getSkillCatalog} from '../src/skills/skill-catalog.js';
import {chapterCamps} from '../src/maps/snow-camp-layout.js';
import {flyingSwordSkillId, flyingSwordTiming} from '../src/skills/flying-sword.js';
import {swordSweepSkill, swordSweepEffect} from '../src/skills/sword-sweep.js';
import {moonSwordSkill, moonSwordLife} from '../src/skills/moon-sword.js';
import {phaPhongKiemSkill} from '../src/skills/pha-phong-kiem.js';
import {guardianSwordSkill} from '../src/skills/guardian-sword.js';
import {heavenSwordSkill, getHeavenSwordProfile} from '../src/skills/heaven-sword.js';
import {heavenBladeSkillId, heavenBladeTiming} from '../src/skills/heaven-blade.js';
import {swordDomainSkillId, swordDomainTiming} from '../src/skills/sword-domain.js';
import {swordGuardSkillId} from '../src/skills/sword-guard.js';

const skills = getSkillCatalog('kiem-tu').map(skill => skill.id);
const ratCamp = chapterCamps['han-nha-thu'];
const practice = event => event.t === 'sword-practice';

async function scene(t, m, positions, sword) {
  let now = Date.now();
  t.mock.method(Date, 'now', () => now);
  const server = createServer();
  const presence = attachPresence(server, async req => ({
    accountId:Number(req.headers['x-test-id']), name:req.headers['x-test-id'], learnedSkills:skills, sword,
    stats:{maxHp:5000,maxQi:60,maxStamina:100,attack:40,defense:5}
  }));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => { await presence.close(); server.close(); });
  const players = await Promise.all(positions.map(async ([accountId,x,y]) => {
    const socket = new WebSocket('ws://127.0.0.1:' + server.address().port + '/ws', {headers:{'X-Test-Id':accountId}});
    const inbox = [];
    socket.on('message', data => inbox.push(JSON.parse(data)));
    await once(socket, 'open');
    const send = input => socket.send(JSON.stringify({m,...input}));
    send({t:'s',x,y,d:1});
    return {send,inbox,async next(match) {
      const end = performance.now() + 3000;
      while (performance.now() < end) {
        const index = inbox.findIndex(match);
        if (index >= 0) return inbox.splice(index,1)[0];
        await wait(10);
      }
      assert.fail('Thiếu phản hồi ' + match);
    }};
  }));
  const ready = await players[0].next(e => e.t === 'w' && e.p.length === positions.length-1);
  now += 3000;
  return {players,ready,presence,advance:ms => now += ms};
}

test('Kiếm Phổ PvP chỉ gửi riêng cho người đỡ thành công, bỏ qua đòn bị chặn và tin do khách tự khai', async t => {
  const {players:[attacker,defender],advance} = await scene(t,'sa-mac',[[1,500,500],[2,560,500]]);
  attacker.send({t:'sword-practice',skill:swordDomainSkillId,points:100});
  defender.send({t:'grc'});
  await attacker.next(e => e.t === 'grd' && e.on);
  attacker.send({t:'sdc',c:1});
  await defender.next(e => e.t === 'sdc');
  const end = advance(swordDomainTiming.explosion * 1000 + 20);
  const guard = await defender.next(practice);
  assert.equal(guard.skill,swordGuardSkillId);
  assert.equal(guard.points,3);
  assert.equal(verifiedSwordXP(2,swordGuardSkillId,guard.proof),3);
  assert.equal(verifiedSwordXP(1,swordGuardSkillId,guard.proof),0);
  for (const player of [attacker,defender]) {
    await player.next(e => e.t === 'w' && e.at === end);
    assert.equal(player.inbox.some(e => practice(e) || e.t === 'hit'),false);
  }
});

test('Mười nhịp và vụ nổ Kiếm Vực chung một lần luyện, Xuyên Tuyết và Thiên Kiếm Trảm nhận đúng điều kiện', async t => {
  const {players:[attacker,defender],ready,advance,presence} = await scene(t,'sa-mac',[[3,500,500],[4,560,500]]);
  assert.equal(presence.swordLocked(3), false);
  attacker.send({t:'sdc',c:1});
  await defender.next(e => e.t === 'sdc');
  advance(swordDomainTiming.explosion * 1000 + 20);
  const blast = await defender.next(e => e.t === 'hit' && e.b === 'x');
  assert.equal(blast.cast,undefined);
  assert.equal(blast.proof,undefined);
  assert.equal(defender.inbox.filter(e => e.t === 'hit').length,swordDomainTiming.pulses);
  assert.equal(defender.inbox.some(practice),false);
  await attacker.next(e => e.t === 'hit' && e.b === 'x');
  const credits = attacker.inbox.filter(practice);
  assert.equal(credits.length,1);
  assert.equal(credits[0].skill,swordDomainSkillId);
  assert.equal(credits[0].points,3);
  assert.equal(verifiedSwordXP(3,swordDomainSkillId,credits[0].proof),3);

  advance(1000);
  attacker.send({t:'s',x:500,y:500,d:1,f:[2,1,.23]});
  attacker.send({t:'hit',i:2,v:ready.p[0].id});
  const final = await attacker.next(e => practice(e) && e.skill === 'kiem-khi');
  assert.equal(final.finisher,true);
  assert.equal(final.points,4);

  advance(1000);
  attacker.send({t:'s',x:500,y:500,d:1});
  attacker.send({t:'tkc',c:2,ax:1000,ay:0});
  await defender.next(e => e.t === 'tkc');
  advance(heavenBladeTiming.strike * 1000 + 20);
  const blade = await attacker.next(e => practice(e) && e.skill === heavenBladeSkillId);
  assert.equal(blade.precision,true);
  assert.equal(blade.points,4);
  assert.equal(presence.swordLocked(3), true);
  assert.equal(presence.swordLocked('4'), true);
  advance(5000);
  assert.equal(presence.swordLocked(3), false);
  assert.equal(presence.swordLocked(4), false);
});

test('Máy chủ xác nhận điểm khi Kiếm Vực trúng quái săn, không đếm lặp mỗi mục tiêu', async t => {
  const {players:[hero,peer],advance} = await scene(t,'rung-tuyet',[[5,ratCamp.x,ratCamp.y],[9,855,172]]);
  hero.send({t:'sdc',c:1});
  await peer.next(e => e.t === 'sdc');
  advance(swordDomainTiming.explosion * 1000 + 20);
  await hero.next(e => e.t === 'w' && e.hunts?.some(mob => !mob.hp));
  const credits = hero.inbox.filter(practice);
  assert.equal(credits.filter(e => e.points > 0).length,1);
  assert.equal(credits[0].skill,swordDomainSkillId);
  assert.deepEqual(credits.map(e => e.points),[3,0]);
  assert.equal(credits[1].multiple,true);
});

test('Kích hoạt đúng chiêu cho kiếm xoay, kiếm giáng, phi kiếm, linh kiếm và lướt xuyên người', async t => {
  const {players:[hero,peer],ready,advance} = await scene(t,'sa-mac',[[6,500,500],[7,560,500]]);
  const target = ready.p[0].id;
  async function cast(t, input, delay) {
    hero.send({t,...input});
    await peer.next(e => e.t === t);
    advance(delay * 1000 + 20);
  }
  async function expectHit(skill, points = 3) {
    const event = await hero.next(practice);
    assert.equal(event.skill,skill);
    assert.equal(event.points,points);
  }
  await cast('moon-sword',{},moonSwordLife);
  await expectHit(moonSwordSkill.id);
  await cast('heaven-sword',{x:560,y:500},getHeavenSwordProfile().life);
  await expectHit(heavenSwordSkill.id,4);

  await cast('fsc',{d:1,c:1,tg:target},flyingSwordTiming.impact(0));
  hero.send({t:'fsh',c:1,b:0,v:target});
  await expectHit(flyingSwordSkillId);
  advance(50);
  hero.send({t:'fsh',c:1,b:1,v:target});
  await peer.next(e => e.t === 'hit' && e.s === 'fs' && e.b === 1);
  await cast('guardian-sword',{phase:'start',target},1);
  await hero.next(e => e.t === 'guardian-sword' && e.phase === 'launch');
  advance(300);
  await expectHit(guardianSwordSkill.id);
  advance(10_000);

  hero.send({t:'sword-lunge',d:1});
  await peer.next(e => e.t === 'w' && e.p[0]?.sl);
  advance(100);
  hero.send({t:'s',x:545,y:500,d:1,sl:true});
  await expectHit(phaPhongKiemSkill.id);
  assert.equal(peer.inbox.some(practice),false);
});

test('Hoành Tảo quét trượt không được điểm, trúng Tuyết Lang nhận điểm máy chủ', async t => {
  const {players:[hero,peer],advance,ready} = await scene(t,'rung-tuyet',[[8,855,172],[10,ratCamp.x,ratCamp.y]]);
  // Quét về phía ngược với sói.
  const toWolf = Math.atan2(ready.wolf.y-172,ready.wolf.x-855);
  const sweep = (c,angle) => hero.send({t:'sword-sweep',c,ax:Math.round(Math.cos(angle)*1000),ay:Math.round(Math.sin(angle)*1000)});
  assert.ok(Math.hypot(ready.wolf.x-855,ready.wolf.y-172) < swordSweepEffect.radius);
  sweep(1,toWolf+Math.PI);
  await peer.next(e => e.t === 'sword-sweep' && e.c === 1);
  const end = advance(swordSweepSkill.cooldown*1000 + 20);
  const frame = await hero.next(e => e.t === 'w' && e.at === end);
  assert.equal(frame.wolf.hp,ready.wolf.hp);
  assert.equal(hero.inbox.some(practice),false);
  sweep(2,Math.atan2(frame.wolf.y-172,frame.wolf.x-855));
  await peer.next(e => e.t === 'sword-sweep' && e.c === 2);
  advance(swordSweepEffect.strikeAt * 1000 + 20);
  const hit = await hero.next(practice);
  assert.equal(hit.skill,swordSweepSkill.id);
  assert.equal(hit.points,3);
  await hero.next(e => e.t === 'w' && e.wolf.hp < ready.wolf.hp);
});

test('Bí cảnh hoàn thể lực để lướt tiếp, giới hạn theo nội tại và thể lực tối đa', () => {
  const player = {stats:{maxHp:100,maxQi:50,maxStamina:40},health:{deadUntil:0},
    sword:{passives:['dap-tuyet','thu-tran'],mastery:{'kiem-khi':15}}};
  const enter = now => createPveMotion(player,{origin:{x:500,y:500},canWalk:()=>true,now});
  const hit = {skill:'kiem-khi',first:true};
  const motion = enter(0);
  assert.equal(motion.action('dash',1,0),true);
  motion.recoverSwordStamina(hit,250);
  assert.equal(motion.stamina(),31);
  assert.equal(motion.action('dash',1,600),true);
  motion.recoverSwordStamina(hit,800);
  assert.equal(motion.stamina(),12);
  motion.recoverSwordStamina({skill:swordDomainSkillId, first:true},1000);
  assert.equal(motion.stamina(),24);
  assert.equal(motion.action('dash',1,1200),true);
  assert.equal(motion.stamina(),4);
  motion.advance(1500);
  // Tái tạo mô phỏng khi đổi map không đặt lại hồi chiêu.
  const next = enter(1500);
  next.recoverSwordStamina({skill:swordDomainSkillId,first:true},1600);
  assert.equal(next.stamina(),4);
  next.recoverStamina(35);
  next.recoverSwordStamina({skill:swordDomainSkillId,first:true},10_000);
  assert.equal(next.stamina(),40);
});

test('Tuyết Lang chỉ nhận đúng thức Kiếm Khí, mỗi nhát trúng một lần kể cả khi khách gửi lại', async t => {
  const sword = {mastery:{'kiem-khi':14}, confirmed:{'kiem-khi':12}};
  const {players:[hero],ready,advance} = await scene(t,'rung-tuyet',[[11,855,172]],sword);
  const pose = {t:'s',x:855,y:172,d:1,f:[0,1,.14]};
  const sendStrike = i => hero.send({t:'hit',v:'wolf',i});
  hero.send(pose);
  sendStrike(1);
  sendStrike(0);
  const hit = await hero.next(practice);
  assert.equal(hit.skill,'kiem-khi');
  assert.equal(verifiedSwordXP(11,hit.skill,hit.proof),15);
  const first = await hero.next(e => e.t === 'w' && e.wolf.hp < ready.wolf.hp);
  advance(300);
  hero.send(pose);
  sendStrike(0);
  hero.send({t:'meditate',active:false,request:1});
  await hero.next(e => e.t === 'meditation-state' && e.request === 1);
  const at = advance(1);
  const after = await hero.next(e => e.t === 'w' && e.at === at);
  assert.equal(after.wolf.hp,first.wolf.hp);
  assert.equal(hero.inbox.some(practice),false);
});

test('Đạt mốc giữa hai lần lưu áp dụng cấp mới từ đòn kế tiếp và không cộng lặp khi lưu', () => {
  const skill = 'kiem-khi';
  const player = {accountId:12,stats:{maxHp:100,maxQi:50,maxStamina:40},health:{deadUntil:0},
    sword:{mastery:{[skill]:12},confirmed:{[skill]:10}}};
  const motion = createPveMotion(player,{origin:{x:500,y:500},canWalk:()=>true,now:0});
  const hit = now => {
    const pending = pendingSwordXP(player,skill);
    const event = creditSwordHit(player,skill,{},{targetKey:'wolf'});
    motion.recoverSwordStamina(event,now,pending);
  };
  motion.action('dash',1,0);
  hit(300);
  assert.equal(motion.stamina(),20);
  hit(600);
  assert.equal(motion.stamina(),21);
  assert.equal(pendingSwordXP(player,skill),6);
  player.sword = {mastery:{[skill]:18}, confirmed:{[skill]:16}};
  assert.equal(pendingSwordXP(player,skill),0);
});

test('Auto đánh trúng Tuyết Lang nhưng không chém người cùng săn, đánh tay vẫn PK',async t=>{
  const {players:[hero,peer],ready,advance}=await scene(t,'rung-tuyet',[[11,855,172],[12,875,172]]);
  const pose={t:'s',x:855,y:172,d:1,f:[0,1,.14]};
  // Server ignores targets without a location sample in the last 500 ms.
  peer.send({t:'s',x:876,y:172,d:1});
  await hero.next(e=>e.t==='w' && e.p.some(other=>other.x===876));
  hero.send(pose);
  hero.send({t:'hit',v:'wolf',i:0});
  hero.send({t:'melee',huntOnly:true});
  await peer.next(e=>e.t==='w' && e.wolf.hp<ready.wolf.hp);
  assert.ok(!peer.inbox.some(e=>e.t==='hit'));
  advance(300);
  hero.send({...pose,f:undefined});
  hero.send(pose);
  hero.send({t:'melee'});
  await peer.next(e=>e.t==='hit');
});
