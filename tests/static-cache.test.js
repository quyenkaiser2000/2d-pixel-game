import assert from 'node:assert/strict';
import test from 'node:test';
import {fileValidators, isUnchanged} from '../scripts/static-cache.mjs';

const file = {size: 6_800_000, mtimeMs: 1765700000123.4};
const validators = fileValidators(file);

test('An unchanged file is answered by its ETag or modification time', () => {
  assert.ok(isUnchanged({'if-none-match': validators.etag}, validators));
  assert.ok(isUnchanged({'if-none-match': `"x", ${validators.etag.replace('W/', '')}`}, validators));
  assert.ok(isUnchanged({'if-modified-since': validators.lastModified}, validators));
  assert.ok(!isUnchanged({}, validators));
});

test('A changed file is sent again', () => {
  const changed = fileValidators({...file, size: file.size + 1});
  assert.ok(!isUnchanged({'if-none-match': validators.etag}, changed));
  const newer = fileValidators({...file, mtimeMs: file.mtimeMs + 5000});
  assert.ok(!isUnchanged({'if-modified-since': validators.lastModified}, newer));
  // A stale ETag wins over a matching date.
  assert.ok(!isUnchanged({'if-none-match': '"old"', 'if-modified-since': validators.lastModified}, validators));
});
