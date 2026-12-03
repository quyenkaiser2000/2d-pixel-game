import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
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
  await pg.exec(await readFile(new URL('../supabase/migrations/20261203060000_game_schema.sql', import.meta.url), 'utf8'));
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
  assert.equal((await call('login', {method:'POST', body:{...credentials, password:'wrong-password'}})).status, 401);
});
