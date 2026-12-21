import assert from 'node:assert/strict';
import test from 'node:test';
import {mkdtemp, mkdir, writeFile, utimes, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {canAutoReload, newerBuildAvailable, pageBuild, reloadInto, takeResume} from '../src/net/build-check.js';
import {buildIdSource, computeBuildId} from '../scripts/build-id.mjs';

function fakeSession() {
  const data = new Map();
  globalThis.sessionStorage = {
    getItem: key => data.has(key) ? data.get(key) : null,
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: key => data.delete(key)
  };
  return data;
}

const reply = build => async () => ({ok: true, json: async () => ({build})});

test('Trang nhận ra máy chủ đã chạy bản mới, lỗi mạng thì coi như chưa', async () => {
  assert.equal(await newerBuildAvailable({build: 'a1', fetcher: reply('b2')}), true);
  assert.equal(await newerBuildAvailable({build: 'a1', fetcher: reply('a1')}), false);
  assert.equal(await newerBuildAvailable({build: undefined, fetcher: reply('b2')}), false);
  assert.equal(await newerBuildAvailable({build: 'a1', fetcher: async () => { throw new Error('offline'); }}), false);
  assert.equal(await newerBuildAvailable({build: 'a1', fetcher: async () => ({ok: false})}), false);
  const slow = (_, {signal}) => new Promise((_, reject) => signal.addEventListener('abort', () => reject(new Error('abort'))));
  assert.equal(await newerBuildAvailable({build: 'a1', fetcher: slow, timeout: 10}), false);
  const doc = {querySelector: selector => selector.includes('luyen-kiem-build') ? {content: 'abc'} : null};
  assert.equal(pageBuild(doc), 'abc');
});

test('Tự tải lại rồi vào thẳng bản đồ đang mở dở, chỉ một lần', () => {
  fakeSession();
  let reloads = 0;
  const now = Date.now();
  assert.equal(canAutoReload('van-moc', now), true);
  assert.equal(reloadInto('van-moc', 'tong-mon', {reload: () => reloads++}), true);
  assert.equal(reloads, 1);
  // Vừa tải lại vì bản đồ này: không tải lại thêm lần nữa trong một phút.
  assert.equal(canAutoReload('van-moc'), false);
  assert.equal(canAutoReload('tong-mon'), true);
  assert.equal(canAutoReload('van-moc', now + 61_000), true);
  assert.deepEqual(takeResume(), {map: 'van-moc', returnMap: 'tong-mon'});
  assert.equal(takeResume(), undefined);
  reloadInto('khe-truc', undefined, {reload() {}});
  assert.equal(takeResume(Date.now() + 3 * 60 * 1000), undefined);
  delete globalThis.sessionStorage;
  assert.equal(reloadInto('van-moc', undefined, {reload: () => reloads++}), false);
  assert.equal(reloads, 1);
});

test('Dấu bản code đổi khi một file trong src đổi', async () => {
  const root = await mkdtemp(join(tmpdir(), 'build-id-'));
  try {
    await mkdir(join(root, 'src', 'maps'), {recursive: true});
    await writeFile(join(root, 'index.html'), '<html></html>');
    await writeFile(join(root, 'src', 'maps', 'field.js'), 'export const a=1;');
    const first = await computeBuildId(root);
    assert.equal(await computeBuildId(root), first);
    await writeFile(join(root, 'src', 'maps', 'field.js'), 'export const a=1;\nexport const b=2;');
    const second = await computeBuildId(root);
    assert.notEqual(second, first);
    const later = new Date(Date.now() + 5000);
    await utimes(join(root, 'index.html'), later, later);
    assert.notEqual(await computeBuildId(root), second);
    let clock = 0;
    const current = buildIdSource(root, {maxAge: 1000, now: () => clock});
    const cached = await current();
    await writeFile(join(root, 'src', 'extra.js'), '');
    assert.equal(await current(), cached);
    clock = 2000;
    assert.notEqual(await current(), cached);
  } finally {
    await rm(root, {recursive: true, force: true});
  }
});
