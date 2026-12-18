import assert from 'node:assert/strict';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {openAccountStore} from '../scripts/account-store.mjs';
import {characterAppearance} from '../src/characters/appearance.js';
import {playerCharacter} from '../src/characters/player.js';

test('Thanh Liên survives reopening the character store', async t => {
  const folder = await mkdtemp(join(tmpdir(), 'thanh-lien-'));
  t.after(() => rm(folder, {recursive:true, force:true}));
  const file = join(folder, 'game.sqlite');
  const profile = {name:'Thanh Liên', appearance:'female', skin:'thanh-lien'};
  assert.equal(characterAppearance({...profile, appearance:'male'}).skin, 'default');
  const store = await openAccountStore(file);
  try {
    store.openSession('lotus', {salt:'test', passwordHash:'test'}, 'token', Date.now()+60000);
    assert.equal(store.createCharacter('token', characterAppearance(profile)).status, 201);
  } finally {
    store.close();
  }
  const reopened = await openAccountStore(file);
  try {
    const account = reopened.openSession('lotus', null, 'new-token', Date.now()+60000);
    const {character} = reopened.publicAccount(account);
    assert.deepEqual({...character}, profile);
    assert.equal(playerCharacter(character).skin, profile.skin);
  } finally {
    reopened.close();
  }
});
