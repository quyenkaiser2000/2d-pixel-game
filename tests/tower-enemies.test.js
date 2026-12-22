import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createTowerBattle,insideThreat,kingChangeSeconds,towerBosses,towerStart} from '../src/tower/enemies.js';

const [x,y]=towerStart(2);
const hero={x,y,hp:122,direction:-1};

test('All ten guardians telegraph damaging skills and keep snapshots serializable',()=>{
  assert.equal(towerBosses.length,10);
  for(let level=1;level<=10;level++) {
    const warnings=new Set(),impacts=new Set();
    const battle=createTowerBattle(level,{onEvent(event){
      const key=event.enemyId+event.skill;
      if(event.type==='warning') warnings.add(key);
      if(event.type==='impact') {
        assert.ok(warnings.has(key),key);
        impacts.add(event.skill);
      }
    }});
    for(let i=0;i<42;i++) {
      battle.update(1,hero);
      if(level===5 && i===13) battle.hit(battle.enemies[0].id,1100);
      if(level===10 && [9,10,17,30].includes(i)) {
        for(const e of [...battle.enemies]) if(i===10?!e.boss:e.boss) battle.hit(e.id,99999);
      }
      assert.deepEqual(JSON.parse(JSON.stringify(battle.snapshot())),battle.snapshot());
    }
    assert.ok(impacts.size>=2,'floor '+level);
  }
});

test('Charge hits along its moving edge, is dodgeable and cannot hit twice',()=>{
  const count=dashing=>{
    let hits=0;
    const b=createTowerBattle(1,{onDamage(){hits++;}});
    b.update(1.5,hero);
    assert.equal(hits,0);
    b.update(1,{...hero,dashing});
    return hits;
  };
  assert.equal(count(false),1);
  assert.equal(count(true),0);
  const b=createTowerBattle(1,{onDamage(){assert.fail('Following the wolf should be safe');}});
  b.update(1.99,hero);
  b.update(.55,{...hero,x:480,y:228});
});

test('Dodge and guard protect against stun, armor break and binding',()=>{
  for(const [level,seconds,status] of [[3,3.6,'stun'],[5,2,'root'],[7,2.3,'armorBreak']]) {
    const normal=createTowerBattle(level);
    normal.update(seconds,hero);
    assert.ok(normal.status[status]>0,'floor '+level);
    const guarded=createTowerBattle(level,{onDamage:()=>0});
    guarded.update(seconds,hero);
    assert.equal(guarded.status[status],0);
    const dodge=createTowerBattle(level);
    dodge.update(seconds,{...hero,dashing:true});
    assert.equal(dodge.status[status],0);
  }
  const jump=createTowerBattle(3);
  jump.update(3.6,{...hero,jumpHeight:25});
  assert.equal(jump.status.stun,0);
});

test('Both snakes must fall, and Bạch Xà can heal the other serpent',()=>{
  const b=createTowerBattle(9),[jade,ivory]=b.enemies;
  b.hit(jade.id,600);
  const before=jade.hp;
  b.update(7,hero);
  assert.ok(jade.hp>before);
  b.hit(ivory.id,99999);
  assert.equal(b.won,false);
  b.hit(jade.id,99999);
  assert.equal(b.won,true);
});

test('King thresholds stop lethal overkill and the three healing wards can be destroyed individually',()=>{
  const b=createTowerBattle(10),king=b.enemies[0];
  b.hit(king.id,99999);
  assert.equal(king.phase,2);
  const saplings=b.enemies.filter(e=>!e.boss);
  assert.equal(saplings.length,3);
  assert.equal(b.hit(king.id,99999),0);
  b.update(1.7,hero);
  assert.ok(king.hp>king.maxHp*.7);
  for(const plant of saplings) {
    assert.equal(b.hit(king.id,99999),0);
    b.hit(plant.id,99999);
  }
  assert.equal(king.shield,false);
  b.hit(king.id,99999);
  assert.equal(king.phase,3);
  assert.equal(b.hit(king.id,99999),0);
  b.update(kingChangeSeconds[3]+.01,hero);
  b.hit(king.id,99999);
  assert.equal(king.phase,4);
  assert.equal(b.hit(king.id,99999),0);
  b.update(kingChangeSeconds[4]+.01,hero);
  assert.equal(b.won,false);
  b.hit(king.id,99999);
  assert.equal(b.won,true);
  const safe={skill:'haven',tx:400,ty:215,radius:60};
  assert.ok(!insideThreat(safe,{x:420,y:216}));
  assert.ok(insideThreat(safe,hero));
});

test('The weekly guardian uses challenge level stats and the fury modifier shortens warnings',()=>{
  const base=createTowerBattle(2),swapped=createTowerBattle(2,{level:5,modifier:'fury'});
  base.update(1.2,hero);
  swapped.update(1.2,hero);
  assert.ok(swapped.enemies[0].hp>base.enemies[0].hp);
  assert.ok(swapped.attacks[0].windup<base.attacks[0].windup);
});

test('Quái tháp bị choáng rồi đi chậm, thủ vệ không bị',()=>{
  const walk=slowed=>{
    const battle=createTowerBattle(1), enemy=battle.enemies[0];
    enemy.boss=false;
    const far={...hero,x:enemy.x-420,y:enemy.y};
    if(slowed) battle.slow(enemy.id,60,.4);
    battle.update(.1,far);
    const from=enemy.x;
    for(let i=0;i<3;i++) battle.update(.1,far);
    return Math.abs(enemy.x-from);
  };
  assert.ok(walk(false)>0);
  assert.ok(Math.abs(walk(true)/walk(false)-.6)<1e-6);
  const battle=createTowerBattle(1), boss=battle.enemies.find(e=>e.boss);
  battle.stun(boss.id,2);
  assert.ok(!(boss.stun>0));
});
