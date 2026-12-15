import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {createPlayer} from '../src/characters/player.js';
import {directions} from '../src/characters/directions.js';
import {createTowerDuel} from '../src/tower/duel.js';
import {createTowerBattle,kingIntroSeconds,kingChangeSeconds,skillCooldown,towerBosses} from '../src/tower/enemies.js';
import {guardianPose,kingForm,loadGuardianArt} from '../src/tower/guardian-art.js';

const hero={x:530,y:310,hp:1000,direction:-1};

test('Giới thiệu Yêu Vương không tính giờ, tiêu hao tài nguyên hoặc nhận lệnh đánh trước',async()=>{
  for(const weekly of [false,true]) {
    const room=createTowerDuel(createPlayer(),{floor:10,weekly});
    const remote=createTowerDuel(createPlayer(),{floor:10,weekly,send:()=>assert.fail('Lệnh trước khi bắt đầu')});
    const {hero:initial}=room.snapshot();
    assert.equal(room.introLeft(),kingIntroSeconds);
    room.advance(kingIntroSeconds-.1);
    remote.accept(room.snapshot());
    remote.advance(.3);
    for(const d of [room,remote]) {
      assert.equal(d.elapsed(),0);
      assert.equal(d.focus(),undefined);
      assert.equal(d.buttons.attack(),false);
      assert.equal(d.buttons.jump(),false);
      assert.equal(d.receive({x:1,y:0,act:'basic-attack'}),false);
      assert.equal(await d.goTo(544,289),false);
      assert.equal(d.state().attacks.length,0);
    }
    assert.deepEqual(room.snapshot().hero,initial);
    room.advance(.24);
    remote.accept(room.snapshot());
    for(const d of [room,remote]) {
      assert.equal(d.introLeft(),0);
      assert.ok(Math.abs(d.elapsed()-.14)<1e-6);
      assert.equal(d.focus().kind,'king');
    }
    assert.equal(room.receive({x:1,y:0}),true);
  }
  assert.equal(createTowerDuel(createPlayer(),{floor:9}).introLeft(),0);
});

test('Chỉ nhắm Mộc Linh khi còn khiên. Sau khi phá, đổi hẳn bộ ảnh giữa đợt hóa thân',()=>{
  const d=createTowerDuel(createPlayer(),{floor:10});
  d.advance(kingIntroSeconds);
  const b=d.state(),king=d.focus();
  b.hit(king.id,1e6);
  assert.ok(king.shield);
  const wards=b.enemies.slice(1);
  const targets=new Set();
  for(const plant of wards) {
    assert.equal(d.pick(plant.x,plant.y-43),true);
    targets.add(d.focus().id);
    assert.equal(d.pick(king.x,king.y-80),false);
  }
  assert.equal(targets.size,3);
  for(const plant of wards) b.hit(plant.id,1e6);
  assert.equal(d.focus().id,king.id);
  b.hit(king.id,1e6);
  assert.equal(king.phase,3);
  assert.equal(d.focus(),undefined);
  assert.equal(kingForm(king,b.elapsed),'king');
  b.update(kingChangeSeconds[3]*.6,hero);
  assert.equal(kingForm(king,b.elapsed),'beast');
  assert.equal(b.attacks.length,0);
  b.update(kingChangeSeconds[3]*.5,hero);
  assert.equal(d.focus().id,king.id);
  assert.equal(d.pick(king.x+65,king.y-57),true);
  b.hit(king.id,1e6);
  assert.equal(king.phase,4);
  assert.equal(kingForm(king,b.elapsed),'beast');
});

test('Đúng bộ chiêu và hồi chiêu theo từng mốc trong lượt thường và tuần Cuồng Nộ',()=>{
  for(const modifier of [undefined,'fury']) {
    const events=[];
    const b=createTowerBattle(10,{modifier,onEvent:e=>events.push(e)});
    const [king]=b.enemies;
    function check(seconds,ids) {
      events.length=0;
      b.update(seconds,hero);
      const casts=events.filter(e=>e.type==='warning');
      assert.deepEqual(new Set(casts.map(e=>e.skill)),new Set(ids));
      for(const id of ids) {
        const skill=towerBosses[9].skills.find(s=>s.id===id);
        const cooldown=skillCooldown(skill,modifier);
        assert.equal(king.cooldownDurations[id],cooldown);
        const a=casts.filter(e=>e.skill===id);
        for(let i=1;i<a.length;i++) assert.ok(a[i].at-a[i-1].at>=cooldown-1e-6);
      }
    }
    check(19,['vine','briar']);
    b.hit(king.id,1e6);
    for(const e of b.enemies.slice(1)) b.hit(e.id,1e6);
    b.hit(king.id,1e6);
    check(27,['bloom','vine','haven','briar']);
    b.hit(king.id,1e6);
    check(29,['thicket','vine','bloom','haven']);
  }
});

test('Tải riêng tranh giới thiệu khi vào trận và đủ bộ ảnh tám hướng cho cả hai dạng',async t=>{
  const old=globalThis.Image;
  t.after(()=>{if(old) globalThis.Image=old;else delete globalThis.Image;});
  globalThis.Image=class {
    set src(url) {
      this.path=new URL(url);
      assert.ok(existsSync(this.path),url);
      this.onload();
    }
  };
  const preview=await loadGuardianArt(10,true);
  assert.deepEqual(Object.keys(preview),['side','beast']);
  assert.deepEqual(Object.keys(preview.beast),['side']);
  const art=await loadGuardianArt(10);
  assert.ok(art.intro && art.sapling);
  assert.ok(art.court.path.pathname.endsWith('/thanh-moc-thu-yeu/san-moc.webp'));
  const [base]=createTowerBattle(10).enemies;
  for(const phase of [1,3]) for(const [direction,axis] of Object.entries(directions)) {
    const enemy={...base,phase,phaseAt:0,moving:true};
    const target={x:enemy.x+100*axis.x,y:enemy.y+100*axis.y};
    const steps=new Set();
    for(let i=0;i<20;i++) {
      const state={elapsed:3+i*.04,attacks:[]};
      const pose=guardianPose(enemy,target,state);
      assert.equal(pose.direction,+direction);
      assert.notEqual(art[pose.sheet],art.beast[pose.sheet]);
      steps.add(pose.pose);
    }
    assert.equal(steps.size,4);
    const fall=guardianPose({...enemy,hp:0},target,{elapsed:4,attacks:[]},+direction,false,.95);
    assert.equal(fall.pose%4,3);
  }
});
