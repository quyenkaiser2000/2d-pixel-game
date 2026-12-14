import assert from 'node:assert/strict';
import test from 'node:test';
import {createPasswordSlots, PasswordBusyError} from '../scripts/password-slots.mjs';

const later = () => {
  let finish;
  const done = new Promise(resolve => { finish = resolve; });
  return {done, finish};
};

test('One address flooding logins cannot lock out other players', async () => {
  const slots = createPasswordSlots({concurrency: 2, perAddress: 2, queue: 8, wait: 1000});
  const flood = later();
  const flooding = [slots.run('1.1.1.1', () => flood.done), slots.run('1.1.1.1', () => flood.done)];
  await assert.rejects(slots.run('1.1.1.1', () => 'third'), PasswordBusyError);

  // All slots are busy, but another player waits in line instead of failing.
  const other = slots.run('2.2.2.2', () => 'ok');
  assert.equal(slots.waiting, 1);
  flood.finish();
  assert.equal(await other, 'ok');
  await Promise.all(flooding);
  assert.equal(slots.active, 0);
});

test('A full or slow line refuses with a busy error and frees its place', async () => {
  const slots = createPasswordSlots({concurrency: 1, perAddress: 1, queue: 1, wait: 20});
  const hold = later();
  const running = slots.run('a', () => hold.done);
  const queued = slots.run('b', () => 'b');
  await assert.rejects(slots.run('c', () => 'c'), PasswordBusyError);
  await assert.rejects(queued, PasswordBusyError);
  assert.equal(slots.waiting, 0);
  hold.finish();
  await running;
  assert.equal(await slots.run('b', () => 'again'), 'again');
});

test('A failing check still frees its slot', async () => {
  const slots = createPasswordSlots({concurrency: 1});
  await assert.rejects(slots.run('a', async () => { throw new Error('boom'); }), /boom/);
  assert.equal(slots.active, 0);
  assert.equal(await slots.run('a', () => 1), 1);
});
