import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createPlayer, applyEquipment, applyPlayerTier, startingTier} from '../src/characters/player.js';
import {cultivationTiers, foundationTier, mortalTier} from '../src/characters/cultivation-tiers.js';
import {snapshotPlayer,restorePlayer} from '../src/characters/player-save.js';
import {artifacts, activeArtifact, previewArtifact, applyArtifact, artifactStats, maxArtifactLevel} from '../src/characters/artifacts.js';
import {equipmentMaterials} from '../src/characters/equipment.js';
import {enhanceEquipment, previewEnhancement} from '../src/characters/equipment-enhancement.js';
import {calculateCombatPower} from '../src/skills/combat-stats.js';

function stock(tier=foundationTier) {
  const player=createPlayer(tier);
  player.currency.linhThach=5000;
  for (const {id} of equipmentMaterials) player.equipment.materials[id]=100;
  return player;
}

for (const item of artifacts) {
  const {id,minimumTier}=item;
  test(id+' has art, a realm gate, obtainable costs and five permanent levels',()=>{
    const image=readFileSync(new URL('../assets/ui/artifacts/'+id+'.png',import.meta.url));
    assert.deepEqual([image.readUInt32BE(16),image.readUInt32BE(20)],[64,64]);
    const before=stock(cultivationTiers[cultivationTiers.indexOf(minimumTier)-1]??mortalTier);
    assert.equal(applyArtifact(before,{action:'craft',id}),null);
    const player=stock(minimumTier);
    const initial={...player.stats};
    const act=action=>applyArtifact(player,{action,id});
    assert.equal(act('equip'),null);
    assert.equal(act('upgrade'),null);
    for (let level=1;level<=maxArtifactLevel;level++){
      const {costs,stones}=previewArtifact(player,id);
      const oldStones=player.currency.linhThach;
      const oldStock={...player.equipment.materials};
      assert.equal(act(level===1?'craft':'upgrade').level,level);
      assert.equal(player.currency.linhThach,oldStones-stones);
      for (const [key,n] of Object.entries(costs)) {
        assert.ok(equipmentMaterials.some(m=>m.id===key&&m.available));
        assert.equal(player.equipment.materials[key],oldStock[key]-n);
      }
      if(level===1) {
        assert.deepEqual(player.stats,initial);
        assert.ok(act('equip'));
      }
      const stats=artifactStats(item,level);
      for(const [key,n] of Object.entries(stats))assert.equal(player.stats[key],initial[key]+n);
      for(const [key,n] of Object.entries(item.bonus))assert.equal(stats[key]??0,n*Math.floor((level-1)/2));
      assert.equal(activeArtifact(player.equipment).level,level);
    }
    const maxed=structuredClone(snapshotPlayer(player));
    for (const action of ['upgrade','equip','craft','bad']) assert.equal(act(action),null);
    assert.deepEqual(snapshotPlayer(player),maxed);
    assert.deepEqual(restorePlayer(maxed).player.stats,player.stats);
    assert.ok(act('unequip'));
    assert.deepEqual(player.stats,initial);
    assert.equal(player.equipment.inventory.length,0);
    assert.deepEqual(player.equipment.equipped,{});
  });
}

test('Failed crafting does not debit partial payment or allocate a level',()=>{
  const player=stock(startingTier);
  player.equipment.materials.hide=0;
  const before=structuredClone(snapshotPlayer(player));
  for(const id of ['thanh-lien','unknown',null,'__proto__'])assert.equal(applyArtifact(player,{action:'craft',id}),null);
  assert.deepEqual(snapshotPlayer(player),before);
  player.equipment.materials.hide=1;
  player.currency.linhThach=7;
  assert.equal(applyArtifact(player,{action:'craft',id:'thanh-lien'}),null);
  assert.equal(player.equipment.materials.hide,1);
});

test('One active artifact survives gear changes, enhancement and cultivation without stacking or healing',()=>{
  const player=stock();
  for(const id of ['thanh-lien','loi-an']){
    assert.ok(applyArtifact(player,{action:'craft',id}));
    assert.ok(applyArtifact(player,{action:'equip',id}));
  }
  assert.equal(player.stats.maxHp,player.tier.stats.maxHp);
  assert.equal(applyArtifact(player,{action:'unequip',id:'thanh-lien'}),null);
  const hero={player,hp:70,stamina:60,qi:30};
  const gear='hoang-ha-weapon';
  player.equipment.inventory.push(gear);
  assert.ok(applyEquipment(hero,'weapon',gear));
  const preview=previewEnhancement(player,gear);
  assert.equal(preview.powerBefore,calculateCombatPower(player.stats));
  assert.equal(enhanceEquipment(player,gear,{roll:()=>0}).status,'success');
  assert.equal(preview.powerAfter,calculateCombatPower(player.stats));
  assert.ok(applyEquipment(hero,'weapon',null));
  assert.ok(applyArtifact(player,{action:'equip',id:'thanh-lien'}));
  applyPlayerTier(hero,cultivationTiers[2]);
  assert.equal(player.stats.maxHp,player.tier.stats.maxHp+12);
  assert.equal(hero.hp,70);
});
