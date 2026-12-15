import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createTowerBattle,skillCooldown,towerBosses} from '../src/tower/enemies.js';

const hero={x:548,y:417,hp:100};
const base={rush:6,bite:2};

test('Lang Đột and Liên Nha recharge independently from windup, including both bite hits',()=>{
  const events=[];
  const battle=createTowerBattle(1,{onEvent:event=>events.push(event)});
  const wolf=battle.enemies[0];
  assert.deepEqual(wolf.cooldowns,{rush:0,bite:0});
  assert.deepEqual(wolf.cooldownDurations,base);
  battle.update(1.2,hero);
  const opening=battle.snapshot().enemies[0];
  assert.equal(opening.skill,'rush');
  assert.ok(opening.cooldowns.rush>5.7 && opening.cooldowns.rush<6);
  assert.equal(opening.cooldowns.bite,0);

  battle.update(2.5,hero);
  const casts=events.filter(event=>event.type==='warning');
  assert.deepEqual(casts.map(event=>event.skill),['rush','bite']);
  const bites=events.filter(event=>event.type==='impact' && event.skill==='bite');
  assert.equal(bites.length,2);
  assert.ok(Math.abs(bites[1].at-bites[0].at-.33)<.04);
  for(const {at,skill} of casts) {
    assert.ok(Math.abs(wolf.cooldowns[skill]-(base[skill]-(battle.elapsed-at)))<1e-6);
  }
  assert.equal(opening.cooldowns.bite,0);
  assert.ok(opening.cooldowns.rush>wolf.cooldowns.rush);
  assert.deepEqual(battle.snapshot().enemies[0].cooldowns,wolf.cooldowns);

  battle.update(21,hero);
  for(const [skill,cooldown] of Object.entries(base)){
    const times=events.filter(e=>e.type==='warning' && e.skill===skill).map(e=>e.at);
    assert.ok(times.length>=3);
    for(let i=1;i<times.length;i++) assert.ok(times[i]-times[i-1]>=cooldown-1e-6);
  }
});

test('The wolf pursues a retreating player while recharging and does not bite empty ground',()=>{
  const battle=createTowerBattle(1);
  battle.update(3.7,hero);
  const wolf=battle.enemies[0],previousX=wolf.x;
  assert.ok(wolf.cooldowns.rush>0 && wolf.cooldowns.bite>0);
  const far={...hero,x:120};
  battle.update(.35,far);
  assert.ok(wolf.moving && wolf.x<previousX);
  battle.update(1.3,far);
  assert.equal(wolf.cooldowns.bite,0);
  assert.equal(wolf.skill,'');
  assert.ok(wolf.moving);
});

test('Fury shortens both wolf timers, with no carryover to new attempts or other wolves',()=>{
  const trial=createTowerBattle(1,{level:4,modifier:'fury'});
  const wolf=trial.enemies[0];
  for(const skill of towerBosses[0].skills) {
    assert.equal(skillCooldown(skill),base[skill.id]);
    assert.equal(skillCooldown(skill,'fury'),skill.cooldown/1.15);
    assert.equal(wolf.cooldownDurations[skill.id],skillCooldown(skill,'fury'));
  }
  trial.update(1.2,hero);
  assert.ok(wolf.cooldowns.rush>0 && wolf.cooldowns.rush<base.rush/1.15);
  assert.deepEqual(createTowerBattle(1).enemies[0].cooldowns,{rush:0,bite:0});
  assert.deepEqual(createTowerBattle(6).enemies[0].cooldowns,{pack:0,howl:0,rush:0,bite:0});
});
