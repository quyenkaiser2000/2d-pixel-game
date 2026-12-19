import {test} from 'node:test';
import assert from 'node:assert/strict';
import {applyArtifact,flightBonus} from '../src/characters/artifacts.js';
import {restorePlayer,snapshotPlayer} from '../src/characters/player-save.js';
import {createSwordsman} from '../src/characters/swordsman.js';
import {inventoryRows,readInventory} from '../scripts/account-store.mjs';
import {publicProfile} from '../scripts/accounts.mjs';
import {guardProgress} from '../scripts/progress-guard.mjs';

const id='thanh-phong-kiem';
const starter={tier:'truc-co-1',currency:{linhThach:500},equipment:{
  artifacts:{active:'thanh-lien',levels:{'thanh-lien':1}},materials:{'linh-thiet':20,frost:10}}};

test('Pháp Khí requires Trúc Cơ and cannot be granted by autosave',()=>{
  const {player}=restorePlayer({...starter,tier:'luyen-khi-9'});
  assert.equal(applyArtifact(player,{id,action:'craft'}),null);
  const fake=structuredClone(starter);
  fake.equipment.flightGear={active:id,levels:{[id]:5}};
  fake.equipment.materials['khi-'+id]=5;
  const saved=guardProgress(starter,fake,1).progress;
  assert.deepEqual(saved.equipment.flightGear,{levels:{},active:null});
  assert.equal(saved.equipment.materials['khi-'+id],undefined);
});

test('Thanh Phong Kiếm shares costs and seals, keeps Pháp Bảo and persists flight speed',()=>{
  const {player}=restorePlayer(starter);
  const act=action=>applyArtifact(player,{action,id});
  assert.equal(act('equip'),null);
  assert.equal(act('craft').level,1);
  assert.equal(player.currency.linhThach,460);
  assert.equal(player.equipment.materials['linh-thiet'],16);
  assert.equal(act('craft'),null);
  assert.equal(act('equip').level,1);
  for (const level of [2,3,4,5]) assert.equal(act('upgrade').level,level);
  assert.equal(act('upgrade'),null);
  assert.deepEqual([1,2,3,4,5].map(flightBonus),[5,7,11,13,17]);
  const saved=snapshotPlayer(player);
  const restored=readInventory(Array.from(inventoryRows(saved.equipment),([material,quantity])=>({material,quantity})));
  assert.deepEqual(restored.flightGear,{active:id,levels:{[id]:5}});
  assert.deepEqual(restored.artifacts,starter.equipment.artifacts);
  const profile=publicProfile(saved);
  assert.equal(profile.flightLevel,5);
  function travel(actor) {
    const motion=createSwordsman([0,0],()=>true,()=>false,{axes:()=>({x:1,y:0})},undefined,actor);
    motion.move(.1);
    return motion.hero.x;
  }
  assert.equal(travel(player),travel(profile));
  assert.ok(Math.abs(travel(player)-13.65*1.35)<1e-6);
  assert.equal(act('unequip').level,5);
  assert.ok(Math.abs(travel(player)-13.65*1.18)<1e-6);
});
