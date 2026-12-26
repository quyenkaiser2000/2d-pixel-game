import {test} from 'node:test';
import assert from 'node:assert/strict';
import {kunBranch as branch,kunMountIds} from '../src/characters/kun.js';
import {createMountCombat,absorbCraneShield,kunHit,tickKunRecovery} from '../scripts/mount-combat.mjs';

test('Năm kỹ năng tự kích hoạt khi cưỡi hoặc xuất chiến, giới hạn hồi máu và thời lượng',()=>{
  for (const deployed of [false,true]) for (const {id,duration} of branch.skills) {
    const kun=branch.restore({id:'pet',tier:5,skills:[id],skill:id,deployed,trait:1});
    delete kun.spirit; // Compatibility with the archived tower combat format.
    const player={accountId:1,kun,stats:{maxHp:1000},health:{hp:500},state:{mt:deployed?undefined:kunMountIds[4]}};
    const battle=createMountCombat();
    if (id==='con-bang-ngu-hai') {
      battle.cast(player,1);
      assert.ok(!battle.snapshot(player,1).kunSupport.effect);
      player.health.hp=300;
    }
    battle.cast(player,100);
    assert.equal(battle.snapshot(player,100).kunSupport.effect.id,id);
    if (id==='thuy-linh') {
      tickKunRecovery(player,3100);
      tickKunRecovery(player,3100);
      assert.equal(player.health.hp,530);
    }
    if (id==='huyen-thuy-giap') assert.equal(absorbCraneShield(player,120,101),100);
    if (id==='hai-trieu') assert.equal(kunHit(player,20,150),duration-50);
    if (id==='bac-minh-thon-phe') {
      kunHit(player,500,101);
      assert.equal(player.health.hp,540);
      kunHit(player,5000,102);
      assert.equal(player.health.hp,600);
    }
    if (id==='con-bang-ngu-hai') {
      assert.equal(player.health.hp,380);
      assert.equal(absorbCraneShield(player,100,101),25);
    }
    battle.cast(player,100+duration);
    assert.ok(!battle.snapshot(player,100+duration).kunSupport.effect);
  }
});
