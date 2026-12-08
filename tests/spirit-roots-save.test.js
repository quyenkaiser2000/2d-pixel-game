import assert from 'node:assert/strict';
import { test } from 'node:test';
import { restorePlayer, snapshotPlayer } from '../src/characters/player-save.js';
import { unlockSpiritRoot } from '../src/characters/spirit-roots.js';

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
  assert.deepEqual(profile, {awakened:true, rootIds:['kim', 'moc', 'tho'], primaryId:'kim'});
  assert.deepEqual(updates, [profile]);
  assert.strictEqual(player.awakenSpiritRoots(() => assert.fail('Linh căn đã thức tỉnh')), profile);
  assert.equal(player.skillBook.assign(2, 'kim-phong-tram'), false);

  const saved = JSON.parse(JSON.stringify(snapshotPlayer(player, location)));
  assert.deepEqual(saved.spiritRoots, profile);
  const restored = restorePlayer(saved, undefined, options);
  assert.deepEqual(restored.location, location);
  assert.deepEqual(restored.player.spiritRoots, profile);
  assert.equal(restored.player.skillBook.skillAt(2), null);
  assert.strictEqual(restored.player.awakenSpiritRoots(() => assert.fail('Linh căn đã có trong tài khoản')),
    restored.player.spiritRoots);
  assert.deepEqual(updates, [profile]);
});

test('Lọc chiêu linh căn cũ và giữ chủ căn, Tu Vi từng căn, ô võ kỹ môn phái', () => {
  const schoolSkill = 'ngu-kiem-phi-hong';
  const profile = {awakened:true, rootIds:['kim', 'moc'], primaryId:'moc'};
  const rootProgress = {kim:.32, moc:.71};
  const {player} = restorePlayer({
    tier:'luyen-khi-1',
    spiritRoots:profile,
    skills:{learned:[schoolSkill, 'kim-phong-tram', 'liet-hoa-chuong'],
      slots:[null, 'kim-phong-tram', schoolSkill, 'liet-hoa-chuong']},
    cultivation:{progress:.32, initiation:{learned:true, element:'kim', rootProgress}}
  });
  assert.equal(player.skillBook.skillAt(2), null);
  assert.equal(player.skillBook.skillAt(3).id, schoolSkill);
  assert.equal(player.skillBook.skillAt(4), null);
  const savedSkills = player.skillProgress;
  assert.deepEqual(savedSkills.learned, ['kiem-khi', schoolSkill]);

  player.setTestSpiritRoots({awakened:true, rootIds:['hoa']});
  assert.equal(player.skillBook.skillAt(2), null);
  assert.equal(player.skillBook.assign(2, 'liet-hoa-chuong'), false);
  const snapshot = snapshotPlayer(player);
  assert.deepEqual(snapshot.spiritRoots, profile);
  assert.deepEqual(snapshot.skills, savedSkills);
  assert.deepEqual(snapshot.cultivation.initiation.rootProgress, rootProgress);
  const {player: restored} = restorePlayer(JSON.parse(JSON.stringify(snapshot)));
  assert.deepEqual(restored.spiritRoots, profile);
  assert.equal(restored.cultivation.initiation.element, 'kim');
  assert.equal(restored.cultivation.progress, .32);
  assert.deepEqual(restored.cultivation.initiation.rootProgress, rootProgress);

  player.setTestSpiritRoots(undefined);
  assert.equal(player.skillBook.skillAt(2), null);
  assert.equal(player.skillBook.skillAt(3).id, schoolSkill);
  assert.deepEqual(player.skillProgress, savedSkills);
});

test('Chọn căn đầu rồi mở thêm căn bằng Mảnh Linh Căn, không đổi chủ căn đã chọn', () => {
  const {player} = restorePlayer({tier:'luyen-khi-3'});
  assert.deepEqual(player.awakenSpiritRoots('kim'), {awakened:true,rootIds:['kim'],primaryId:'kim'});
  assert.equal(unlockSpiritRoot(player,'moc'),false);
  player.cultivation.initiation.rootFragments=6;
  assert.equal(unlockSpiritRoot(player,'moc'),true);
  assert.equal(player.selectPrimarySpiritRoot('moc'),true);
  assert.equal(unlockSpiritRoot(player,'hoa'),true);
  assert.deepEqual(player.spiritRoots,{awakened:true,rootIds:['kim','moc','hoa'],primaryId:'moc'});
  assert.equal(player.cultivation.initiation.rootFragments,0);
  assert.deepEqual(player.cultivation.initiation.rootTiers,{moc:1,hoa:1});
  assert.deepEqual(player.skillProgress.learned,['kiem-khi']);
});
