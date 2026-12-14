import assert from 'node:assert/strict';
import {test} from 'node:test';
import {directions} from '../src/characters/directions.js';
import {createTowerBattle,insideThreat,skillCooldown,towerBosses} from '../src/tower/enemies.js';
import {guardianFrame,guardianPose} from '../src/tower/guardian-art.js';

const hero={x:602,y:320,hp:500};

test('Rắn và Hùng hồi chiêu lâu hơn 50% cả trong bảng chọn và trận đấu',()=>{
  for(const [floor,expected] of [[2,{spit:4.5,venom:10.5}],[3,{quake:10.5,claw:3.75}]]) {
    const {skills}=towerBosses[floor-1];
    assert.deepEqual(Object.fromEntries(skills.map(s=>[s.id,s.cooldown])),expected);
    assert.deepEqual(createTowerBattle(floor).snapshot().enemies[0].cooldownDurations,expected);
  }
});

for(const floor of [2,3]) {
  const {name,kind,skills}=towerBosses[floor-1];
  test(name+' hồi riêng từng chiêu, tính cả tuần Cuồng Nộ và lượt mới',()=>{
    for(const modifier of [undefined,'fury']){
      const casts=[];
      const battle=createTowerBattle(floor,{modifier,onEvent:e=>{
        if(e.type==='warning') casts.push(e);
      }});
      const first=battle.snapshot().enemies[0];
      battle.update(32,hero);
      for(const skill of skills) {
        const times=casts.filter(c=>c.skill===skill.id).map(c=>c.at);
        const cd=skillCooldown(skill,modifier);
        assert.ok(cd>0 && times.length>=3);
        assert.equal(first.cooldownDurations[skill.id],cd);
        for(let i=1;i<times.length;i++) assert.ok(times[i]-times[i-1]>=cd-1e-6);
        assert.equal(first.cooldowns[skill.id],0);
        assert.equal(createTowerBattle(floor).enemies[0].cooldowns[skill.id],0);
      }
    }
  });

  test(name+' giữ hướng báo chiêu và không hiển thị đánh trúng trước máy chủ',()=>{
    const enemy={id:'one',kind,x:300,y:300};
    for(const [key,axis] of Object.entries(directions)) {
      const direction=Number(key);
      const target={x:300+100*axis.x,y:300+100*axis.y};
      const state={elapsed:1,enemies:[enemy],attacks:[]};
      const moving={...enemy,moving:true};
      const steps=new Set();
      for(let i=0;i<16;i++) {
        const frame=guardianPose(moving,target,{...state,elapsed:i/20});
        assert.equal(frame.direction,direction);
        steps.add(frame.pose);
      }
      assert.equal(steps.size,4);
      for(const skill of skills) {
        const action={owner:enemy.id,skill:skill.id,age:.99,windup:1,direction,resolved:false};
        const predicted=guardianFrame({...state,attacks:[action]},.05);
        assert.equal(action.age,.99);
        assert.equal(predicted.attacks[0].age,1);
        const pose=guardianPose(enemy,{x:0,y:0},predicted);
        assert.equal(pose.direction,direction);
        if(['quake','spit'].includes(skill.id)) {
          const hit=guardianPose(enemy,target,{...state,attacks:[{...action,resolved:true,age:1.04}]});
          assert.notDeepEqual(pose,hit);
        }
      }
    }
  });
}

test('Bốn đòn ngang dùng đủ tám hình mỗi đòn, khung đánh trùng thời điểm tính sát thương',()=>{
  for(const [kind,skill,first,impact] of [['bear','quake',0,6],['bear','claw',8,13],
    ['cobra','spit',0,5],['cobra','venom',8,15]]) {
    const enemy={id:1,kind,x:0,y:0};
    const poseAt=age=>guardianPose(enemy,hero,{elapsed:age,attacks:[
      {owner:1,skill,age,windup:1,resolved:age>=1,direction:1}
    ]});
    const seen=new Set();
    for(let i=0;i<130;i++) seen.add(poseAt(i/100).pose);
    assert.deepEqual([...seen],Array.from({length:8},(_,i)=>first+i));
    assert.equal(poseAt(1).pose,impact);
  }
});

test('Độc Tiễn chĩa đúng người sát góc, Độc Đàm giữ nguyên tâm và không chặn lần phun kế tiếp',()=>{
  const battle=createTowerBattle(2);
  const corner={...hero,x:145,y:98};
  battle.update(1.1,corner);
  const shot=battle.attacks[0];
  assert.equal(shot.skill,'spit');
  assert.ok(insideThreat(shot,corner));
  const target={...hero,x:550,y:357};
  battle.update(2.3,target);
  const pool=battle.attacks.find(a=>a.skill==='venom');
  assert.equal(pool.tx,target.x);
  assert.equal(pool.ty,target.y);
  const snapshot=battle.snapshot();
  battle.update(2.25,corner);
  assert.ok(pool.resolved);
  assert.equal(pool.tx,target.x);
  assert.equal(snapshot.attacks.at(-1).resolved,false);
  assert.ok(battle.attacks.includes(pool));
  assert.equal(battle.enemies[0].skill,'spit');
});

test('Hùng bị trói khi người chơi ở xa không nện hụt, hết trói sẽ đuổi theo',()=>{
  const battle=createTowerBattle(3);
  const bear=battle.enemies[0],start=bear.x;
  const target={...hero,x:839};
  for(let i=0;i<7;i++) {
    battle.bind(bear.id,.8);
    battle.update(.75,target);
  }
  assert.equal(bear.x,start);
  assert.equal(battle.attacks.length,0);
  battle.update(1,target);
  assert.ok(bear.moving && bear.x>start);
  assert.equal(battle.attacks.length,0);
});
