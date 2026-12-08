import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPlayer } from '../src/characters/player.js';
import {
  awakenSpiritRoots, createSpiritRootProfile, getSpiritRoot, rollSpiritRoots, spiritRootOdds, spiritRoots
} from '../src/characters/spirit-roots.js';

test('Ngũ hành có năm linh căn, mỗi căn có thiên phú nội tại riêng', () => {
  assert.deepEqual(spiritRoots.map(({id, name}) => [id, name]), [
    ['kim', 'Kim'], ['moc', 'Mộc'], ['thuy', 'Thủy'], ['hoa', 'Hỏa'], ['tho', 'Thổ']
  ]);
  assert.equal(new Set(spiritRoots.map(root => root.talent.id)).size, 5);
  for (const root of spiritRoots) {
    assert.ok(root.talent.name && root.talent.description);
    assert.equal(root.skill, undefined);
  }
  assert.equal(getSpiritRoot('hoa'), spiritRoots[3]);
  assert.equal(getSpiritRoot('unknown'), undefined);
});

test('Tỷ lệ thức tỉnh chọn đúng mốc từ một đến năm linh căn', () => {
  assert.deepEqual(spiritRootOdds.map(({chance}) => chance), [70, 23, 6, .9, .1]);
  for (const [value, expectedCount] of [
    [0, 1], [.699999, 1], [.7, 2], [.929999, 2], [.93, 3], [.989999, 3],
    [.99, 4], [.998999, 4], [.999, 5], [.999999, 5]
  ]) {
    let calls = 0;
    const result = rollSpiritRoots(() => calls++ === 0 ? value : 0);
    assert.equal(result.awakened, true);
    assert.deepEqual(result.rootIds, spiritRoots.slice(0, expectedCount).map(root => root.id));
    assert.equal(calls, expectedCount + 1);
  }
});

test('Lượt gieo chọn trong số linh căn còn lại và không thể trùng căn', () => {
  const draws = [.9999, .81, .02, .99, .66, .999].values();
  const result = rollSpiritRoots(() => draws.next().value);
  assert.deepEqual(result.rootIds, ['tho', 'kim', 'hoa', 'thuy', 'moc']);
  assert.equal(new Set(result.rootIds).size, 5);
});

test('Thức tỉnh đúng một lần và giữ nguyên kết quả khi mở lại', () => {
  const before = createSpiritRootProfile();
  const result = awakenSpiritRoots(before, () => 0);
  assert.deepEqual(before, {awakened:false, rootIds:[]});
  assert.deepEqual(result, {awakened:true, rootIds:['kim'], primaryId:'kim'});
  assert.strictEqual(awakenSpiritRoots(result, () => assert.fail('Linh căn đã thức tỉnh')), result);
  assert.deepEqual(createSpiritRootProfile(JSON.parse(JSON.stringify(result))), result);
});

test('Hồ sơ lưu loại căn lạ, căn trùng và trạng thái không hợp lệ', () => {
  const old = {awakened:true, rootIds:['hoa', 'unknown', 'kim', 'hoa', {id:'moc'}, null]};
  const profile = createSpiritRootProfile(old);
  assert.deepEqual(profile, {awakened:true, rootIds:['hoa', 'kim'], primaryId:'hoa'});
  assert.equal(createSpiritRootProfile({...old, primaryId:'kim'}).primaryId, 'kim');
  assert.equal(createSpiritRootProfile({...old, primaryId:'moc'}).primaryId, 'hoa');
  old.rootIds.length = 0;
  assert.deepEqual(profile.rootIds, ['hoa', 'kim']);
  for (const invalid of [null, {awakened:true}, {awakened:true, rootIds:['invalid']},
    {awakened:false, rootIds:['kim']}, {awakened:1, rootIds:['kim']}]) {
    assert.deepEqual(createSpiritRootProfile(invalid), {awakened:false, rootIds:[]});
  }
});

test('Nhân vật lưu linh căn khi thức tỉnh và giữ kết quả khi nạp lại', () => {
  const saves = [];
  const onSpiritRootsAwakened = profile => saves.push(profile);
  const player = createPlayer(undefined, {onSpiritRootsAwakened});
  assert.deepEqual(player.spiritRoots, {awakened:false, rootIds:[]});
  assert.deepEqual(saves, []);

  const draws = [.7, 0, .999].values();
  const profile = player.awakenSpiritRoots(() => draws.next().value);
  assert.deepEqual(profile, {awakened:true, rootIds:['kim', 'tho'], primaryId:'kim'});
  assert.ok(Object.isFrozen(profile) && Object.isFrozen(profile.rootIds));
  assert.strictEqual(player.awakenSpiritRoots(() => assert.fail('Linh căn đã thức tỉnh')), profile);
  assert.deepEqual(saves, [profile]);
  const {spiritRoots:savedSpiritRoots} = structuredClone(player);
  assert.deepEqual(savedSpiritRoots, profile);

  const restored = createPlayer(undefined, {savedSpiritRoots, onSpiritRootsAwakened});
  assert.deepEqual(restored.spiritRoots, profile);
  assert.strictEqual(restored.awakenSpiritRoots(() => assert.fail('Linh căn nạp từ hồ sơ')), restored.spiritRoots);
  assert.deepEqual(saves, [profile]);
});
