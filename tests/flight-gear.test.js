import {test} from 'node:test';
import assert from 'node:assert/strict';
import {applyArtifact,flightBonus,previewArtifact,lotusId,mirrorId,flightAppearance} from '../src/characters/artifacts.js';
import {restorePlayer,snapshotPlayer} from '../src/characters/player-save.js';
import {createSwordsman} from '../src/characters/swordsman.js';
import {inventoryRows,readInventory} from '../scripts/account-store.mjs';
import {publicProfile} from '../scripts/accounts.mjs';
import {guardProgress} from '../scripts/progress-guard.mjs';

const id='thanh-phong-kiem';
const starter={tier:'luyen-khi-7',currency:{linhThach:2000},equipment:{
  artifacts:{active:'thanh-lien',levels:{'thanh-lien':1}},materials:{'linh-thiet':120,frost:60}}};

test('Pháp Khí requires Luyện Khí 7 and cannot be granted by autosave',()=>{
  const {player}=restorePlayer({...starter,tier:'luyen-khi-6'});
  assert.equal(applyArtifact(player,{id,action:'craft'}),null);
  const fake=structuredClone(starter);
  fake.equipment.flightGear={active:id,levels:{[id]:5}};
  fake.equipment.materials['khi-'+id]=5;
  const saved=guardProgress(starter,fake,1).progress;
  assert.deepEqual(saved.equipment.flightGear,{levels:{},active:null});
  assert.equal(saved.equipment.materials['khi-'+id],undefined);
});

test('Thanh Phong Kiếm adds stats and seals, keeps Pháp Bảo and persists flight speed',()=>{
  const {player}=restorePlayer(starter);
  const act=action=>applyArtifact(player,{action,id},()=>0);
  assert.equal(act('equip'),null);
  assert.equal(act('craft').level,1);
  assert.equal(player.currency.linhThach,1940);
  assert.equal(player.equipment.materials['linh-thiet'],114);
  assert.equal(act('craft'),null);
  assert.equal(act('equip').level,1);
  for (const level of [2,3,4,5]) assert.equal(act('upgrade').level,level);
  assert.equal(act('upgrade'),null);
  assert.deepEqual([1,2,3,4,5].map(level=>flightBonus(level)),[25,30,40,45,55]);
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
  assert.ok(Math.abs(travel(player)-13.65*1.55)<1e-6);
  assert.equal(act('unequip').level,5);
  assert.ok(Math.abs(travel(player)-9.828)<1e-6);
});

test('Thất bại trừ đúng chi phí một lần, giữ cấp, trang bị và chiến lực',()=>{
  const {player}=restorePlayer(starter);
  const before=player.stats;
  const power=()=>publicProfile(snapshotPlayer(player)).power;
  const base=power();
  for (const [level,chance] of [80,70,60,50,40].entries()) {
    const action=level?'upgrade':'craft';
    const view=previewArtifact(player,id);
    assert.equal(view.chance,chance);
    const old=structuredClone(player.equipment.flightGear);
    const materials={...player.equipment.materials};
    const stones=player.currency.linhThach;
    const previous=power();
    assert.equal(applyArtifact(player,{id,action},()=>chance/100).status,'failure');
    assert.equal(player.currency.linhThach,stones-view.stones);
    for (const [key,n] of Object.entries(view.costs)) assert.equal(player.equipment.materials[key],materials[key]-n);
    assert.deepEqual(player.equipment.flightGear,old);
    assert.equal(power(),previous);
    assert.equal(applyArtifact(player,{id,action},()=>0).status,'success');
    if (!level) {
      assert.equal(power(),base);
      applyArtifact(player,{id,action:'equip'});
    }
    assert.ok(power()>previous);
    assert.equal(player.stats.attack,before.attack+6+3*level);
    assert.equal(player.stats.defense,before.defense+3+2*level);
    assert.deepEqual(restorePlayer(snapshotPlayer(player)).player.stats,player.stats);
  }
  applyArtifact(player,{id,action:'unequip'});
  assert.equal(power(),base);
});

test('Trúc Cơ và Luyện Khí đều đi bộ khi không trang bị Pháp Khí',()=>{
  for(const tier of ['luyen-khi-7','truc-co-1']) {
    for(const [level,rate] of [1,1.25,1.30,1.40,1.45,1.55].entries()) {
      const flightGear={active:id,levels:{[id]:level}};
      const {player}=restorePlayer({...starter,tier,equipment:{...starter.equipment,flightGear}});
      for(const actor of [player,publicProfile(snapshotPlayer(player))]) {
        const motion=createSwordsman([0,0],()=>true,()=>false,{axes:()=>({x:1,y:0})},undefined,actor);
        motion.move(.1);
        assert.ok(Math.abs(motion.hero.x-(level===0 ? 9.828 : 13.65*rate))<1e-6);
      }
    }
  }
});

test('Phi Đài unlocks at LK9, replaces only the sword and survives a server round trip',()=>{
  const {player:locked}=restorePlayer({...starter,tier:'luyen-khi-8'});
  assert.equal(previewArtifact(locked,lotusId).unlocked,false);
  const {player}=restorePlayer({...starter,tier:'luyen-khi-9'});
  const act=(action,key=lotusId)=>applyArtifact(player,{id:key,action},()=>0);
  const base=player.stats;
  act('craft',id);
  act('equip',id);
  act('craft');
  assert.equal(player.equipment.flightGear.active,id);
  act('equip');
  for(const [i,bonus] of [30,35,45,50,60].entries()) {
    if(i) assert.equal(act('upgrade').level,i+1);
    const saved=snapshotPlayer(player);
    const profile=publicProfile(saved);
    assert.equal(profile.flightId,lotusId);
    assert.equal(profile.flightLevel,i+1);
    assert.equal(player.stats.maxHp,base.maxHp+90+35*i);
    assert.equal(player.stats.maxQi,base.maxQi+35+15*i);
    assert.equal(player.stats.attack,base.attack);
    for(const actor of [player,profile]) {
      const motion=createSwordsman([0,0],()=>true,()=>false,{axes:()=>({x:1,y:0})},undefined,actor);
      motion.move(.1);
      assert.ok(Math.abs(motion.hero.x-13.65*(1+bonus/100))<1e-6);
    }
    const rows=Array.from(inventoryRows(saved.equipment),([material,quantity])=>({material,quantity}));
    assert.deepEqual(readInventory(rows).flightGear,{active:lotusId,levels:{[id]:1,[lotusId]:i+1}});
  }
  act('equip',id);
  assert.equal(player.stats.maxHp,base.maxHp);
  assert.equal(publicProfile(snapshotPlayer(player)).flightId,id);
});

test('Thái Hư Cổ Kính mở ở Trúc Cơ, giữ đúng tầng và chỉ số khi lưu',()=>{
  const key='thai-hu-co-kinh';
  const locked=restorePlayer({...starter,tier:'luyen-khi-9'}).player;
  assert.equal(previewArtifact(locked,key).unlocked,false);
  const {player}=restorePlayer({...starter,tier:'truc-co-1'});
  const act=action=>applyArtifact(player,{id:key,action},()=>0);
  const base={...player.stats};
  act('craft');
  act('equip');
  for (const [i,speed] of [35,40,50,55,65].entries()) {
    if (i) act('upgrade');
    assert.equal(flightBonus(i+1,key),speed);
    assert.equal(player.stats.maxQi,base.maxQi+45+i*20);
    assert.equal(player.stats.defense,base.defense+6+i*3);
    const saved=snapshotPlayer(player);
    const profile=publicProfile(saved);
    assert.equal(profile.flightId,key);
    assert.equal(profile.flightLevel,i+1);
    const rows=Array.from(inventoryRows(saved.equipment),([material,quantity])=>({material,quantity}));
    assert.deepEqual(readInventory(rows).flightGear,{active:key,levels:{[key]:i+1}});
  }
  assert.equal(act('upgrade'),null);
});

test('Trúc Cơ tháo Pháp Khí rồi đăng nhập lại vẫn đi bộ và chịu địa hình',()=>{
  const {player}=restorePlayer({...starter,tier:'truc-co-1',equipment:{
    ...starter.equipment,flightGear:{active:id,levels:{[id]:1}}
  }});
  const walk=actor=>createSwordsman([0,0],()=>true,()=>false,{axes:()=>({x:1,y:0})},
    undefined,actor,()=>.5);
  const actor=walk(player);
  actor.move(.1);
  assert.ok(Math.abs(actor.hero.x-13.65*1.25)<1e-6);
  assert.ok(applyArtifact(player,{id,action:'unequip'}));
  const saved=snapshotPlayer(player);
  assert.equal(publicProfile(saved).flightLevel,0);
  for (const character of [actor,walk(restorePlayer(saved).player),walk(publicProfile(saved))]) {
    const start=character.hero.x;
    character.move(.1);
    assert.ok(Math.abs(character.hero.x-start-9.828*.5)<1e-6);
  }
});

test('Ngoại hình lưu riêng từng pháp khí và không đổi sức mạnh hay chi phí',()=>{
  const levels={[id]:5,[lotusId]:4,[mirrorId]:3};
  const {player}=restorePlayer({...starter,tier:'truc-co-1',equipment:{
    ...starter.equipment,flightGear:{active:id,levels}
  }});
  const before=snapshotPlayer(player),profile=publicProfile(before);
  const choose=(id,look)=>applyArtifact(player,{action:'appearance',id,look});
  for (const invalid of [0,6,1.5,'2',null,NaN]) assert.equal(choose(id,invalid),null);
  assert.equal(choose('thanh-lien',1),null);
  assert.equal(choose(mirrorId,4),null);
  for (const key of [id,lotusId,mirrorId]) {
    assert.equal(flightAppearance(player,key,levels[key]),levels[key]);
    assert.equal(choose(key,2).level,levels[key]);
  }
  const saved=snapshotPlayer(player),after=publicProfile(saved);
  assert.equal(after.flightLevel,5);
  assert.equal(after.flightLook,2);
  assert.equal(after.power,profile.power);
  assert.deepEqual(after.stats,profile.stats);
  assert.deepEqual(saved.currency,before.currency);
  assert.deepEqual(saved.equipment.materials,before.equipment.materials);
  const rows=Array.from(inventoryRows(saved.equipment),([material,quantity])=>({material,quantity}));
  const restored=readInventory(rows);
  assert.deepEqual(restored.flightGear,saved.equipment.flightGear);
  assert.deepEqual(restored.materials,saved.equipment.materials);
  assert.equal(flightAppearance(restorePlayer(saved).player,lotusId,4),2);
  assert.equal(choose(id,5).look,5);
  assert.equal(flightAppearance(player,id,5),5);
  assert.equal(flightAppearance(player,mirrorId,3),2);
  assert.equal(guardProgress(before,saved,1).progress.equipment.flightGear.looks,undefined);
});

test('Pháp khí giữ dáng đã chọn khi đột phá và bỏ qua ngoại hình chưa mở trong bản lưu',()=>{
  const {player}=restorePlayer({...starter,equipment:{...starter.equipment,
    flightGear:{active:id,levels:{[id]:2},looks:{[id]:5,[lotusId]:1}}}});
  assert.equal(player.equipment.flightGear.looks,undefined);
  assert.equal(applyArtifact(player,{action:'appearance',id:lotusId,look:1}),null);
  applyArtifact(player,{action:'appearance',id,look:1});
  assert.equal(applyArtifact(player,{action:'upgrade',id},()=>0).level,3);
  const profile=publicProfile(snapshotPlayer(player));
  assert.equal(profile.flightLevel,3);
  assert.equal(flightAppearance(profile,id,3),1);
});
