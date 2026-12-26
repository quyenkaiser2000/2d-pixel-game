import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {directions} from '../src/characters/directions.js';
import {magmaPose} from '../src/story/magma-art.js';
import {createMagmaBattle, magmaMoves, magmaTactics} from '../src/story/magma-stage.js';

test('Hỏa Quy có bốn khung WebP lossless trong mỗi ảnh', () => {
  const keys = ['mai', ...[0,1,2,3,4].flatMap(i => ['di-' + i, 'danh-' + i])];
  for (const key of keys) {
    const data = readFileSync(new URL('../assets/story/hoa-quy-' + key + '.webp', import.meta.url));
    assert.equal(data.toString('ascii',12,16), 'VP8L');
    const size = data.readUInt32LE(21);
    assert.equal(1 + (size & 16383), 560 * 4);
    assert.equal(1 + ((size >>> 14) & 16383), 520);
  }
});

for (const [i, d] of [2,-4,-1,-3,-2,4,1,3].entries()) {
  const v = directions[d];
  test('Hỏa Quy di chuyển và ra đòn ' + v.label, () => {
    const battle = createMagmaBattle({onDamage:() => 0});
    const boss = battle.enemies[0], select = magmaPose();
    const hero = {x:boss.x + v.x * 148, y:boss.y + v.y * 148, hp:5000};
    const row = Math.min(i, 8-i), flip = i > 4, seen = new Set();
    for (let t=0; t<24; t++) {
      battle.update(.04,hero);
      const draw = select(boss,hero,battle.attacks,battle.elapsed,false);
      assert.equal(draw.key, 'di-' + row);
      assert.equal(draw.flip, flip);
      seen.add(draw.col);
    }
    assert.equal(seen.size,4);
    const reverse = {x:boss.x-v.x*100, y:boss.y-v.y*100};
    for (const skill of Object.keys(magmaMoves)) {
      const pose = magmaPose();
      const enemy = Object.freeze({...boss, moving:false, skill, windup:.1});
      const {key,col,flip:mirrored} = pose(enemy,hero,[],0,false);
      assert.deepEqual([key,col,mirrored], ['danh-'+row,0,flip]);
      const fire = pose({...enemy, windup:1},reverse,[],1,false);
      assert.equal(fire.flip,flip);
      assert.equal(fire.key,skill === 'spin' ? 'mai' : 'danh-'+row);
      assert.equal(fire.col, {bite:0,stomp:0,magma:2,heat:3,ember:3,spin:0}[skill]);
    }
  });
}

test('Hỏa Quy nhìn theo tia giữa đã chốt và giữ dáng lật mai, ngủ', () => {
  const select = magmaPose(), boss = {x:0,y:0,id:'hoa-quy',skill:'magma',windup:.8};
  const rays = [-45,0,45].map(ty => ({skill:'magma',owner:boss.id,tx:-100,ty}));
  assert.deepEqual(select(boss,{x:40,y:80},rays,0,false),{key:'danh-2',col:2,flip:false});
  assert.equal(select({...boss,stun:2},null,[],0,false).col,2);
  assert.equal(select(boss,null,[],0,false,13).col,3);
});

for (const [dir, axis] of Object.entries(directions)) {
  test('Cắn ' + axis.label + ' khóa hướng, khép hàm và chỉ trúng một lần', () => {
    const hits = [];
    const battle = createMagmaBattle({onDamage:(raw,a) => hits.push([a.skill, raw])});
    const boss = battle.enemies[0], pose = magmaPose();
    const hero = {x:boss.x+axis.x*78,y:boss.y+axis.y*78,hp:5000};
    battle.update(1.1, hero);
    assert.equal(boss.skill,'bite');
    const facing = pose(boss,hero,battle.attacks,battle.elapsed,false);
    assert.equal(facing.flip, Number(dir)>0 && dir!=='2');
    battle.update(.51,hero);
    const jaw = pose(boss,{x:0,y:0},battle.attacks,battle.elapsed,false);
    assert.equal(jaw.key, facing.key);
    assert.equal(jaw.flip, facing.flip);
    assert.equal(jaw.col,2);
    assert.deepEqual(hits,[]);
    battle.update(.24,hero);
    const closed = pose({...boss,struck:'bite'},hero,battle.attacks,battle.elapsed,false);
    assert.equal(closed.col,0);
    assert.ok(closed.dx*axis.x+closed.dy*axis.y > 0);
    battle.update(.27,hero);
    assert.deepEqual(hits,[['bite',720]]);
  });
}

test('Cắn có thể né ngang khi đã báo đòn', () => {
  const hits = [];
  const battle = createMagmaBattle({onDamage:raw => hits.push(raw)});
  const hero = {x:480,y:340,hp:5000};
  battle.update(1.3,hero);
  assert.equal(battle.enemies[0].skill,'bite');
  hero.x+=50;
  battle.update(.7,hero);
  assert.deepEqual(hits,[]);
});

test('Hỏa Quy xen kẽ Cắn, giữ hồi chiêu riêng theo pha và theo trận', () => {
  const cooldowns = {bite:1.5,stomp:8,magma:12,ember:16,spin:14,heat:18};
  for (const [id,cd] of Object.entries(cooldowns)) assert.equal(magmaMoves[id].cooldown,cd);
  for (const phase of [1,2,3]) {
    const battle = createMagmaBattle({}), boss = battle.enemies[0];
    boss.phase = phase;
    const times = {}, order = [];
    for (let i=0; i<60*60; i++) {
      const range = i%600<450 ? 78 : 175;
      battle.update(1/60,{x:boss.x,y:boss.y+range,hp:50000});
      for (const e of battle.events) {
        if (e.type!=='warning' || e.at!==battle.elapsed) continue;
        const {skill,at} = e;
        if (times[skill]) assert.ok(at-times[skill] >= cooldowns[skill]*(phase===3?.8:1)-1e-8,skill);
        times[skill] = at;
        order.push(skill);
      }
    }
    assert.deepEqual(order.slice(0,3),['bite','stomp','bite']);
    assert.deepEqual(new Set(order),new Set(phase===1?['bite','stomp','magma','spin']:Object.keys(cooldowns)));
  }
});

test('Phá thế ngắt Cắn trước khi khép hàm', () => {
  const hits = [], battle = createMagmaBattle({onDamage:raw => hits.push(raw)});
  const hero = {x:480,y:340,hp:5000}, boss = battle.enemies[0];
  battle.update(1.25,hero);
  assert.equal(boss.skill,'bite');
  for (let i=0; i<6; i++) battle.hit(boss.id,1100);
  assert.equal(boss.stun,4);
  battle.update(3.8,hero);
  assert.equal(boss.skill,'');
  assert.deepEqual(hits,[]);
  assert.equal(battle.attacks.length,0);
});

test('Chuyển pha ngắt Giậm chân nhưng không xóa hồi chiêu', () => {
  const battle = createMagmaBattle({}), boss = battle.enemies[0];
  const hero = {x:480,y:340,hp:5000};
  battle.update(2.4,hero);
  assert.equal(boss.skill,'stomp');
  battle.hit(boss.id,50000);
  assert.equal(boss.phase,2);
  assert.equal(boss.skill,'');
  for (let i=0;i<210;i++) {
    battle.update(1/30,hero);
    assert.notEqual(boss.skill,'stomp');
  }
});

test('Hồi Cắn là 1,5 giây, còn 1,2 giây khi nổi giận', () => {
  for (const [phase,cd] of [[1,1.5],[3,1.2]]) {
    const pick = magmaTactics();
    // Lấy hết các đòn khả dụng ở cự ly gần tại cùng mốc thời gian để cô lập bộ đếm.
    const used = new Set();
    for(let i=0;i<6;i++){
      const skill = pick(phase,0,78);
      if(!skill) break;
      assert.ok(!used.has(skill));
      used.add(skill);
    }
    assert.ok(used.has('bite'));
    assert.equal(pick(phase,cd-.001,78),undefined);
    assert.equal(pick(phase,cd+.001,78),'bite');
  }
});
