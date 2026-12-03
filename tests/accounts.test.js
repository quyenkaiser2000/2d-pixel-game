import assert from 'node:assert/strict';
import {createHash, scryptSync} from 'node:crypto';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {test} from 'node:test';
import {createAccountApi} from '../scripts/accounts.mjs';
import {getJourneyState} from '../src/maps/tong-mon/activities.js';
import {restorePlayer} from '../src/characters/player-save.js';

test('Progress survives restarting the account service and belongs to the logged-in account', async t => {
  const folder = await mkdtemp(join(tmpdir(), 'luyen-kiem-'));
  const file = join(folder, 'game.sqlite');
  let api = await createAccountApi(file);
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
  const credentials = {username:'thanh_van', password:'test-password-123'};
  const registered = await call('register', {method:'POST', body:credentials});
  assert.equal(registered.status, 201);
  const token = registered.headers.get('set-cookie').split(';')[0];
  const {accountId} = await api.identify({headers:{cookie:token}});
  assert.equal(await api.readHealth(accountId), null);
  const health = {hp:43.75, deadUntil:0, hurtAt:Date.now(), lastCombatAt:Date.now()};
  await api.saveHealth(accountId, health);
  const spiritRoots = {awakened:true, rootIds:['kim']};
  const progress = {
    cultivation:{progress:.4, breakthroughPills:2},
    currency:{linhThach:25},
    equipment:{materials:{frost:3}},
    spiritRoots,
    skills:{slots:[null, 'kim-phong-tram']},
    journeys:{'tong-mon':{elder:true, herbs:['thanh-diep'], trainingHits:[0, 0, 9]}},
    location:{map:'tong-mon',x:1700,y:2001},
    hp:100
  };
  const body = {revision:0, progress};
  assert.equal((await call('progress', {method:'PUT', body})).status, 401);
  const saves = await Promise.all([1,2].map(() => call('progress', {method:'PUT', token, body})));
  assert.deepEqual(saves.map(response => response.status).sort(), [200,409]);
  const changedRoots = {revision:1, progress:{...progress, spiritRoots:{awakened:true, rootIds:['hoa']},
    skills:{slots:[null, 'kim-phong-tram', 'liet-hoa-chuong']}}};
  assert.equal((await call('progress', {method:'PUT', token, body:changedRoots})).status, 200);

  api.close();
  api = await createAccountApi(file);
  const login = await call('login', {method:'POST', body:credentials});
  assert.equal(login.status, 200);
  const {account} = await login.json();
  assert.equal(account.revision, 2);
  assert.equal(account.progress.hp, undefined);
  const newToken = login.headers.get('set-cookie').split(';')[0];
  const reopened = await api.identify({headers:{cookie:newToken}});
  assert.equal(reopened.accountId, accountId);
  assert.deepEqual(await api.readHealth(reopened.accountId), health);
  assert.deepEqual(account.progress.spiritRoots, spiritRoots);
  assert.deepEqual(account.progress.skills.learned, ['kiem-khi', 'kim-phong-tram']);
  assert.equal(account.progress.skills.slots[1], 'kim-phong-tram');
  assert.equal(account.progress.skills.slots[2], null);
  const {player, location} = restorePlayer(account.progress);
  assert.equal(player.cultivation.breakthroughPills, 2);
  assert.equal(player.currency.linhThach, 25);
  assert.equal(player.equipment.materials.frost, 3);
  assert.deepEqual(location, progress.location);
  const journey = getJourneyState(player);
  assert.deepEqual([...journey.herbs], ['thanh-diep']);
  assert.deepEqual([...journey.trainingHits], [0]);
  assert.equal((await (await call('account', {token})).json()).account, null);

  const logout = await call('logout', {method:'POST', token:newToken, body:{}});
  assert.equal(logout.status, 200);
  assert.equal((await (await call('account', {token:newToken})).json()).account, null);

  const other = await call('register', {method:'POST', body:{...credentials, username:'another_player'}});
  assert.equal((await other.json()).account.progress, null);
  const otherToken = other.headers.get('set-cookie').split(';')[0];
  const otherIdentity = await api.identify({headers:{cookie:otherToken}});
  assert.equal(await api.readHealth(otherIdentity.accountId), null);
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
    method:'PUT', headers, body:JSON.stringify({revision:7, progress:{currency:{linhThach:300}}})
  })).status, 200);

  api.close();
  api = await createAccountApi(file, legacy);
  const login = await fetch(base + 'login', {
    method:'POST', headers, body:JSON.stringify({username:'thanh_van', password})
  });
  assert.equal(login.status, 200);
  const updated = (await login.json()).account;
  assert.equal(updated.revision, 8);
  assert.equal(updated.progress.currency.linhThach, 300);
  const db = new DatabaseSync(file, {readOnly:true});
  try {
    assert.equal(db.prepare('SELECT spirit_stones FROM characters').get().spirit_stones, 300);
    assert.equal(db.prepare('SELECT count(*) AS total FROM accounts').get().total, 1);
  } finally {
    db.close();
  }
  assert.equal(await readFile(legacy, 'utf8'), contents);
});
