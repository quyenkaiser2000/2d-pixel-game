import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openAccountStore} from '../scripts/account-store.mjs';
import {restorePlayer} from '../src/characters/player-save.js';
import {equipmentItems} from '../src/characters/equipment.js';
import {groundBranches} from '../src/characters/mount-stable.js';

test('Admin local chỉ sửa bản sao và từ chối phiên ngoài quyền',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'game-trial-'));
  const file=join(dir,'sandbox.sqlite');
  const source=await openAccountStore(file);
  let trial;
  t.after(async()=>{trial?.close(); source.close(); await rm(dir,{recursive:true,force:true});});
  const hash='1'.repeat(64),tab='b'.repeat(36);
  const account=source.openSession('testuser',{salt:'test',passwordHash:'test'},hash,Date.now()+60000);
  source.createCharacter(hash,{name:'Test',appearance:'male'});
  source.save(hash,0,{tier:'luyen-khi-1',currency:{linhThach:12}},undefined,{trusted:true});
  const original=source.publicAccount(account);
  assert.equal(source.administer,undefined);
  trial=await openAccountStore(file,null,'Test');
  const act=(action,extra={})=>trial.administer(hash,tab,{revision:trial.publicAccount(account).revision,action,...extra});
  assert.equal(act('all').status,403);
  const claim=async()=>assert.equal((await trial.play(hash,tab,'claim')).status,200);
  await claim();
  assert.equal(act('stones',{amount:-1}).status,400);
  const dungeon=action=>trial.partyDungeons(hash,tab,{action,id:'dong-bang-mach',mode:0,solo:action==='enter'});
  for(let i=0;i<5;i++){
    dungeon('create');
    const view=dungeon('enter');
    assert.equal(view.status,200,view.message);
    assert.ok(view.items.every(item=>item.unlimited && item.used===0));
    const run=trial.dungeonRun(account.id,'dong-bang-mach'),now=Date.now();
    assert.ok(trial.enterDungeonRun(run.id,account.id,now));
    assert.equal(trial.eliminateDungeonRun(run.id,account.id,now),run.revives);
    if(i>0){
      const [reward]=trial.settleIceDungeon(run.id,[account.id],now);
      assert.ok(reward.gifts.length);
      assert.deepEqual(trial.settleIceDungeon(run.id,[account.id],now),[]);
    }
    trial.leaveDungeonRun(run.id,account.id,now);
  }
  assert.ok(dungeon().items.every(item=>item.used===0));
  assert.equal(act('all',{revision:0}).status,409);
  const result=act('all');
  assert.equal(result.status,200);
  const {player}=restorePlayer(result.progress);
  assert.equal(player.tier.id,'truc-co-1');
  assert.equal(player.equipment.inventory.length,equipmentItems.length);
  assert.equal(player.equipment.artifacts.levels['nhat-nguyet'],5);
  assert.equal(player.spiritRoots.rootIds.length,5);
  assert.ok(player.cultivation.initiation.alchemy.materials.herb>=100);
  assert.ok(player.skillProgress.learned.length>=10);
  assert.equal(player.tower.highest,10);
  for(const branch of groundBranches) assert.equal(branch.activeRecord(player)?.tier,5);
  await claim();
  assert.equal(act('tier',{tier:'luyen-khi-5'}).progress.tier,'luyen-khi-5');
  await claim();
  const reset=act('reset');
  assert.equal(reset.progress.tier,original.progress.tier);
  assert.equal(reset.progress.currency.linhThach,12);
  assert.deepEqual(source.publicAccount(account),original);
});
