import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readdir, readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {test} from 'node:test';
import {createAccountApi} from '../scripts/accounts.mjs';
import {openPostgresAccountStore} from '../scripts/pg-account-store.mjs';
import {restorePlayer} from '../src/characters/player-save.js';
import {chapterOneView} from '../src/quests/chapter-one.js';
import {initiationLessons, trainingForgeRecipe} from '../src/quests/initiation-lessons.js';
import {getJourneyState} from '../src/maps/tong-mon/activities.js';
import {spiritStone} from '../src/maps/tong-mon/layout.js';

let PGlite;
try { ({PGlite} = await import('@electric-sql/pglite')); } catch {}

test('Postgres (Supabase) store keeps accounts and progress like SQLite', {skip:!PGlite && 'pglite chưa cài'}, async t => {
  const pg = new PGlite();
  await pg.exec('create role anon; create role authenticated;');
  const migrations = new URL('../supabase/migrations/', import.meta.url);
  const files = (await readdir(migrations)).filter(file => file.endsWith('.sql')).sort();
  const oldSessionToken = 'bc'.repeat(32);
  for (const file of files) {
    if (file.endsWith('_character_appearances.sql')) {
      const {rows:[old]} = await pg.query(`insert into game.accounts (username, salt, password_hash)
        values ('pre_migration', 'fake-salt', 'fake-hash') returning id`);
      const digest = createHash('sha256').update(oldSessionToken).digest('hex');
      await pg.query('insert into game.sessions (account_id, hash, expires) values ($1,$2,$3)',
        [old.id, digest, Date.now() + 60_000]);
    }
    await pg.exec(await readFile(new URL(file, migrations), 'utf8'));
  }
  let chain = Promise.resolve();
  const adapter = {
    query:async (text, params) => (await pg.query(text, params)).rows,
    // PGlite chạy một kết nối: xếp hàng các giao dịch như pool thật.
    transaction:fn => (chain = chain.then(() => pg.transaction(tx => fn(async (text, params) => (await tx.query(text, params)).rows)))),
    close:() => {}
  };
  const store = openPostgresAccountStore(adapter);
  const api = await createAccountApi(null, null, {store});
  const server = createServer((req, res) => api(req, res, req.url));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => { await new Promise(resolve => server.close(resolve)); await pg.close(); });
  const base = 'http://127.0.0.1:' + server.address().port + '/api/';
  const call = (path, {method = 'GET', token, body, headers = {}} = {}) => fetch(base + path, {
    method, headers:{...headers, ...(token && {Cookie:token}), ...(body && {'Content-Type':'application/json'})},
    body:body && JSON.stringify(body)
  });

  // Bản lưu từ trình duyệt bị cắt phần không hợp lệ: muốn có sẵn tài sản thì ghi thẳng vào kho như máy chủ tự tính.
  const seed = (cookie, revision, progress) => store.save(
    createHash('sha256').update(cookie.split('=')[1]).digest('hex'), revision, progress, undefined, {trusted:true});
  const oldToken = 'luyen_kiem_session=' + oldSessionToken;
  const oldAccount = (await (await call('account', {token:oldToken})).json()).account;
  assert.equal(oldAccount.character, null);
  assert.equal(oldAccount.progress, null);
  const oldSetup = {method:'POST', token:oldToken, body:{name:'Minh Hạ', appearance:'male'}};
  const submissions = await Promise.all([call('character', oldSetup), call('character', oldSetup)]);
  assert.deepEqual(submissions.map(response => response.status).sort(), [200, 201]);
  assert.deepEqual((await submissions[0].json()).character, {name:'Minh Hạ', appearance:'male', skin:'default'});
  assert.equal((await call('character', {...oldSetup, body:{name:'Linh Chi', appearance:'female'}})).status, 409);
  assert.equal((await call('character/skin', {method:'PUT', token:oldToken, body:{skin:'truc-anh'}})).status, 400);
  const azure = await call('character/skin', {method:'PUT', token:oldToken, body:{skin:'lam-phong'}});
  assert.equal(azure.status, 200);
  assert.equal((await azure.json()).character.skin, 'lam-phong');
  assert.equal((await (await call('account', {token:oldToken})).json()).account.character.skin, 'lam-phong');

  const tab = 'a'.repeat(36);
  const achievementHeaders = {'X-Game-Tab':tab, 'X-Game-Session':oldAccount.session};
  const achievementCall = (method, body, headers = achievementHeaders) =>
    call('achievements', {method, body, headers, token:oldToken});
  assert.equal((await achievementCall('GET', undefined, {})).status, 401);
  assert.equal((await call('play', {method:'POST', body:{action:'claim'}, headers:achievementHeaders, token:oldToken})).status, 200);
  const catalog = await (await achievementCall('GET')).json();
  assert.equal(catalog.items.length, 7);
  // Danh hiệu phải giành được vẫn hiện, kèm cách mở, nhưng chưa trưng bày được.
  assert.deepEqual(catalog.items.filter(item => item.locked).map(item => item.id), ['truyen-nhan-kiem-vuc']);
  assert.equal((await achievementCall('PUT', {id:'truyen-nhan-kiem-vuc'})).status, 400);
  assert.equal(catalog.equipped, null);
  await adapter.query("update game.achievements set public_equip = false where rarity = 'limited'");
  assert.equal((await achievementCall('PUT', {id:'nguyet-ha-kinh-hong'})).status, 400);
  assert.equal((await achievementCall('PUT', {id:'song-long-chi-ton'}, {...achievementHeaders, 'X-Game-Tab':'b'.repeat(36)})).status, 423);
  const mythic = catalog.items.find(item => item.rarity === 'mythic');
  const equipped = await achievementCall('PUT', {id:mythic.id, name:'Giả', rarity:'common', accountId:123});
  assert.deepEqual(await equipped.json(), {equipped:mythic});
  const achievementAccount = await store.lookup('pre_migration');
  assert.deepEqual(await openPostgresAccountStore(adapter).equippedAchievement(achievementAccount.id), mythic);
  assert.deepEqual(await (await achievementCall('PUT', {id:null})).json(), {equipped:null});
  assert.equal(await store.equippedAchievement(achievementAccount.id), undefined);

  const proofTime=Date.now();
  for (let attempt=0;attempt<2;attempt++) {
    await store.recordCraneLanding(achievementAccount.id,'hac-luong-gio',proofTime);
    await store.rewardHuntDefeat('truc-nha-pha-gio','hunt:pg-crane',[achievementAccount.id],proofTime,
      {accountId:achievementAccount.id,trial:'hac-bao-ve-bai-dap'});
  }
  assert.deepEqual(await openPostgresAccountStore(adapter).readCranePending(achievementAccount.id),{
    craneLandings:['hac-luong-gio'],craneTraining:1,craneElite:false,craneEscort:true
  });
  const loot=await call('loot',{token:oldToken,headers:achievementHeaders});
  assert.deepEqual((await loot.json()).receipts.map(({id})=>id),['hunt:pg-crane']);
  const dungeonId = 'dong-bang-mach';
  const enterDungeon = () => call('dungeons/enter', {
    method:'POST', token:oldToken, headers:achievementHeaders, body:{id:dungeonId}
  });
  assert.equal((await enterDungeon()).status, 409);
  const dungeonCatalog = await call('dungeons', {token:oldToken, headers:achievementHeaders});
  assert.deepEqual((await dungeonCatalog.json()).items, [dungeonId,'van-moc','xich-diem','thien-loi','kiem-trung'].map(id=>({id,used:0,limit:3,active:false,mode:0,cleared:[]})));

  const credentials = {username:'thanh_van', password:'test-password-123'};
  const registered = await call('register', {method:'POST', body:credentials});
  assert.equal(registered.status, 201);
  assert.equal((await call('register', {method:'POST', body:credentials})).status, 409);
  const token = registered.headers.get('set-cookie').split(';')[0];
  const status = async (path, method, body) => (await call(path, {method, token, body})).status;
  assert.equal(await status('character', 'POST', {name:'Linh Vũ', appearance:'female'}), 201);
  assert.equal(await status('character/skin', 'PUT', {skin:'nguyet-hoa'}), 200);
  assert.equal(await status('character/skin', 'PUT', {skin:'truc-anh'}), 200);
  assert.equal(await status('character/skin', 'PUT', {skin:'lam-phong'}), 400);
  const {accountId} = await api.identify({headers:{cookie:token}});
  assert.equal(await api.readHealth(accountId), null);
  const now = Date.now();
  await api.saveHealth(accountId, {hp:0, deadUntil:now + 3000, hurtAt:now, lastCombatAt:now});
  const health = {hp:56.375, deadUntil:0, hurtAt:now, lastCombatAt:now};
  await api.saveHealth(accountId, health);
  const chapter = {flags:['drill', 'bridge', 'camp/tuyet-dinh-trung/2'],
    work:['sword-drill/1', 'snow-tracks/2', 'accepted/gate-errand/2']};
  // Hồ sơ Phàm Nhân được đánh dấu để mở dần tính năng theo chính tuyến.
  const guidedChapter = {...chapter, flags:[...chapter.flags, 'guided-start']};
  const progress = {
    cultivation:{progress:.4, breakthroughPills:2},
    currency:{linhThach:25},
    equipment:{materials:{frost:3}},
    journeys:{'tong-mon':{elder:true, herbs:['thanh-diep'], trainingHits:[0]},
      'chuong-1':{...chapter, flags:[...chapter.flags, 'unknown-flag'], work:[...chapter.work, 'gate-errand/1/2']}},
    location:{map:'tong-mon', x:1700, y:2001}
  };
  assert.equal((await seed(token, 0, progress)).status, 200);
  assert.equal((await call('progress', {method:'PUT', token, body:{revision:0, progress}})).status, 409);

  const login = await call('login', {method:'POST', body:credentials});
  assert.equal(login.status, 200);
  const {account} = await login.json();
  assert.equal(account.revision, 1);
  assert.deepEqual(account.character, {name:'Linh Vũ', appearance:'female', skin:'truc-anh'});
  assert.equal(account.progress.hp, undefined);
  assert.deepEqual(await openPostgresAccountStore(adapter).readHealth(accountId), health);
  const [privileges] = await adapter.query(`select
    has_table_privilege('anon','game.character_health','select') as anon_reads,
    has_table_privilege('authenticated','game.character_health','update') as client_updates,
    has_table_privilege('authenticated','game.character_appearances','update') as client_changes_appearance`);
  assert.deepEqual(privileges, {anon_reads:false, client_updates:false, client_changes_appearance:false});
  const {player, location} = restorePlayer(account.progress);
  assert.equal(player.currency.linhThach, 25);
  assert.equal(player.equipment.materials.frost, 3);
  assert.deepEqual(location, progress.location);
  assert.deepEqual([...getJourneyState(player).herbs], ['thanh-diep']);
  assert.deepEqual(account.progress.journeys['chuong-1'], guidedChapter);
  assert.deepEqual(player.journeys['chuong-1'], guidedChapter);
  assert.deepEqual(account.progress.spiritRoots, {awakened:false, rootIds:[]});

  const loginToken = login.headers.get('set-cookie').split(';')[0];
  const roots = {awakened:true, rootIds:['hoa', 'kim'], primaryId:'hoa'};
  const storeRoots = async (revision, update) => (await call('progress', {
    method:'PUT', token:loginToken, body:{revision, progress:{...progress, ...update}}
  })).status;
  // Nạp hồ sơ cũ vào kho với quyền máy chủ, rồi kiểm tra việc lưu từ trình duyệt.
  const skills = {learned:['ngu-kiem-phi-hong','liet-hoa-chuong'],
    slots:[null, 'liet-hoa-chuong', 'han-thuy-an', 'ngu-kiem-phi-hong']};
  assert.equal((await seed(loginToken, 1, {...progress,
    spiritRoots:{awakened:true, rootIds:['hoa', 'kim', 'hoa', 'unknown']}, skills})).status, 200);
  assert.equal(await storeRoots(2, {skills, spiritRoots:{awakened:true, rootIds:['thuy'], primaryId:'thuy'}}), 200);
  const afterMismatch = await (await call('account', {token:loginToken})).json();
  assert.equal(afterMismatch.account.progress.skills.slots[1], null);
  assert.equal(afterMismatch.account.progress.skills.slots[2], null);
  assert.equal(afterMismatch.account.progress.skills.slots[3], 'ngu-kiem-phi-hong');
  assert.equal(await storeRoots(3, {skills}), 200);
  const resumed = await call('account', {token:loginToken});
  assert.equal(resumed.status, 200);
  const {account:resumedAccount} = await resumed.json();
  assert.equal(resumedAccount.revision, 4);
  assert.deepEqual(resumedAccount.progress.spiritRoots, roots);
  assert.deepEqual(resumedAccount.progress.journeys['chuong-1'], guidedChapter);
  assert.equal(resumedAccount.progress.skills.slots[1], null);
  assert.equal(resumedAccount.progress.skills.slots[2], null);
  const restored = restorePlayer(resumedAccount.progress).player;
  assert.deepEqual(restored.spiritRoots, roots);
  assert.equal(restored.skillBook.skillAt(2), null);
  assert.equal(restored.skillBook.skillAt(4).id, 'ngu-kiem-phi-hong');

  const importedProfile = {...progress, spiritRoots:roots, skills};
  const imported = {username:'imported', salt:'fake-salt', passwordHash:'fake-hash', revision:1, progress:importedProfile,
    character:{name:'Lý Thanh', appearance:'male', skin:'default'}};
  assert.deepEqual(await Promise.all([store.importAccount(imported), store.importAccount(imported)]), [true, false]);
  const importedAccount = await store.publicAccount(await store.lookup(imported.username));
  assert.deepEqual(importedAccount.character, imported.character);
  assert.deepEqual(importedAccount.progress.spiritRoots, roots);
  assert.deepEqual(importedAccount.progress.journeys['chuong-1'], guidedChapter);
  assert.equal(importedAccount.progress.skills.slots[1], null);
  assert.equal(importedAccount.progress.skills.slots[2], null);
  assert.equal(importedAccount.progress.skills.slots[3], 'ngu-kiem-phi-hong');
  const artifacts = {levels:{'thanh-lien':3,'huyen-chung':1}, active:'thanh-lien'};
  const collector = {...imported, username:'collector', character:null, progress:{...progress,
    tier:'luyen-khi-3', equipment:{...progress.equipment, artifacts}}};
  assert.equal(await store.importAccount(collector), true);
  const {progress:loaded} = await store.publicAccount(await store.lookup(collector.username));
  assert.deepEqual(loaded.equipment.artifacts, artifacts);
  assert.equal(loaded.equipment.materials.frost, 3);
  assert.equal(loaded.equipment.materials['bao-thanh-lien'], undefined);
  const namedWithoutProgress = {...imported, username:'imported_new', revision:0, progress:null,
    character:{name:'Tuyết Linh', appearance:'female', skin:'nguyet-hoa'}};
  assert.equal(await store.importAccount(namedWithoutProgress), true);
  const importedNew = await store.publicAccount(await store.lookup(namedWithoutProgress.username));
  assert.equal(importedNew.progress, null);
  assert.deepEqual(importedNew.character, namedWithoutProgress.character);
  assert.equal((await call('login', {method:'POST', body:{...credentials, password:'wrong-password'}})).status, 401);

  const forgeInputs = {...resumedAccount.progress, equipment:{materials:{fang:2}}};
  assert.equal((await seed(loginToken, 4, forgeInputs)).status, 200);
  const rolls = [0, .99];
  t.mock.method(Math, 'random', () => rolls.shift() ?? 0);
  const forged = await call('forge', {method:'POST', token:loginToken,
    body:{revision:5, recipeId:'hoang-tung-moc-weapon', mode:'forge'}});
  assert.equal(forged.status, 200);
  const {result, revision} = await forged.json();
  assert.equal(result.item.gradeId, 'thuong');
  const sale = await call('forge/sell', {method:'POST', token:loginToken, body:{revision, itemId:result.item.id}});
  assert.equal(sale.status, 200);
  assert.equal((await sale.json()).currency.linhThach, 45);
  const {account:afterSale} = await (await call('account', {token:loginToken})).json();
  assert.deepEqual(afterSale.progress.journeys['chuong-1'], guidedChapter);
  const forgedProgress = {
    ...afterSale.progress,
    tier:'pham-nhan',
    equipment:{materials:{hide:8,'tung-moc-chi-tuy':2}},
    cultivation:{progress:.1, initiation:{learned:true, practiced:true, element:'hoa'}},
    journeys:{
      'tong-mon':{guided:true, sealed:true},
      'chuong-1':{flags:[...initiationLessons.map(({event})=>event), 'lesson-smith-supplies']}
    }
  };
  assert.equal((await seed(loginToken, afterSale.revision, forgedProgress)).status, 200);
  const order = {recipeId:trainingForgeRecipe, mode:'forge', useBooster:true, count:2};
  const trainForge = async revision => {
    const response = await call('forge', {method:'POST', token:loginToken, body:{...order, revision}});
    assert.equal(response.status, 200);
    return response.json();
  };
  const trained = await trainForge(afterSale.revision + 1);
  assert.equal(trained.result.status, 'success');
  assert.equal(trained.chapter.forgeItem, trained.result.item.id);
  assert.deepEqual(trained.equipment.inventory, [trained.result.item.id]);
  assert.equal(trained.equipment.materials['tung-moc-chi-tuy'], 1);
  // Read the committed data before any /api/progress request from the browser.
  const {account:afterForge} = await (await call('account', {token:loginToken})).json();
  assert.equal(afterForge.progress.journeys['chuong-1'].forgeItem, trained.result.item.id);
  assert.equal(chapterOneView(restorePlayer(afterForge.progress).player).step, 'lesson-wear-forged');
  const retried = await trainForge(trained.revision);
  assert.equal(retried.revision, trained.revision);
  assert.equal(retried.result.item.id, trained.result.item.id);
  assert.deepEqual(retried.result.consumed, {});
  assert.deepEqual(retried.equipment.inventory, trained.equipment.inventory);
  assert.equal(retried.equipment.materials.hide, trained.equipment.materials.hide);

  // Reproduce the old save format with a committed item and no quest marker yet.
  const oldProgress = structuredClone(afterForge.progress);
  delete oldProgress.journeys['chuong-1'].forgeItem;
  oldProgress.journeys['chuong-1'].flags = oldProgress.journeys['chuong-1'].flags.filter(flag => flag !== 'lesson-craft');
  const recovered = restorePlayer(oldProgress).player;
  assert.equal(chapterOneView(recovered).step, 'lesson-wear-forged');
  assert.equal(chapterOneView(recovered).forgeItem, trained.result.item.id);
  assert.deepEqual(recovered.equipment.inventory, trained.equipment.inventory);
  assert.equal(recovered.equipment.materials.hide, trained.equipment.materials.hide);

  // Người chơi mới đủ tầng vào tổ đội mà không cần đi chính tuyến.
  const positioned={...afterForge.progress,tier:'luyen-khi-5',location:{map:'tong-mon',x:1760,y:1039},
    cultivation:{...afterForge.progress.cultivation,
      initiation:{...afterForge.progress.journeys['tu-luyen'],rootTiers:{hoa:5,kim:5},rootFragments:3}}};
  await api.saveHealth(accountId,{...health,lastCombatAt:0});
  const positionedRevision=afterForge.revision+1;
  assert.equal((await seed(loginToken,afterForge.revision,positioned)).status,200);
  const firstWolfReward = await api.awardWolf(accountId, 'postgres-wolf-test');
  assert.equal(firstWolfReward.count,1);
  const bound = tab => ({'X-Game-Session':afterForge.session,'X-Game-Tab':tab.repeat(36)});
  const play=(action,tab)=>call('play',{method:'POST',token:loginToken,body:{action},headers:bound(tab)});
  const claims=(await Promise.all([play('claim','a'),play('claim','b')])).map(response=>response.status);
  assert.deepEqual([...claims].sort(),[200,423]);
  const [owner, standby]=claims[0]===200?['a','b']:['b','a'];
  assert.equal((await (await play('start',owner)).json()).view.active,true);
  assert.equal((await (await play('takeover',standby)).json()).view.active,true);
  assert.equal((await play('release',owner)).status,423);
  assert.equal((await call('progress',{method:'PUT',token:loginToken,headers:bound(owner),
    body:{revision:positionedRevision,progress:positioned}})).status,423);
  const stop=await (await play('stop',standby)).json();
  assert.ok(stop.view.progress>.1);
  assert.equal((await call('progress',{method:'PUT',token:loginToken,headers:bound(standby),
    body:{revision:positionedRevision,progress:{...positioned,cultivation:{...positioned.cultivation,progress:1}}}})).status,200);
  const {account:afterPractice}=await (await call('account',{token:loginToken})).json();
  assert.equal(afterPractice.progress.cultivation.progress,stop.view.progress);
  const {x,y}=spiritStone;
  const byStone={...afterPractice.progress,location:{map:'tong-mon',x,y}};
  api.livePosition = () => byStone.location;
  assert.equal((await call('progress',{method:'PUT',token:loginToken,headers:bound(standby),
    body:{revision:afterPractice.revision,progress:byStone}})).status,200);
  const choosePrimary=element=>call('play',{method:'POST',token:loginToken,headers:bound(standby),
    body:{action:'select-primary-root',element}});
  assert.equal((await (await choosePrimary('thuy')).json()).view.changed,false);
  const primarySwitch=await (await choosePrimary('kim')).json();
  assert.equal(primarySwitch.view.changed,true);
  assert.equal(primarySwitch.view.primaryId,'kim');
  assert.equal((await call('progress',{method:'PUT',token:loginToken,headers:bound(standby),
    body:{revision:primarySwitch.revision,progress:{...byStone,spiritRoots:roots}}})).status,200);
  const {account:withPrimary}=await (await call('account',{token:loginToken})).json();
  assert.deepEqual(withPrimary.progress.spiritRoots, {...roots,primaryId:'kim'});
  const {player:afterSwitch}=restorePlayer(withPrimary.progress);
  assert.equal(afterSwitch.cultivation.initiation.element,'hoa');
  assert.equal(afterSwitch.cultivation.progress,stop.view.progress);
  const unlock = () => call('play',{method:'POST',token:loginToken,headers:bound(standby),body:{action:'unlock-root',element:'moc'}});
  assert.equal(afterSwitch.cultivation.initiation.rootFragments,3);
  const opened = await (await unlock()).json();
  assert.equal(opened.view.changed,true,opened.view.reason);
  assert.equal(opened.view.rootTiers.moc,1);
  assert.equal(opened.view.rootFragments,0);
  assert.equal((await (await unlock()).json()).view.changed,false);
  const {account:afterUnlock}=await (await call('account',{token:loginToken})).json();
  assert.deepEqual(afterUnlock.progress.spiritRoots,{awakened:true,rootIds:['hoa','kim','moc'],primaryId:'kim'});
  assert.equal(afterUnlock.progress.journeys['tu-luyen'].rootTiers.moc,1);
  // Trận thứ hai phải được ghi vào Postgres và chỉ trao thưởng một lần.
  const receipt = await store.awardWolf(accountId, 'tran-pg-1');
  assert.equal(receipt.count, 2);
  assert.deepEqual(await store.awardWolf(accountId, 'tran-pg-1'), receipt);
  const {account:afterWolf}=await (await call('account',{token:loginToken})).json();
  assert.equal(afterWolf.progress.journeys['tuyet-lang-reward'].count, 2);
  assert.equal(afterWolf.progress.currency.linhThach,
    afterUnlock.progress.currency.linhThach + (receipt.stones - firstWolfReward.stones));

  const cavePosition={map:'dong-bang-mach',x:2736,y:1578};
  await adapter.query('update game.characters set map = $2, x = 1368, y = 789 where account_id = $1',
    [accountId,cavePosition.map]);
  const {account:oldCaveAccount}=await (await call('account',{token:loginToken})).json();
  assert.deepEqual(oldCaveAccount.progress.location,cavePosition);
  await store.saveLocation(accountId,{...cavePosition,x:2737.5});
  const [row]=await adapter.query('select x from game.characters where account_id = $1',[accountId]);
  assert.equal(Number(row.x),1368.75);
  const leaderParty = (action,deadline) => call('party',{token:oldToken,headers:achievementHeaders,method:'POST',body:{action,id:dungeonId,deadline}});
  assert.equal((await leaderParty('create')).status,200);
  const [partyRow]=await adapter.query('select party_id from game.party_members where account_id=$1',[achievementAccount.id]);
  await adapter.query('insert into game.party_members (account_id,party_id) values ($1,$2)',[accountId,partyRow.party_id]);
  const {deadline}=await (await leaderParty('open')).json();
  assert.equal((await leaderParty('ready',deadline)).status,200);
  assert.equal((await call('party',{token:loginToken,headers:bound(standby),method:'POST',body:{action:'ready',id:dungeonId,deadline}})).status,200);
  assert.equal((await enterDungeon()).status,200);
  const run=await store.dungeonRun(accountId,dungeonId);
  assert.ok(run?.id);
  assert.equal((await store.dungeonRun(achievementAccount.id,dungeonId)).id,run.id);
  await store.saveDungeonPosition(run.id,accountId,{x:1900,y:950});
  assert.deepEqual((await store.dungeonRun(accountId,dungeonId)).position,{x:1900,y:950});
  assert.deepEqual((await (await enterDungeon()).json()).items.filter(d=>d.id==='dong-bang-mach'),[{id:dungeonId,used:0,limit:3,active:true,mode:0,cleared:[],revives:5}]);
  assert.equal(await store.enterDungeonRun(run.id,achievementAccount.id,Date.now()),true);
  assert.equal(await store.enterDungeonRun(run.id,achievementAccount.id,Date.now()),true);
  assert.equal((await store.dungeonRun(accountId,dungeonId)).enteredAt,undefined);
  assert.deepEqual((await (await enterDungeon()).json()).items.filter(d=>d.id==='dong-bang-mach'),[{id:dungeonId,used:0,limit:3,active:true,mode:0,cleared:[],revives:5}]);
  assert.equal((await store.dungeonRun(achievementAccount.id,dungeonId)).enteredAt>0,true);
  assert.equal(await store.loadWorldBoss('kun-boss'),undefined);
  await store.saveWorldBoss('kun-boss',{lifeId:'life-1',hp:12000,respawnAt:0},1000);
  await store.saveWorldBoss('kun-boss',{lifeId:'life-1',hp:0,respawnAt:181000},2000);
  assert.deepEqual(await store.loadWorldBoss('kun-boss'),{lifeId:'life-1',hp:0,respawnAt:181000,updatedAt:2000});
  await store.addWorldBossDamage('kun-boss','life-1',[{accountId,damage:1500.5},{accountId:achievementAccount.id,damage:700}]);
  await store.addWorldBossDamage('kun-boss','life-1',[{accountId,damage:500}]);
  assert.deepEqual(await store.worldBossContributions('kun-boss','life-1'),
    [{accountId,damage:2000.5},{accountId:achievementAccount.id,damage:700}]);
  const completion=await store.persistBossLoot('kun-boss',{lifeId:'life-1',hp:0,respawnAt:181000},
    [],[{lifeId:'life-1',at:2000}],2000);
  assert.equal(completion.result.lifeId,'life-1');
  assert.deepEqual(completion.result.entries.map(({accountId,damage})=>({accountId,damage})),
    [{accountId,damage:2000.5},{accountId:achievementAccount.id,damage:700}]);
  assert.ok(completion.result.entries.every(({name})=>typeof name==='string' && name.length>0));
  await store.saveWorldBoss('kun-boss',{lifeId:'life-2',hp:32000},181000);
  assert.deepEqual(await store.loadWorldBossResult('kun-boss'),completion.result);
  await store.enterDungeonRun(run.id,accountId,Date.now());
  for(let i=0;i<6;i++) await store.eliminateDungeonRun(run.id,achievementAccount.id,Date.now());
  assert.equal(await store.dungeonRun(achievementAccount.id,dungeonId),undefined);
  assert.equal((await store.dungeonRun(accountId,dungeonId)).id,run.id);
  const chest=await store.settleIceDungeon(run.id,[accountId,achievementAccount.id],Date.now());
  assert.equal(chest.length,1);
  assert.equal(chest[0].accountId,accountId);
  assert.deepEqual(await store.settleIceDungeon(run.id,[accountId],Date.now()),[]);
  assert.equal(await store.dungeonRun(accountId,dungeonId),undefined);

  // Nhận nhiều gói rơi đồ trong một yêu cầu: chỉ nhận đúng các gói được gửi, gói khác vẫn chờ.
  const batchEvents=[];
  for (let i=0;batchEvents.length<2 && i<10;i++) {
    const [reward]=await store.rewardHuntDefeat('truc-nha-pha-gio','hunt:pg-lo-'+i,[achievementAccount.id],proofTime+1+i);
    if (reward?.gifts?.length) batchEvents.push(reward.event);
  }
  assert.equal(batchEvents.length,2);
  const lootCall=body=>call('loot',{method:'POST',token:oldToken,headers:achievementHeaders,body});
  assert.equal((await call('play',{method:'POST',body:{action:'claim'},headers:achievementHeaders,token:oldToken})).status,200);
  assert.equal((await store.save(createHash('sha256').update(oldToken.split('=')[1]).digest('hex'),0,progress,tab,{trusted:true})).status,200);
  const lootRevision=(await (await call('account',{token:oldToken})).json()).account.revision;
  assert.equal((await lootCall({action:'claim',id:batchEvents[0],ids:['group:ice-bat'],revision:lootRevision})).status,400);
  const batchClaim=await lootCall({action:'claim',id:batchEvents[0],ids:[...batchEvents,'hunt:khong-co'],revision:lootRevision});
  assert.equal(batchClaim.status,200);
  assert.deepEqual((await batchClaim.json()).result.claimed,batchEvents);
  const stillWaiting=(await (await call('loot',{token:oldToken,headers:achievementHeaders})).json()).receipts.map(({id})=>id);
  assert.ok(stillWaiting.includes('hunt:pg-crane'));
  assert.ok(batchEvents.every(event=>!stillWaiting.includes(event)));



  // Tuyệt học: tàn quyển rơi, và danh hiệu chỉ mở ở bậc Thượng.
  const [tide] = await store.rewardTideScrolls('tide:pg', [Number(accountId)], Date.now(), () => 0);
  assert.equal(tide.gifts[0].id, 'tan-quyen-kiem-vuc');
  assert.equal((await store.rewardTideScrolls('tide:pg', [Number(accountId)], Date.now(), () => 0))[0].gifts, null);
  const title = 'truyen-nhan-kiem-vuc', reach = rank => adapter.query(
    "insert into game.quest_progress (account_id, map, objective) values ($1, 'tuyet-hoc', $2)", [accountId, JSON.stringify({'kiem-vuc':rank, mo:rank})]);
  await adapter.query('insert into game.character_achievements values ($1, $2) on conflict (account_id) do update set achievement_id = excluded.achievement_id', [accountId, title]);
  await reach(2);
  assert.equal(await store.equippedAchievement(accountId), undefined);
  await reach(3);
  assert.equal((await store.equippedAchievement(accountId)).id, title);
});
