import assert from 'node:assert/strict';
import {test} from 'node:test';
import {directions} from '../src/characters/directions.js';
import {createTowerBattle,insideThreat,skillCooldown,towerBosses} from '../src/tower/enemies.js';
import {guardianFrame,guardianPose,hasGuardianSheet} from '../src/tower/guardian-art.js';

const hero={x:602,y:320,hp:1000};

for(const floor of [4,5]) {
  const {name,kind,skills}=towerBosses[floor-1];
  test(name+' có hồi chiêu riêng, cả trong tuần Cuồng Nộ',()=>{
    for(const modifier of [undefined,'fury']) {
      const casts=[];
      const battle=createTowerBattle(floor,{modifier,onEvent(event){
        if(event.type==='warning') casts.push(event);
      }});
      const initial=battle.snapshot().enemies[0];
      if(floor===5) battle.hit(initial.id,initial.maxHp/2);
      battle.update(45,hero);
      for(const skill of skills) {
        const cd=skillCooldown(skill,modifier);
        assert.equal(initial.cooldownDurations[skill.id],cd);
        assert.equal(initial.cooldowns[skill.id],0);
        const times=casts.filter(e=>e.skill===skill.id).map(e=>e.at);
        assert.ok(times.length>=2,skill.id);
        for(let i=1;i<times.length;i++) assert.ok(times[i]-times[i-1]>=cd-1e-6);
      }
    }
  });

  test(name+' đi và thi triển đúng hướng, kể cả khi người chơi vòng ra sau',()=>{
    assert.ok(hasGuardianSheet(floor));
    const enemy={id:'guardian',kind,x:300,y:300};
    for(const [key,axis] of Object.entries(directions)) {
      const direction=Number(key);
      const target={x:300+100*axis.x,y:300+100*axis.y};
      const steps=new Set();
      for(let i=0;i<16;i++) {
        const frame=guardianPose({...enemy,moving:true},target,{elapsed:i/20,attacks:[]});
        assert.equal(frame.direction,direction);
        steps.add(frame.pose);
      }
      assert.equal(steps.size,4);
      for(const {id:skill} of skills) {
        const poses=new Set();
        for(let i=0;i<=130;i++) {
          const action={owner:enemy.id,skill,direction,age:i/100,windup:1,resolved:i>=100};
          const frame=guardianPose(enemy,hero,{elapsed:i/100,attacks:[action]});
          assert.equal(frame.direction,direction);
          assert.ok(Number.isInteger(frame.pose) && frame.pose>=0 && frame.pose<16);
          poses.add(frame.sheet+frame.pose);
        }
        if(Math.abs(direction)===1) assert.equal(poses.size,['root','vine'].includes(skill)?4:8,skill);
        else assert.ok(poses.size>=2);
      }
    }
  });
}

test('Phi Thân và Lạc Thạch khóa điểm rơi, không gây sát thương trên đường bay',()=>{
  const hits=[];
  const b=createTowerBattle(4,{onDamage:(_,a)=>hits.push(a.skill)});
  b.update(1.1,hero);
  const jump=b.attacks[0];
  assert.equal(jump.skill,'leap');
  assert.ok(!insideThreat(jump,{x:jump.x,y:jump.y}));
  const safe={...hero,y:500};
  b.update(.7,safe);
  const snapshot=b.snapshot(),frame=guardianFrame(snapshot,.05);
  assert.ok(frame.enemies[0].lift>75);
  assert.ok(frame.enemies[0].x>snapshot.enemies[0].x);
  b.update(.5,safe);
  const [ape]=b.enemies;
  assert.deepEqual([ape.x,ape.y,ape.lift],[hero.x,hero.y,0]);
  b.update(1.5,safe);
  const rock=b.attacks[0];
  assert.equal(rock.skill,'rock');
  assert.ok(insideThreat(rock,safe));
  assert.ok(!insideThreat(rock,hero));
  b.update(1.3,hero);
  assert.deepEqual(hits,[]);
});

test('Địa Phược tránh được khi nhảy, Đằng Tiên giữ đúng hướng khi sát góc',()=>{
  const b=createTowerBattle(5);
  b.update(2,{...hero,jumpHeight:18});
  assert.equal(b.status.root,0);
  const corner={...hero,x:113,y:98};
  b.update(.8,corner);
  const vine=b.attacks[0];
  assert.equal(vine.skill,'vine');
  assert.ok(insideThreat(vine,corner));
  assert.ok(!insideThreat(vine,hero));
});

test('Dẫn Sinh bỏ qua lúc đầy máu, hồi nếu không bị ngắt, cộng dồn sát thương để ngắt',()=>{
  const full=createTowerBattle(5);
  full.update(5,hero);
  assert.equal(full.enemies[0].cooldowns.mend,0);
  for(const interrupt of [true,false]) {
    const b=createTowerBattle(5),[e]=b.enemies;
    b.hit(e.id,300);
    b.update(5,hero);
    const cast=b.snapshot().attacks.find(a=>a.skill==='mend');
    assert.equal(cast.interrupt,Math.ceil(e.maxHp*.035));
    b.hit(e.id,cast.interrupt-1);
    assert.equal(b.snapshot().attacks[0].interrupt,1);
    if(interrupt) {
      b.hit(e.id,1);
      assert.equal(b.snapshot().attacks.length,0);
      assert.equal(e.skill,'');
      assert.ok(e.cooldowns.mend>0);
    }
    const before=e.hp;
    b.update(2.2,hero);
    assert.equal(e.hp,before+(interrupt?0:Math.round(e.maxHp*.068)));
  }
});

test('Mốc 50% hủy chiêu cũ, gọi một đợt gai và chỉ đánh một lần tại vùng giao nhau',()=>{
  const hits=[];
  const b=createTowerBattle(5,{onDamage:(_,a)=>hits.push(a.skill)});
  const [e]=b.enemies;
  b.update(1.1,hero);
  assert.equal(e.skill,'root');
  b.hit(e.id,e.maxHp/2);
  assert.equal(b.snapshot().attacks.length,0);
  b.update(1,hero);
  const spikes=b.snapshot().attacks;
  assert.equal(e.phase,2);
  assert.equal(spikes.length,5);
  assert.equal(spikes.filter(a=>!a.secondary).length,1);
  const between={...hero,y:hero.y+36};
  assert.equal(spikes.filter(a=>insideThreat(a,between)).length,2);
  b.update(1.2,between);
  assert.deepEqual(hits,['briar']);
});
