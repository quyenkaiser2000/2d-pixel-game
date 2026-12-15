import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {createServer} from 'node:http';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {createAccountApi,publicProfile} from '../scripts/accounts.mjs';
import {inventoryRows,readInventory} from '../scripts/account-store.mjs';
import {guardProgress} from '../scripts/progress-guard.mjs';
import {restorePlayer,snapshotPlayer} from '../src/characters/player-save.js';
import {artifacts,createArtifacts,maxArtifactLevel} from '../src/characters/artifact-catalog.js';
import {seedLegacyAccounts} from './helpers/seed.js';

const id = 'thanh-lien';
const starter = {tier:'luyen-khi-1', currency:{linhThach:80}, equipment:{materials:{fang:2,hide:1,'linh-thiet':2}}};

test('Pháp bảo round-trip through inventory rows separately from materials and equipment slots', () => {
  const {player} = restorePlayer(starter);
  assert.deepEqual(player.equipment.artifacts,createArtifacts());
  const levels = Object.fromEntries(artifacts.map(item=>[item.id,maxArtifactLevel]));
  player.equipment.artifacts = {levels,active:id};
  const saved = snapshotPlayer(player);
  player.equipment.artifacts.active = null;
  const rows = Array.from(inventoryRows(saved.equipment), ([material,quantity])=>({material,quantity}));
  const restored = readInventory(rows);
  assert.deepEqual(restored.artifacts,{levels,active:id});
  assert.deepEqual(restored.materials,saved.equipment.materials);
  assert.deepEqual(saved.equipment.equipped,{});
  assert.deepEqual(saved.equipment.inventory,[]);
  assert.deepEqual(readInventory([
    {material:'bao-'+id, quantity:maxArtifactLevel+1},
    {material:'mac-bao-'+id, quantity:1}
  ]).artifacts,createArtifacts());
});

test('Autosave cannot fabricate, switch or erase Pháp Bảo, including via reserved material rows', () => {
  const fake = structuredClone(starter);
  fake.equipment.artifacts = {levels:{[id]:5},active:id};
  fake.equipment.materials['bao-'+id] = 5;
  fake.equipment.materials['mac-bao-'+id] = 1;
  const saved = guardProgress(starter,fake,1).progress;
  assert.deepEqual(saved.equipment.artifacts,createArtifacts());
  assert.equal(saved.equipment.materials['bao-'+id],undefined);
  const owned = {levels:{[id]:1,'huyen-chung':2},active:id};
  saved.equipment.artifacts = owned;
  fake.equipment.artifacts.active = 'huyen-chung';
  assert.deepEqual(guardProgress(saved,fake,1).progress.equipment.artifacts,owned);
  assert.deepEqual(guardProgress(saved,starter,1).progress.equipment.artifacts,owned);
});

test('Artifact API checks revision, spends server costs once and restores the active treasure after restart', async t => {
  const folder = await mkdtemp(join(tmpdir(),'artifact-store-'));
  const file = join(folder,'game.sqlite');
  const seeded = await seedLegacyAccounts(folder,[{username:'lien_dai',progress:starter}]);
  let api = await createAccountApi(file,seeded.file,{databaseUrl:null});
  const server = createServer((req,res)=>api(req,res,req.url));
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(async()=>{
    await new Promise(resolve=>server.close(resolve));
    api.close();
    await rm(folder,{recursive:true,force:true});
  });
  const base = 'http://127.0.0.1:'+server.address().port+'/api/';
  const headers = {'Content-Type':'application/json',Cookie:seeded.cookies.lien_dai};
  const call = (action,revision,extra={})=>fetch(base+'artifact',{
    method:'POST',headers,body:JSON.stringify({action,id,revision,...extra})
  });
  const profiles = [];
  api.onProgressSaved = (_,profile)=>profiles.push(profile);
  assert.equal((await fetch(base+'artifact',{method:'POST'})).status,401);
  const {account:initial} = await (await fetch(base+'account',{headers})).json();
  headers['X-Game-Session'] = initial.session;
  headers['X-Game-Tab'] = 'a'.repeat(36);
  assert.equal((await call('craft',1)).status,423);
  const claim = await fetch(base+'play',{method:'POST',headers,body:JSON.stringify({action:'claim'})});
  assert.equal(claim.status,200);
  assert.equal((await (await call('equip',1)).json()).result,null);
  const crafted = await (await call('craft',1,{stones:0,level:5,recipe:{}})).json();
  assert.equal(crafted.result.level,1);
  assert.equal(crafted.currency.linhThach,72);
  assert.equal(crafted.equipment.materials.fang,0);
  assert.equal(crafted.equipment.materials.hide,0);
  assert.equal(crafted.equipment.artifacts.active,null);
  assert.equal((await call('equip',1)).status,409);
  const equipped = await (await call('equip',crafted.revision)).json();
  assert.equal(equipped.equipment.artifacts.active,id);
  assert.deepEqual(profiles.at(-1).artifact,[id,1]);
  assert.equal(profiles.at(-1).preserveCurrentHp,true);
  assert.ok(profiles.at(-1).stats.maxHp > publicProfile(starter).stats.maxHp);
  const upgraded = await (await call('upgrade',equipped.revision)).json();
  assert.equal(upgraded.result.level,2);
  assert.equal(upgraded.equipment.materials['linh-thiet'],1);
  assert.deepEqual(profiles.at(-1).artifact,[id,2]);
  const daily = await fetch(base+'daily',{method:'POST',headers,
    body:JSON.stringify({action:'checkin',revision:upgraded.revision})});
  assert.equal(daily.status,200);
  assert.deepEqual((await daily.json()).equipment.artifacts,upgraded.equipment.artifacts);
  api.close();
  api = await createAccountApi(file,undefined,{databaseUrl:null});
  const {account} = await (await fetch(base+'account',{headers})).json();
  assert.deepEqual(account.progress.equipment.artifacts,{levels:{[id]:2},active:id});
  assert.equal(account.progress.equipment.materials['bao-'+id],undefined);
  assert.deepEqual(publicProfile(account.progress).stats,profiles.at(-1).stats);
  const unequipped = await (await call('unequip',account.revision)).json();
  assert.deepEqual(unequipped.equipment.artifacts,{levels:{[id]:2},active:null});
  assert.equal((await (await call('upgrade',unequipped.revision)).json()).result,null);
});
