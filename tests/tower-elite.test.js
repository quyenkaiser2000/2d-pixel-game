import assert from 'node:assert/strict';
import test from 'node:test';
import {existsSync} from 'node:fs';
import {directions} from '../src/characters/directions.js';
import {createPlayer} from '../src/characters/player.js';
import {createTowerBattle,guardianKind,insideThreat,skillCooldown,towerBosses,towerStart} from '../src/tower/enemies.js';
import {createTowerDuel} from '../src/tower/duel.js';
import {guardianFall} from '../src/tower/arena.js';
import {guardianFrame,guardianPose,loadGuardianArt} from '../src/tower/guardian-art.js';

function hero(floor) {
  const [x,y]=towerStart(floor);
  return {x,y,direction:-1,hp:8000};
}

test('Xem trước chỉ tải ảnh đứng, khiêu chiến tải đủ ba bộ ảnh và dùng lại sân tầng 5, 2',async t=>{
  const original=globalThis.Image;
  t.after(()=>{if(original) globalThis.Image=original;else delete globalThis.Image;});
  globalThis.Image=class {
    set src(path) {
      this.file=new URL(path);
      assert.ok(existsSync(this.file),path);
      this.onload();
    }
  };
  for(const [level,court] of [[8,'thanh-moc-thu-yeu/san-moc'],[9,'thanh-doc-xa/san-xa']]) {
    const preview=await loadGuardianArt(level,true);
    assert.deepEqual(Object.keys(preview),level===8?['side']:['side','ivory']);
    if(level===9) assert.deepEqual(Object.keys(preview.ivory),['side']);
    const art=await loadGuardianArt(level);
    assert.ok(art.court.file.pathname.endsWith(court+'.webp'));
    assert.equal(art.side,preview.side);
    if(level===9) assert.equal(art.ivory.side,preview.ivory.side);
    for(const sheet of ['side','turns','idle','stride','attacks']) {
      assert.ok(art[sheet]);
      if(level===9) {
        assert.ok(art.ivory[sheet]);
        assert.notEqual(art[sheet].file.pathname,art.ivory[sheet].file.pathname);
      }
    }
  }
});

for(const level of [8,9]) {
  const {name,skills,kind}=towerBosses[level-1];
  test(name+' dùng đúng 8 hướng, giữ hướng ra đòn và gục ngã',()=>{
    const b=createTowerBattle(level);
    for(const enemy of b.enemies) {
      assert.equal(guardianKind(enemy.kind),kind);
      for(const [key,axis] of Object.entries(directions)) {
        const direction=Number(key);
        const target={x:enemy.x+100*axis.x,y:enemy.y+100*axis.y};
        const walk=new Set();
        for(let frame=0;frame<20;frame++){
          const {pose,direction:d}=guardianPose({...enemy,moving:true},target,{elapsed:frame*.05,attacks:[]});
          assert.equal(d,direction);
          walk.add(pose);
        }
        assert.equal(walk.size,5);
        for(const {id:skill,owner} of skills) {
          if(owner && owner!==enemy.kind) continue;
          const seen=new Set();
          for(let frame=0;frame<26;frame++) {
            const age=frame*.05,travel=skill==='gust'?.25:0;
            const attack={owner:enemy.id,direction,age,windup:1,travel,resolved:age>=1+travel,skill};
            const state=guardianFrame({enemies:[enemy],attacks:[attack],elapsed:age},0);
            const p=guardianPose(enemy,target,state);
            assert.equal(p.direction,direction);
            assert.ok(p.pose>=0 && p.pose<(p.sheet==='attacks'?5:20));
            seen.add(p.sheet+p.pose);
          }
          assert.ok(seen.size>1,skill);
        }
        const fallen=guardianPose({...enemy,hp:0},target,b,direction,false,.9);
        assert.equal(fallen.direction,direction);
        assert.equal(fallen.pose%5,4);
      }
    }
  });
  test(name+' chỉ dùng chiêu riêng, hồi chiêu độc lập cả trong tuần Cuồng Nộ',()=>{
    for(const modifier of [undefined,'fury']) {
      const events=[];
      const b=createTowerBattle(level,{modifier,level:7,onEvent:e=>{if(e.type==='warning') events.push(e);}});
      const initial=b.snapshot().enemies;
      if(level===9) b.hit(initial[0].id,1000);
      b.update(49,hero(level));
      for(const actor of initial) {
        const own=skills.filter(s=>!s.owner || s.owner===actor.kind);
        assert.deepEqual(Object.keys(actor.cooldowns),own.map(s=>s.id));
        for(const s of own) {
          const duration=skillCooldown(s,modifier);
          const casts=events.filter(e=>e.skill===s.id);
          assert.ok(casts.length>=2,s.id);
          assert.equal(actor.cooldownDurations[s.id],duration);
          assert.equal(actor.cooldowns[s.id],0);
          for(const [i,c] of casts.entries()) {
            assert.equal(c.enemyId,actor.id);
            if(i) assert.ok(c.at-casts[i-1].at>=duration-1e-6,s.id);
          }
        }
      }
    }
  });
}

test('Ẩn Phong bỏ khóa, giữ nguyên điểm hiện hình, Phong Trảo né được sau khi báo đòn',()=>{
  const d=createTowerDuel(createPlayer(),{floor:8});
  const b=d.state(),cat=d.focus(),player=hero(8);
  b.update(1.2,player);
  assert.ok(cat.hidden && !d.focus());
  assert.ok(!d.pick(cat.x,cat.y-40));
  assert.equal(b.hit(cat.id,999),0);
  const [mark]=b.attacks;
  assert.equal(mark.tx,player.x+51);
  b.update(.75,{...player,direction:1});
  assert.equal(d.focus(),cat);
  assert.deepEqual([cat.x,cat.y],[mark.tx,mark.ty]);
  b.update(.22,player);
  const rake=b.attacks.find(a=>a.skill==='rake');
  assert.ok(insideThreat(rake,player));
  b.update(.72,{...player,y:player.y+140});
  assert.ok(!b.events.some(e=>e.type==='hurt'));
});

test('Hàn Nha trói đúng đường băng và không trói khi lướt hoặc đỡ',()=>{
  for(const mode of ['hit','dash','block','evade']) {
    const b=createTowerBattle(9,{onDamage:raw=>mode==='block'?0:raw});
    const player=hero(9);
    b.update(2.65,player);
    const line=b.attacks.find(a=>a.skill==='frost');
    assert.ok(insideThreat(line,player));
    b.update(.75,{...player,dashing:mode==='dash',y:mode==='evade'?450:player.y});
    assert.equal(b.status.root>0,mode==='hit');
  }
});

test('Song Sinh hồi đúng 5% và bị ngắt khi một trong hai con gục',()=>{
  for(const killed of [undefined,0,1]) {
    const b=createTowerBattle(9),[jade]=b.enemies;
    b.hit(jade.id,700);
    b.update(4.8,hero(9));
    assert.ok(b.attacks.some(a=>a.skill==='bond'));
    if(killed!==undefined) b.hit(b.enemies[killed].id,9999);
    const before=jade.hp;
    b.update(1.4,hero(9));
    assert.equal(jade.hp-before,killed===undefined?Math.round(jade.maxHp*.05):0);
    if(killed!==undefined) {
      b.update(15,hero(9));
      assert.ok(!b.attacks.some(a=>a.skill==='bond'));
    }
  }
});

test('Khóa được mỗi rắn, chỉ gục một lần theo đúng thứ tự, chỉ thắng khi cả hai hết máu',()=>{
  for(const first of [0,1]) {
    const d=createTowerDuel(createPlayer(),{floor:9});
    const b=d.state(),a=b.enemies[first],other=b.enemies[1-first];
    assert.ok(d.pick(a.x,a.y-78));
    assert.equal(d.focus(),a);
    d.target();
    assert.equal(d.focus(),other);
    b.update(1,hero(9));
    b.hit(a.id,9999);
    assert.ok(!b.won);
    b.update(.48,hero(9));
    assert.ok(Math.abs(guardianFall(a,b.elapsed,undefined,0)-.5)<.001);
    b.update(1,hero(9));
    b.hit(other.id,9999);
    assert.ok(b.won);
    assert.equal(guardianFall(a,b.elapsed,b.elapsed,.3),1);
    assert.equal(guardianFall(other,b.elapsed,b.elapsed,.3),.3);
    assert.deepEqual(b.attacks,[]);
  }
});
