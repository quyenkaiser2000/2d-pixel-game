import assert from 'node:assert/strict';
import {readdir, readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {test} from 'node:test';
import {createAccountApi} from '../scripts/accounts.mjs';
import {openPostgresAccountStore} from '../scripts/pg-account-store.mjs';
import {restorePlayer} from '../src/characters/player-save.js';
import {getJourneyState} from '../src/maps/tong-mon/activities.js';

let PGlite;
try { ({PGlite} = await import('@electric-sql/pglite')); } catch {}

test('Postgres (Supabase) store keeps accounts and progress like SQLite', {skip:!PGlite && 'pglite chưa cài'}, async t => {
  const pg = new PGlite();
  await pg.exec('create role anon; create role authenticated;');
  const migrations = new URL('../supabase/migrations/', import.meta.url);
  const files = (await readdir(migrations)).filter(file => file.endsWith('.sql')).sort();
  for (const file of files) await pg.exec(await readFile(new URL(file, migrations), 'utf8'));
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
  const call = (path, {method = 'GET', token, body} = {}) => fetch(base + path, {
    method, headers:{...(token && {Cookie:token}), ...(body && {'Content-Type':'application/json'})},
    body:body && JSON.stringify(body)
  });

  const credentials = {username:'thanh_van', password:'test-password-123'};
  const registered = await call('register', {method:'POST', body:credentials});
  assert.equal(registered.status, 201);
  assert.equal((await call('register', {method:'POST', body:credentials})).status, 409);
  const token = registered.headers.get('set-cookie').split(';')[0];
  const progress = {
    cultivation:{progress:.4, breakthroughPills:2},
    currency:{linhThach:25},
    equipment:{materials:{frost:3}},
    journeys:{'tong-mon':{elder:true, herbs:['thanh-diep'], trainingHits:[0]}},
    location:{map:'tong-mon', x:1700, y:2001}
  };
  assert.equal((await call('progress', {method:'PUT', token, body:{revision:0, progress}})).status, 200);
  assert.equal((await call('progress', {method:'PUT', token, body:{revision:0, progress}})).status, 409);

  const login = await call('login', {method:'POST', body:credentials});
  assert.equal(login.status, 200);
  const {account} = await login.json();
  assert.equal(account.revision, 1);
  const {player, location} = restorePlayer(account.progress);
  assert.equal(player.currency.linhThach, 25);
  assert.equal(player.equipment.materials.frost, 3);
  assert.deepEqual(location, progress.location);
  assert.deepEqual([...getJourneyState(player).herbs], ['thanh-diep']);
  assert.deepEqual(account.progress.spiritRoots, {awakened:false, rootIds:[]});

  const loginToken = login.headers.get('set-cookie').split(';')[0];
  const roots = {awakened:true, rootIds:['hoa', 'kim']};
  const storeRoots = async (revision, update) => (await call('progress', {
    method:'PUT', token:loginToken, body:{revision, progress:{...progress, ...update}}
  })).status;
  assert.equal(await storeRoots(1, {spiritRoots:{awakened:true, rootIds:['hoa', 'kim', 'hoa', 'unknown']}}), 200);
  assert.equal(await storeRoots(2, {spiritRoots:{awakened:true, rootIds:['thuy']}}), 200);
  assert.equal(await storeRoots(3, {}), 200);
  const resumed = await call('account', {token:loginToken});
  assert.equal(resumed.status, 200);
  const {account:resumedAccount} = await resumed.json();
  assert.equal(resumedAccount.revision, 4);
  assert.deepEqual(resumedAccount.progress.spiritRoots, roots);
  assert.deepEqual(restorePlayer(resumedAccount.progress).player.spiritRoots, roots);
  assert.equal((await call('login', {method:'POST', body:{...credentials, password:'wrong-password'}})).status, 401);

  const forgeInputs = {...resumedAccount.progress, equipment:{materials:{fang:2}}};
  assert.equal((await call('progress', {method:'PUT', token:loginToken,
    body:{revision:4, progress:forgeInputs}})).status, 200);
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
});
