import assert from 'node:assert/strict';
import test from 'node:test';
import {existsSync} from 'node:fs';
import {directions} from '../src/characters/directions.js';
import {createPlayer} from '../src/characters/player.js';
import {createTowerDuel} from '../src/tower/duel.js';
import {createTowerBattle,hasGuardianArt,insideThreat,skillCooldown,towerBosses} from '../src/tower/enemies.js';
import {guardianFrame,guardianPose,loadGuardianArt} from '../src/tower/guardian-art.js';

const hero={x:602,y:320,hp:2000};

test('Xem trước chỉ tải hình ngang, vào trận dùng lại sân trúc và sân đá',async t=>{
  const seen=[];
  const Original=globalThis.Image;
  t.after(()=>{if(Original) globalThis.Image=Original;else delete globalThis.Image;});
  globalThis.Image=class {
    set src(url) {
      this.path=new URL(url);
      assert.ok(existsSync(this.path),this.path.pathname);
      seen.push(this.path.pathname);
      this.onload();
    }
  };
  for(const [floor,court] of [[6,'truc-lam-lang/san-truc.webp'],[7,'thiet-bi-hung/san-hung.webp']]){
    const start=seen.length;
    const preview=await loadGuardianArt(floor,true);
    assert.deepEqual(Object.keys(preview),['side']);
    assert.equal(seen.length,start+1);
    const art=await loadGuardianArt(floor);
    assert.equal(art.side,preview.side);
    assert.ok(art.court.path.pathname.endsWith('/'+court));
    assert.equal(!!art.pack,floor===6);
  }
});

for(const floor of [6,7]){
  const {kind,name,skills}=towerBosses[floor-1];
  test(name+' có đủ hướng di chuyển, giữ hướng ra đòn và gục ngã',()=>{
    assert.ok(hasGuardianArt(kind));
    const actor={id:'a',kind,x:360,y:320};
    for(const [key,axis] of Object.entries(directions)){
      const direction=Number(key);
      const target={x:360+70*axis.x,y:320+70*axis.y};
      const walk=new Set();
      for(let i=0;i<20;i++){
        const pose=guardianPose({...actor,moving:true},target,{elapsed:i/20,attacks:[]});
        assert.equal(pose.direction,direction);
        walk.add(pose.pose);
      }
      assert.equal(walk.size,5);
      for(const {id:skill} of skills){
        const changes=new Set();
        for(let i=0;i<30;i++){
          const age=i*.05,travel=['rush','ram'].includes(skill)?.3:0;
          const attack={skill,owner:'a',direction,travel,age,windup:1,resolved:age>=1+travel};
          const pose=guardianPose(actor,hero,{elapsed:age,attacks:[attack]});
          if(age<1+travel+(skill==='bite'?.17:.32)) assert.equal(pose.direction,direction);
          const count={side:20,turns:20,stride:20,attacks:8,idle:8}[pose.sheet];
          assert.ok(Number.isInteger(pose.pose) && pose.pose>=0 && pose.pose<count);
          changes.add(pose.sheet+pose.pose);
        }
        assert.ok(changes.size>=2,skill);
      }
      const fallen=guardianPose({...actor,hp:0},hero,{attacks:[],elapsed:1},direction,false,.83);
      assert.equal(fallen.direction,direction);
      assert.equal(fallen.pose%5,4);
    }
  });
  test(name+' hồi chiêu độc lập cả trong tuần Cuồng Nộ',()=>{
    for(const modifier of [undefined,'fury']){
      const casts=[];
      const battle=createTowerBattle(floor,{level:9,modifier,onEvent(event){
        if(event.type==='warning' && event.enemyId===battle.enemies[0].id) casts.push(event);
      }});
      const boss=battle.enemies[0];
      for(let i=0;i<60;i++){
        battle.update(1,hero);
        if(i===15) for(const cub of battle.enemies.slice(1)) battle.hit(cub.id,5000);
        assert.ok(battle.enemies.length<=3);
      }
      for(const skill of skills){
        const duration=skillCooldown(skill,modifier);
        assert.ok(duration>0);
        assert.equal(boss.cooldownDurations[skill.id],duration);
        const starts=casts.filter(e=>e.skill===skill.id).filter((e,i)=>skill.id!=='ram' || i%2===0);
        assert.ok(starts.length>=2,skill.id);
        for(let i=1;i<starts.length;i++) assert.ok(starts[i].at-starts[i-1].at>=duration-1e-6,skill.id);
      }
    }
  });
}

test('Lang Đàn hiện đúng hai điểm gọi, giữ cả đàn khi nội suy và khóa được từng con',()=>{
  const battle=createTowerBattle(6);
  battle.update(1.15,hero);
  const marks=battle.attacks.map(a=>[a.tx,a.ty]);
  assert.equal(marks.length,2);
  for(let i=0;i<110 && battle.enemies.length===1;i++) battle.update(.01,hero);
  const byY=(a,b)=>a[1]-b[1];
  assert.deepEqual(battle.enemies.slice(1).map(e=>[e.x,e.y]).sort(byY),marks.sort(byY));
  battle.update(.45,hero);
  const prev=battle.snapshot().enemies;
  battle.update(.066,hero);
  const snap=battle.snapshot();
  const frame=guardianFrame(snap,.033,prev);
  assert.equal(frame.enemies.length,3);
  for(const e of frame.enemies.slice(1)){
    const x=list=>list.find(item=>item.id===e.id).x;
    assert.ok(Math.abs(e.x-(x(prev)+x(snap.enemies))/2)<1e-6);
  }
  const duel=createTowerDuel(createPlayer(),{floor:6});
  duel.state().update(4.8,hero);
  const [boss,a,b]=duel.state().enemies;
  assert.ok(Math.abs(a.x-b.x)>90);
  assert.ok(duel.pick(a.x,a.y-24));
  assert.equal(duel.focus(),a);
  duel.target();
  assert.equal(duel.focus(),b);
  duel.state().hit(boss.id,9999);
  assert.ok(duel.state().won);
  assert.equal(duel.state().attacks.length,0);
  assert.ok(duel.state().enemies.every(e=>!e.hp));
});

test('Liên Hoàn Húc khóa lại hướng, hai lượt dùng chung hồi chiêu, lướt né được cả hai',()=>{
  const hits=[];
  const b=createTowerBattle(7,{onDamage:(raw,a)=>{hits.push(a.pass);return raw;}});
  b.update(1.94,hero);
  const first=b.attacks[0];
  const prediction=guardianFrame(b.snapshot(),.04);
  assert.ok(prediction.enemies[0].x>b.enemies[0].x);
  assert.equal(first.pass,1);
  b.update(.49,{...hero,dashing:true});
  const before=b.enemies[0].cooldowns.ram;
  const moved={...hero,x:480,y:500,dashing:true};
  b.update(.37,moved);
  const second=b.attacks.find(a=>a.pass===2);
  assert.ok(second && second.age<second.windup);
  assert.notEqual(first.direction,second.direction);
  assert.ok(insideThreat(second,moved));
  assert.ok(b.enemies[0].cooldowns.ram<before);
  b.update(1.38,moved);
  assert.deepEqual(hits,[]);
  assert.equal(b.status.armorBreak,0);
  const direct=createTowerBattle(7,{onDamage:(raw,a)=>{hits.push(a.pass);return raw;}});
  direct.update(4.2,hero);
  assert.deepEqual(hits,[1,2]);
  assert.ok(direct.status.armorBreak>3);
});

test('Nhảy né được gai máu, Địa Chấn và Mộc Trận',()=>{
  for(const floor of [6,7]){
    const run=jumpHeight=>{
      const hits=new Set();
      const battle=createTowerBattle(floor,{onDamage:(raw,a)=>{hits.add(a.skill);return raw;}});
      battle.update(9.5,{...hero,jumpHeight});
      return hits;
    };
    const grounded=run(0),jumping=run(20);
    for(const id of floor===6?['howl']:['snare','tremor']){
      assert.ok(grounded.has(id));
      assert.ok(!jumping.has(id));
    }
  }
});
