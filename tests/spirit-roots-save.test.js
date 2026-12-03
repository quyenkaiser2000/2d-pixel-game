import assert from 'node:assert/strict';
import { test } from 'node:test';
import { restorePlayer, snapshotPlayer } from '../src/characters/player-save.js';

test('Tiến độ tài khoản giữ linh căn qua lưu và nạp lại', () => {
  const legacySave = {tier:'luyen-khi-1', location:{map:'tong-mon', x:120, y:320}};
  const updates = [];
  const options = {onSpiritRootsAwakened:profile => updates.push(profile)};
  const {player, location} = restorePlayer(legacySave, undefined, options);
  const unawakened = {awakened:false, rootIds:[]};
  assert.deepEqual(player.spiritRoots, unawakened);
  assert.deepEqual(location, legacySave.location);
  assert.deepEqual(updates, []);
  const blankSave = JSON.parse(JSON.stringify(snapshotPlayer(player, location)));
  assert.deepEqual(restorePlayer(blankSave).player.spiritRoots, unawakened);

  const values = [.93, 0, 0, .99].values();
  const profile = player.awakenSpiritRoots(() => values.next().value);
  assert.deepEqual(profile, {awakened:true, rootIds:['kim', 'moc', 'tho']});
  assert.deepEqual(updates, [profile]);
  assert.strictEqual(player.awakenSpiritRoots(() => assert.fail('Linh căn đã thức tỉnh')), profile);
  assert.equal(player.skillBook.assign(2, 'kim-phong-tram'), true);

  const saved = JSON.parse(JSON.stringify(snapshotPlayer(player, location)));
  assert.deepEqual(saved.spiritRoots, profile);
  const restored = restorePlayer(saved, undefined, options);
  assert.deepEqual(restored.location, location);
  assert.deepEqual(restored.player.spiritRoots, profile);
  assert.equal(restored.player.skillBook.skillAt(2).id, 'kim-phong-tram');
  assert.strictEqual(restored.player.awakenSpiritRoots(() => assert.fail('Linh căn đã có trong tài khoản')),
    restored.player.spiritRoots);
  assert.deepEqual(updates, [profile]);
});

test('Hồ sơ lọc kỹ năng linh căn chưa sở hữu và bảng thử không đổi tiến độ thật', () => {
  const fireSkill = 'liet-hoa-chuong';
  const profile = {awakened:true, rootIds:['kim']};
  const {player} = restorePlayer({
    spiritRoots:profile,
    skills:{learned:[fireSkill], slots:[null, 'kim-phong-tram', fireSkill]}
  });
  assert.equal(player.skillBook.skillAt(2).id, 'kim-phong-tram');
  assert.equal(player.skillBook.skillAt(3), null);
  assert.equal(player.skillBook.assign(3, fireSkill), false);
  const savedSkills = player.skillProgress;
  assert.equal(savedSkills.learned.includes(fireSkill), false);

  player.setTestSpiritRoots({awakened:true, rootIds:['hoa']});
  assert.equal(player.skillBook.skillAt(2), null);
  assert.equal(player.skillBook.assign(2, fireSkill), true);
  assert.equal(player.skillBook.skillAt(2).id, fireSkill);
  const snapshot = snapshotPlayer(player);
  assert.deepEqual(snapshot.spiritRoots, profile);
  assert.deepEqual(snapshot.skills, savedSkills);

  player.setTestSpiritRoots(undefined);
  assert.equal(player.skillBook.skillAt(2).id, 'kim-phong-tram');
  assert.equal(player.skillBook.assign(3, fireSkill), false);
  assert.deepEqual(player.skillProgress, savedSkills);
});
