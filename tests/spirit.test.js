import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {restorePlayer,snapshotPlayer} from '../src/characters/player-save.js';
import {craneFeather,craneXpThresholds} from '../src/characters/crane.js';
import {linkedPair,available} from '../src/characters/resonance.js';
import {trainSpirit} from '../scripts/spirit-training.mjs';
import {publicProfile} from '../scripts/accounts.mjs';
import {createMountCombat} from '../src/characters/mount-combat.js';

function fixture(){
  const a={id:randomUUID(),tier:5,trait:1,xp:craneXpThresholds.at(-1),skills:['thanh-phong'],support:'thanh-phong'};
  const b={...a,id:randomUUID(),deployed:true};
  return {journeys:{hac:{slots:[a,b],activeId:a.id,selected:'hac'}}};
}
test('Cộng hưởng khi tải bản lưu cũ, đồng bộ lực chiến và không cộng hai lần',()=>{
  const save=fixture();
  const profile=publicProfile(save);
  assert.ok(profile.power>publicProfile({}).power);
  const {player}=restorePlayer(save);
  assert.deepEqual(player.stats,profile.stats);
  const [a,b]=linkedPair(player);
  assert.equal(b.id,save.journeys.hac.slots[1].id);
  assert.equal(available(a),147);
  trainSpirit(player,b,'crane',null,'link');
  assert.deepEqual(linkedPair(player),[b,undefined]);
  assert.equal(linkedPair(restorePlayer(snapshotPlayer(player)).player)[0].id,b.id);
});
test('Bồi dưỡng kiểm tra nguyên liệu, giữ tư chất khóa và lưu nhánh',()=>{
  const {player}=restorePlayer(fixture());
  const [a]=linkedPair(player);
  const run=id=>trainSpirit(player,a,'crane',null,id,()=>99);
  assert.ok(run('grade').error);
  assert.equal(a.spirit,undefined);
  player.equipment.materials[craneFeather]=30;
  for (const id of ['grade','lock1','roll','path2','point0','gift2','heart','trial','rank']) assert.ok(run(id).message,id);
  assert.equal(player.equipment.materials[craneFeather],11);
  assert.deepEqual(a.spirit.aptitude,[35,99,99,99,99]);
  assert.equal(available(a),146);
  assert.deepEqual(linkedPair(restorePlayer(snapshotPlayer(player)).player)[0].spirit,a.spirit);
});
test('Tinh thông giảm hồi chiêu thật của Hổ',()=>{
  const tiger={id:'rider',tier:4,skills:['loi-anh'],skill:'loi-anh',attributes:{spirit:0,stamina:0},gearOn:[],spirit:{rank:9}};
  const actor={accountId:1,state:{mt:'bach-ho'},health:{},tiger};
  const battle=createMountCombat();
  battle.cast(actor,100);
  assert.equal(battle.snapshot(actor,100).tigerSupport.duration,19000*.91);
});
test('Ghép mảnh và đột phá không trừ nguyên liệu hai lần',()=>{
  const {player}=restorePlayer(fixture());
  const [a]=linkedPair(player);
  const stock=player.equipment.materials;
  const run=id=>trainSpirit(player,a,'crane',null,id);
  stock[craneFeather]=16;
  for(let i=0;i<8;i++) assert.ok(run('craft8').message);
  assert.ok(run('craft9').message);
  assert.ok(run('craft9').error);
  a.spirit={trial:3,heart:600};
  assert.ok(run('trial').message);
  assert.equal(stock['linh-thu-9'],0);
  assert.equal(stock[craneFeather],0);
});
test('Liên chiêu chỉ kích hoạt một lần trong một lượt hỗ trợ',async()=>{
  const {kunHit}=await import('../src/characters/mount-combat.js');
  const actor={stats:{maxHp:100},health:{hp:20},mountEffects:{ride:{kind:'deer',path:2,started:0,until:5000}}};
  for(const time of [10,10,11,310]) kunHit(actor,4,time);
  assert.equal(actor.health.hp,20);
  for(const time of [610,910,1210,1510]) kunHit(actor,4,time);
  assert.equal(actor.health.hp,24);
});
test('Lệnh online kiểm tra phiên bản và thú đang chọn trước khi lưu',async()=>{
  const {applyLoot}=await import('../scripts/loot-store.mjs');
  const progress={...fixture(),tier:'truc-co-1',equipment:{materials:{[craneFeather]:5}}};
  const command={action:'crane',birdId:progress.journeys.hac.activeId,id:'spirit-grade',revision:3};
  const run=options=>applyLoot(1,{progress,revision:3},{...command,...options},100).next().value;
  assert.notEqual(run({birdId:'invalid'}).status,200);
  assert.notEqual(run({revision:2}).status,200);
  const saved=run({});
  assert.equal(saved.status,200,saved.message);
  assert.equal(saved.progress.journeys.hac.slots[0].spirit.grade,1);
  assert.equal(saved.progress.equipment.materials[craneFeather],0);
});
