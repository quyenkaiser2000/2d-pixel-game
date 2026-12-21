import assert from 'node:assert/strict';
import {createHash, scryptSync} from 'node:crypto';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {test} from 'node:test';
import {openAccountStore} from '../scripts/account-store.mjs';
import {createAccountApi} from '../scripts/accounts.mjs';
import {getJourneyState} from '../src/maps/tong-mon/activities.js';
import {restorePlayer} from '../src/characters/player-save.js';
import {hashPassword, seedLegacyAccounts} from './helpers/seed.js';

test('Progress survives restarting the account service and belongs to the logged-in account', async t => {
  const folder = await mkdtemp(join(tmpdir(), 'luyen-kiem-'));
  const file = join(folder, 'game.sqlite');
  const credentials = {username:'thanh_van', password:'test-password-123'};
  const spiritRoots = {awakened:true, rootIds:['kim']};
  const chapter = {flags:['drill'], work:['gate-errand/1', 'accepted/sword-drill/1']};
  // Hồ sơ Phàm Nhân được đánh dấu để mở dần tính năng theo chính tuyến.
  const guidedChapter = {...chapter, flags:[...chapter.flags, 'guided-start']};
  const progress = {
    cultivation:{progress:.4, breakthroughPills:2, initiation:{learned:true, practiced:true, element:'kim', stoneTime:6}},
    currency:{linhThach:25},
    equipment:{materials:{frost:3}},
    spiritRoots,
    skills:{learned:['ngu-kiem-phi-hong', 'kim-phong-tram'], slots:[null, 'kim-phong-tram', null, 'ngu-kiem-phi-hong']},
    journeys:{'tong-mon':{elder:true, herbs:['thanh-diep'], trainingHits:[0, 0, 9]},
      'chuong-1':{...chapter, flags:[...chapter.flags, 'drill', 'unknown-flag'], work:[...chapter.work, 'unknown-work', 'gate-errand/1']}},
    location:{map:'tong-mon',x:1700,y:2001},
    hp:100
  };
  // Tài sản có sẵn được nạp thẳng vào kho, giống lúc di chuyển dữ liệu cũ; trình duyệt không tự gửi lên được.
  const seeded = await seedLegacyAccounts(folder, [{username:credentials.username, password:credentials.password, progress, revision:1}]);
  let api = await createAccountApi(file, seeded.file);
  const server = createServer((req, res) => api(req, res, req.url));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    api.close();
    await rm(folder, {recursive:true, force:true});
  });
  const base = 'http://127.0.0.1:' + server.address().port;

  const call = (path, {method = 'GET', token, body} = {}) => fetch(base + '/api/' + path, {
    method,
    headers:{...(token && {Cookie:token}), ...(body && {'Content-Type':'application/json'})},
    body:body && JSON.stringify(body)
  });
  const token = seeded.cookies[credentials.username];
  const {accountId} = await api.identify({headers:{cookie:token}});
  assert.equal(await api.readHealth(accountId), null);
  const health = {hp:43.75, deadUntil:0, hurtAt:Date.now(), lastCombatAt:Date.now()};
  await api.saveHealth(accountId, health);
  const body = {revision:1, progress};
  assert.equal((await call('progress', {method:'PUT', body})).status, 401);
  const saves = await Promise.all([1,2].map(() => call('progress', {method:'PUT', token, body})));
  assert.deepEqual(saves.map(response => response.status).sort(), [200,409]);
  const changedRoots = {revision:2, progress:{...progress, spiritRoots:{awakened:true, rootIds:['hoa'], primaryId:'hoa'},
    skills:{...progress.skills, slots:[null, 'kim-phong-tram', 'liet-hoa-chuong', 'ngu-kiem-phi-hong']}}};
  assert.equal((await call('progress', {method:'PUT', token, body:changedRoots})).status, 200);

  api.close();
  api = await createAccountApi(file);
  const login = await call('login', {method:'POST', body:credentials});
  assert.equal(login.status, 200);
  const {account} = await login.json();
  assert.equal(account.revision, 3);
  assert.deepEqual(account.character, {name:'Thanh Vân', appearance:'male', skin:'default', legacy:true});
  assert.equal(account.progress.hp, undefined);
  const newToken = login.headers.get('set-cookie').split(';')[0];
  // Tài khoản cũ chưa có dòng ngoại hình vẫn đổi được ngoại trang nam Lam Phong.
  const skinned = await call('character/skin', {method:'PUT', token:newToken, body:{skin:'lam-phong'}});
  assert.equal(skinned.status, 200);
  assert.deepEqual((await skinned.json()).character, {name:'Thanh Vân', appearance:'male', skin:'lam-phong'});
  assert.equal((await call('character/skin', {method:'PUT', token:newToken, body:{skin:'truc-anh'}})).status, 400);
  const reopened = await api.identify({headers:{cookie:newToken}});
  assert.equal(reopened.accountId, accountId);
  assert.deepEqual(await api.readHealth(reopened.accountId), health);
  assert.deepEqual(account.progress.spiritRoots, {...spiritRoots, primaryId:'kim'});
  assert.deepEqual(account.progress.skills.learned, ['kiem-khi', 'ngu-kiem-phi-hong']);
  assert.equal(account.progress.skills.slots[1], null);
  assert.equal(account.progress.skills.slots[2], null);
  assert.equal(account.progress.skills.slots[3], 'ngu-kiem-phi-hong');
  const {player, location} = restorePlayer(account.progress);
  assert.equal(player.cultivation.breakthroughPills, 2);
  assert.deepEqual(player.cultivation.initiation, {...progress.cultivation.initiation, rootProgress:{kim:.4},rootTiers:{kim:0},rootFragments:0,
    alchemy:{materials:{herb:0,core:0,frost:0,'tuyet-lien':0,'bang-tam':0,'tru-dam':0},pills:{'nhap-mon':0,'so-ky':0,'trung-ky':0,'hau-ky':0,'ho-mach':0},graded:{},master:{xp:0,recipes:{}},lastHarvest:0}});
  assert.equal(player.currency.linhThach, 25);
  assert.equal(player.equipment.materials.frost, 3);
  assert.deepEqual(location, progress.location);
  const journey = getJourneyState(player);
  assert.deepEqual([...journey.herbs], ['thanh-diep']);
  assert.deepEqual([...journey.trainingHits], [0]);
  assert.deepEqual(account.progress.journeys['chuong-1'], guidedChapter);
  assert.deepEqual(player.journeys['chuong-1'], guidedChapter);
  const wolfReceipt = await api.awardWolf(accountId, 'sqlite-wolf-test');
  assert.equal(wolfReceipt.count, 1);
  assert.deepEqual(await api.awardWolf(accountId, 'sqlite-wolf-test'), wolfReceipt);
  const {account:afterWolf} = await (await call('account', {token:newToken})).json();
  assert.equal(restorePlayer(afterWolf.progress).player.cultivation.initiation.rootFragments, 0);
  assert.equal((await (await call('account', {token})).json()).account, null);

  const cavePosition={map:'dong-bang-mach',x:1680,y:2112};
  const rawDb=new DatabaseSync(file);
  try {
    rawDb.prepare('UPDATE characters SET map = ?, x = ?, y = ? WHERE account_id = ?')
      .run(cavePosition.map,840,1056,accountId);
    const {account:oldCaveAccount}=await (await call('account',{token:newToken})).json();
    assert.deepEqual(oldCaveAccount.progress.location,cavePosition);
    await api.saveLocation(accountId,{...cavePosition,x:1681.5});
    const row=rawDb.prepare('SELECT x FROM characters WHERE account_id = ?').get(accountId);
    assert.equal(row.x,840.75);
  } finally {
    rawDb.close();
  }

  const logout = await call('logout', {method:'POST', token:newToken, body:{}});
  assert.equal(logout.status, 200);
  assert.equal((await (await call('account', {token:newToken})).json()).account, null);

  const otherCredentials = {...credentials, username:'another_player'};
  const other = await call('register', {method:'POST', body:otherCredentials});
  const pending = (await other.json()).account;
  assert.equal(pending.progress, null);
  assert.equal(pending.character, null);
  const otherToken = other.headers.get('set-cookie').split(';')[0];
  const otherIdentity = await api.identify({headers:{cookie:otherToken}});
  assert.equal(await api.readHealth(otherIdentity.accountId), null);
  const setup = {method:'POST', token:otherToken, body:{name:'  Nhiệm   Nguyệt  ', appearance:'female'}};
  assert.equal((await call('character', {...setup, token:undefined})).status, 401);
  assert.equal((await call('character', {...setup, body:{...setup.body, name:'<b>x</b>'}})).status, 400);
  const created = await call('character', setup);
  assert.equal(created.status, 201);
  assert.deepEqual((await created.json()).character, {name:'Nhiệm Nguyệt', appearance:'female', skin:'default'});
  assert.equal((await call('character', setup)).status, 200);
  assert.equal((await call('character', {...setup, body:{name:'Another Name', appearance:'male'}})).status, 409);
  assert.equal((await call('character/skin', {method:'PUT', token:otherToken, body:{skin:'unknown'}})).status, 400);
  assert.equal((await call('character/skin', {method:'PUT', token:otherToken, body:{skin:'nguyet-hoa'}})).status, 200);
  // Nhân vật mới tự gửi bản lưu: Linh thạch chỉ còn phần thưởng việc đã hoàn thành, nguyên liệu tự thêm bị bỏ.
  assert.equal((await call('progress', {method:'PUT', token:otherToken, body:{...body, revision:0}})).status, 200);

  api.close();
  api = await createAccountApi(file);
  const otherLogin = await call('login', {method:'POST', body:otherCredentials});
  const otherAccount = (await otherLogin.json()).account;
  assert.equal(otherAccount.revision, 1);
  // Nhân vật mới chưa nhận việc nào: khai việc đã xong cũng không được Linh thạch.
  assert.equal(otherAccount.progress.currency.linhThach, 0);
  assert.equal(otherAccount.progress.equipment.materials.frost ?? 0, 0);
  assert.deepEqual(otherAccount.character, {name:'Nhiệm Nguyệt', appearance:'female', skin:'nguyet-hoa'});
  const identity = await api.identify({headers:{cookie:otherLogin.headers.get('set-cookie').split(';')[0]}});
  assert.equal(identity.username, otherCredentials.username);
  assert.equal(identity.name, otherAccount.character.name);
  assert.equal(identity.skin, 'nguyet-hoa');
});

test('SQLite upgrades an old appearance table and keeps the chosen female skin', async t => {
  const folder = await mkdtemp(join(tmpdir(), 'luyen-kiem-appearance-'));
  t.after(() => rm(folder, {recursive:true, force:true}));
  const file = join(folder, 'game.sqlite');
  const db = new DatabaseSync(file);
  try {
    db.exec(`
      CREATE TABLE accounts (
        id INTEGER PRIMARY KEY,
        username TEXT NOT NULL UNIQUE,
        salt TEXT NOT NULL,
        password_hash TEXT NOT NULL
      ) STRICT;
      CREATE TABLE character_appearances (
        account_id INTEGER PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
        name TEXT NOT NULL CHECK (length(name) BETWEEN 2 AND 24),
        appearance TEXT NOT NULL CHECK (appearance IN ('male', 'female')),
        skin TEXT NOT NULL DEFAULT 'default' CHECK (skin = 'default' OR (appearance = 'female' AND skin = 'nguyet-hoa'))
      ) STRICT;
      INSERT INTO accounts VALUES (1, 'nguyet', 'salt', 'hash');
      INSERT INTO character_appearances VALUES (1, 'Minh Nguyệt', 'female', 'nguyet-hoa');
    `);
  } finally {
    db.close();
  }

  const store = await openAccountStore(file);
  const expected = {name:'Minh Nguyệt', appearance:'female', skin:'truc-anh'};
  try {
    const account = store.openSession('nguyet', undefined, 'session', Date.now() + 60_000);
    assert.deepEqual({...store.publicAccount(account).character}, {...expected, skin:'nguyet-hoa'});
    assert.deepEqual(store.setCharacterSkin('session', 'truc-anh'), {status:200, character:expected});
  } finally {
    store.close();
  }

  const reopened = await openAccountStore(file);
  try {
    assert.deepEqual({...reopened.publicAccount(reopened.authenticated('session')).character}, expected);
  } finally {
    reopened.close();
  }
});

test('SQLite imports a legacy account only once and preserves the original file', async t => {
  const folder = await mkdtemp(join(tmpdir(), 'luyen-kiem-legacy-'));
  const file = join(folder, 'game.sqlite');
  const legacy = join(folder, 'accounts.json');
  const password = 'test-password-123';
  const token = 'ab'.repeat(32);
  const salt = '1234';
  const oldProgress = {currency:{linhThach:250}, equipment:{materials:{frost:8}}};
  const contents = JSON.stringify([{
    username:'thanh_van', salt, passwordHash:scryptSync(password, salt, 64).toString('hex'),
    progress:oldProgress, revision:7,
    session:{hash:createHash('sha256').update(token).digest('hex'), expires:Date.now() + 60000}
  }]);
  await writeFile(legacy, contents);
  let api = await createAccountApi(file, legacy);
  const server = createServer((req, res) => api(req, res, req.url));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    api.close();
    await rm(folder, {recursive:true, force:true});
  });
  const base = 'http://127.0.0.1:' + server.address().port + '/api/';
  const headers = {Cookie:'luyen_kiem_session=' + token, 'Content-Type':'application/json'};
  const {account} = await (await fetch(base + 'account', {headers})).json();
  assert.equal(account.revision, 7);
  assert.equal(account.progress.equipment.materials.frost, 8);
  assert.equal((await fetch(base + 'progress', {
    method:'PUT', headers, body:JSON.stringify({revision:7, progress:{currency:{linhThach:240}}})
  })).status, 200);

  api.close();
  api = await createAccountApi(file, legacy);
  const login = await fetch(base + 'login', {
    method:'POST', headers, body:JSON.stringify({username:'thanh_van', password})
  });
  assert.equal(login.status, 200);
  const updated = (await login.json()).account;
  assert.equal(updated.revision, 8);
  assert.equal(updated.progress.currency.linhThach, 240);
  const db = new DatabaseSync(file, {readOnly:true});
  try {
    assert.equal(db.prepare('SELECT spirit_stones FROM characters').get().spirit_stones, 240);
    assert.equal(db.prepare('SELECT count(*) AS total FROM accounts').get().total, 1);
  } finally {
    db.close();
  }
  assert.equal(await readFile(legacy, 'utf8'), contents);
});

test('Ngũ Hành Quy Nguyên chỉ lưu sau lệnh thức tỉnh và giữ qua bản lưu cũ',async t=>{
  const folder=await mkdtemp(join(tmpdir(),'quy-nguyen-'));
  const rootIds=['kim','moc','thuy','hoa','tho'];
  const seeded=await seedLegacyAccounts(folder,[{username:'thuc_tinh',progress:{location:{map:'tong-mon',x:1700,y:2001},spiritRoots:{awakened:true,rootIds}}}]);
  const file=join(folder,'game.sqlite');
  let store=await openAccountStore(file,seeded.file);
  t.after(async()=>{ store.close(); await rm(folder,{recursive:true,force:true}); });
  const hash=createHash('sha256').update(seeded.cookies.thuc_tinh.split('=')[1]).digest('hex');
  const tab='aa000000-0000-4000-8000-000000000001';
  const account=await store.authenticated(hash);
  const {progress}=await store.publicAccount(account);
  assert.equal((await store.play(hash,tab,'claim')).view.spiritRoots.convergenceAwakened,undefined);
  await store.save(hash,1,{...progress,spiritRoots:{...progress.spiritRoots,convergenceAwakened:true}},tab);
  assert.equal((await store.play(hash,tab,'sync')).view.spiritRoots.convergenceAwakened,undefined);
  const activated=await store.play(hash,tab,'awaken-convergence');
  assert.equal(activated.view.changed,true);
  assert.equal(activated.view.spiritRoots.convergenceAwakened,true);
  assert.equal((await store.play(hash,tab,'awaken-convergence')).revision,activated.revision);
  assert.equal((await store.save(hash,activated.revision,progress,tab)).status,200);
  store.close();
  store=await openAccountStore(file,seeded.file);
  assert.equal((await store.publicAccount(account)).progress.spiritRoots.convergenceAwakened,true);
});
