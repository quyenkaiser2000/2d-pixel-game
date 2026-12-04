import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import WebSocket from 'ws';
import {publicProfile} from '../scripts/accounts.mjs';
import {attachPresence} from '../scripts/presence.mjs';
import {foundationTier} from '../src/characters/cultivation-tiers.js';
import {createFlyingSwordCast, flyingSwordEffect, flyingSwordTiming, pickFlyingSwordTarget} from '../src/skills/flying-sword.js';
import {getHeavenSwordProfile, heavenSwordSeed, heavenSwordSkill} from '../src/skills/heaven-sword.js';
import {getGuardianSwordProfile,guardianSwordSkill} from '../src/skills/guardian-sword.js';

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

test('Máy chủ đồng bộ kiếm trận và tính sát thương xoay, thu kiếm, phóng kiếm', async t => {
  const server = createServer();
  const service = attachPresence(server, async req => {
    const name = req.headers['x-test-account'];
    return {name, learnedSkills:name === 'caster' ? ['luong-nghi-hoi-kiem'] : [],
      stats:{maxHp:400,maxQi:60,maxStamina:100,attack:40,defense:0}};
  });
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  const [caster, parked, moving] = await Promise.all(['caster','parked','moving'].map(name => open(server.address().port,name)));
  t.after(() => { for (const client of [caster,parked,moving]) client.ws.close(); service.close(); server.close(); });
  const m='sa-mac';
  const stand = (client,x) => client.send({t:'s',m,x,y:100,d:1,st:0});
  const nextHit = (client,name) => client.next(e => e.t === 'hit' && e.s === 'moon-sword' && e.vn === name, 2000);
  stand(caster,100);
  stand(parked,180);
  stand(moving,150);
  await Promise.all([parked,moving].map(client => client.next(e => e.t === 'w' && !e.me.safe, 6000)));
  caster.send({t:'moon-sword',m});
  const ring = await parked.next(e => e.t === 'moon-sword');
  assert.deepEqual([ring.x,ring.y],[100,100]);
  caster.send({t:'moon-sword',m});
  stand(caster,240);
  const moveInside = async () => {
    const first = await nextHit(moving,'moving');
    stand(moving,100);
    const recall = await nextHit(moving,'moving');
    return [first.dmg,recall.dmg];
  };
  const watchOuter = async () => {
    const hits = [];
    for (let i = 0; i < 4; i++) hits.push((await nextHit(parked,'parked')).dmg);
    return hits;
  };
  const [outerHits, innerHits] = await Promise.all([watchOuter(),moveInside()]);
  assert.deepEqual(outerHits,[24,24,24,36]);
  assert.deepEqual(innerHits,[24,60]);
  await new Promise(resolve => setTimeout(resolve,350));
  assert.equal(parked.inbox.some(e => e.t === 'moon-sword' || (e.t === 'hit' && e.vn === 'parked')),false);
  assert.equal(moving.inbox.some(e => e.t === 'hit' && e.vn === 'moving'),false);
});

test('Thiên Kiếm Liệt Địa đồng bộ điểm rơi, chém tâm và quét vành ngoài một lần', async t => {
  const server = createServer();
  const service = attachPresence(server, async req => {
    const name = req.headers['x-test-account'];
    return {name,learnedSkills:name === 'caster' ? [heavenSwordSkill.id] : [],
      stats:{maxHp:400,maxQi:60,maxStamina:100,attack:40,defense:0}};
  });
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  const [caster, inner, outer, dodger] = await Promise.all(['caster','inner','outer','dodger'].map(name => open(server.address().port,name)));
  const clients = [caster,inner,outer,dodger];
  t.after(() => { for (const client of clients) client.ws.close(); service.close(); server.close(); });
  const m = 'sa-mac';
  const point = {x:205.25,y:100};
  const stand = (client,x,y) => client.send({t:'s',m,x,y,d:1,st:0});
  const cast = (client,target=point) => client.send({t:'heaven-sword',m,...target});
  const nextHit = (client,name) => client.next(e => e.t === 'hit' && e.s === 'heaven-sword' && e.vn === name);
  stand(caster,100,100);
  stand(inner,205,100);
  stand(outer,251,100);
  stand(dodger,206,111);
  await caster.next(e => e.t === 'w' && e.p.length === 3 && !e.me.safe,6000);

  cast(inner); // chưa học
  cast(caster,{x:500,y:100}); // quá tầm
  await new Promise(resolve => setTimeout(resolve,100));
  assert.equal(outer.inbox.some(e => e.t === 'heaven-sword'),false);

  cast(caster);
  const warning = await outer.next(e => e.t === 'heaven-sword');
  assert.deepEqual([warning.x,warning.y,warning.seed,warning.rank],
    [point.x,point.y,heavenSwordSeed(point.x,point.y),getHeavenSwordProfile().rank]);
  assert.equal(outer.inbox.some(e => e.t === 'hit'),false);
  cast(caster); // còn hồi chiêu
  stand(dodger,206,177); // đã rời khỏi vòng khi kiếm cắm
  const direct = await nextHit(inner,'inner');
  stand(inner,253,100); // cùng một mục tiêu không ăn thêm vành ngoài
  assert.equal((await nextHit(outer,'inner')).dmg,direct.dmg);
  const shock = await nextHit(outer,'outer');
  assert.deepEqual([direct.dmg,shock.dmg],[128,66]);
  await new Promise(resolve => setTimeout(resolve,150));
  assert.equal(outer.inbox.some(e => e.t === 'heaven-sword' || e.t === 'hit'),false);
});

test('Linh Kiếm Hộ Thân bám mục tiêu đang di chuyển và đổi khóa từ lượt sau', async t => {
  const server = createServer();
  const service = attachPresence(server,async req => {
    const name = req.headers['x-test-account'];
    return {name,learnedSkills:name==='caster' ? [guardianSwordSkill.id] : [],
      stats:{maxHp:400,maxQi:60,maxStamina:100,attack:40,defense:0}};
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const clients = await Promise.all(['caster','dodger','other'].map(name=>open(server.address().port,name)));
  const [caster,dodger,other] = clients;
  t.after(() => { for (const client of clients) client.ws.close(); service.close(); server.close(); });
  const m='sa-mac';
  const stand = (client,x,y=100) => client.send({t:'s',m,x,y,d:1,st:0});
  const message = (client,phase,target=null) => client.send({t:'guardian-sword',m,phase,target});
  const phaseEvent = phase => e => e.t==='guardian-sword' && e.phase===phase;
  const hitEvent = e => e.t==='hit' && e.s==='guardian-sword';
  const profile = getGuardianSwordProfile();

  stand(caster,100);
  stand(dodger,175);
  stand(other,149);
  const world = await caster.next(e=>e.t==='w' && e.p.length===2 && !e.me.safe,6000);
  const dodgerId = world.p.find(player=>player.n==='dodger').id;
  const otherId = world.p.find(player=>player.n==='other').id;
  message(dodger,'start',otherId); // Chưa học.
  message(caster,'start');
  const summoned = await other.next(phaseEvent('start'));
  assert.deepEqual([summoned.x,summoned.y,summoned.rank],[100,100,profile.rank]);
  message(caster,'start',dodgerId); // Còn hồi chiêu, không được tạo thêm kiếm.
  await new Promise(resolve=>setTimeout(resolve,(profile.firstShot+.13)*1000));
  assert.equal(other.inbox.some(phaseEvent('launch')),false); // Chưa khóa, kiếm chỉ bay theo.
  assert.equal(other.inbox.some(phaseEvent('start')),false);

  message(caster,'target',dodgerId);
  const first = await other.next(phaseEvent('launch'));
  assert.deepEqual([first.b,first.x,first.y,first.target,first.mine,first.targetMine],[0,175,100,dodgerId,false,false]);
  const ownerLaunch = await caster.next(phaseEvent('launch'));
  assert.equal(ownerLaunch.mine,true);
  const victimLaunch = await dodger.next(phaseEvent('launch'));
  assert.equal(victimLaunch.targetMine,true);
  stand(dodger,175,146); // Rời xa điểm lúc phóng nhưng linh kiếm vẫn bám theo.
  message(caster,'target',otherId);
  const firstHit = await other.next(hitEvent);
  assert.deepEqual([firstHit.vn,firstHit.dmg],['dodger',Math.round(40*profile.damageMultiplier)]);
  const second = await other.next(phaseEvent('launch'),(profile.interval+.6)*1000);
  assert.deepEqual([second.x,second.y,second.target],[149,100,otherId]);
  const hit = await other.next(hitEvent);
  assert.deepEqual([hit.vn,hit.dmg],['other',Math.round(40*profile.damageMultiplier)]);

  stand(other,139);
  await dodger.next(e=>phaseEvent('launch')(e) && e.target===otherId && e.x===139,(profile.interval+.6)*1000);
  other.send({t:'map',m:'tong-mon'});
  await new Promise(resolve=>setTimeout(resolve,(profile.flight+.20)*1000));
  assert.equal(caster.inbox.filter(hitEvent).length,2); // Không trúng người đã rời bản đồ.

  caster.send({t:'map',m:'tong-mon'});
  assert.equal((await dodger.next(phaseEvent('end'))).a,summoned.a);
});

test('Linh Kiếm Hộ Thân ở Trúc Cơ phóng luân phiên hai kiếm trong mỗi giây', async t => {
  const server = createServer();
  const skills = {learned:[guardianSwordSkill.id]};
  const stats = {maxHp:400,maxQi:60,maxStamina:100,attack:40,defense:0};
  const perBladeDamage = Math.round(stats.attack*getGuardianSwordProfile(2).damageMultiplier);
  const targetStats = {...stats,maxHp:2*perBladeDamage};
  const service = attachPresence(server,async req => {
    const name = req.headers['x-test-account'];
    return {name,...publicProfile(name==='caster' ? {tier:'luyen-khi-10',skills} : null),
      stats:name==='caster' ? stats : targetStats};
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const clients = await Promise.all(['caster','target'].map(name=>open(server.address().port,name)));
  const [caster,target] = clients;
  t.after(() => { for (const client of clients) client.ws.close(); service.close(); server.close(); });
  const m = 'sa-mac';
  caster.send({t:'s',m,x:100,y:100,d:1,st:0});
  target.send({t:'s',m,x:175,y:100,d:-1,st:0});
  const world = await caster.next(event=>event.t==='w' && event.p.length===1 && !event.me.safe,6000);
  const {id:targetId} = world.p[0];
  // Áp bản lưu Trúc Cơ vào kết nối đang mở. Cấp kiếm được chọn phía máy chủ.
  const newProfile = publicProfile({tier:foundationTier.id,skills});
  service.updateStats('caster',{...newProfile,stats});
  caster.send({t:'guardian-sword',m,phase:'start',target:targetId});

  const phase = name => event=>event.t==='guardian-sword' && event.phase===name;
  const summoned = await target.next(phase('start'));
  assert.equal(summoned.rank,2);
  const first = await target.next(phase('launch'));
  const second = await target.next(phase('launch'),950);
  assert.deepEqual([first.b,second.b],[0,1]);
  assert.equal(second.target,targetId);

  const hit = event=>event.t==='hit' && event.s==='guardian-sword';
  const hits = [await target.next(hit),await target.next(hit)];
  assert.deepEqual(hits.map(event=>[event.dmg,event.hp,event.ko]),
    [[perBladeDamage,perBladeDamage,false],[perBladeDamage,0,true]]);
  await new Promise(resolve=>setTimeout(resolve,680));
  assert.equal(target.inbox.some(phase('launch')),false);
  assert.equal(target.inbox.some(hit),false);
});
