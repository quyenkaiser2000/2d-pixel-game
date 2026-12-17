import assert from 'node:assert/strict';
import {test} from 'node:test';
import {publicProfile} from '../scripts/accounts.mjs';
import {guardProgress, progressCorrections} from '../scripts/progress-guard.mjs';
import {creditSwordHit} from '../scripts/sword-ledger.mjs';
import {foundationTier, perfectedTier, qiRefiningTier} from '../src/characters/cultivation-tiers.js';
import {createPlayer} from '../src/characters/player.js';
import {restorePlayer, snapshotPlayer} from '../src/characters/player-save.js';
import {trainingDay} from '../src/skills/sword-archive.js';
import {canChooseDao, daoLevel, daoSchools, daoTrial} from '../src/skills/sword-dao.js';

const account = 78;
const save = player => {
  const progress = snapshotPlayer(player);
  progress.skills.daoVersion = 1;
  return progress;
};

test('Ba bộ chiêu giữ Kiếm Đạo riêng, sao chép khi dùng lần đầu và gỡ độc lập', () => {
  const player = createPlayer(qiRefiningTier(4));
  const {sword} = player.skillBook;
  assert.equal(sword.dao, null);
  assert.equal(sword.snapshot(), undefined);
  assert.equal(sword.setDao('unknown'), false);
  assert.equal(sword.setDao('khi'), true);
  assert.equal(sword.setDao('khi'), false);
  assert.ok(sword.switchPreset(1));
  assert.equal(sword.dao, 'khi');
  assert.ok(sword.setDao('anh'));
  assert.ok(sword.switchPreset(2));
  assert.ok(sword.setDao('cuong'));
  const restored = restorePlayer(snapshotPlayer(player)).player.skillBook.sword;
  for (const [index, id] of ['khi','anh','cuong'].entries()) {
    assert.ok(restored.switchPreset(index));
    assert.equal(restored.dao, id);
  }
  assert.ok(restored.setDao(null));
  restored.switchPreset(0);
  assert.equal(restored.dao, 'khi');
  restored.switchPreset(2);
  assert.equal(restored.dao, null);
  const foreign = createPlayer(foundationTier, {character:{classId:'the-tu'}, savedSkills:player.skillProgress});
  assert.equal(canChooseDao(foreign), false);
  assert.equal(foreign.skillBook.sword.dao, null);
  assert.equal(foreign.skillBook.sword.setDao('khi'), false);
});

test('Mốc 4, 7, Viên Mãn và Trúc Cơ dùng đúng thông thạo từng phái ở cả hai phía', () => {
  for (const {id,trialSkill} of daoSchools) {
    const player = createPlayer(qiRefiningTier(3), {savedSkills:{learned:[trialSkill]}});
    const {sword} = player.skillBook;
    assert.equal(canChooseDao(player), false);
    assert.equal(daoLevel(player, id), 0);
    player.tier = qiRefiningTier(4);
    assert.equal(canChooseDao(player), true);
    assert.equal(daoLevel(player), 0);
    sword.setDao(id);
    assert.equal(daoLevel(player), 1);
    player.tier = qiRefiningTier(7);
    assert.equal(daoLevel(player), 2);
    sword.award(trialSkill, 59);
    assert.equal(daoTrial(player).unlocked, false);
    player.tier = perfectedTier;
    assert.equal(daoTrial(player).progress, 59);
    assert.equal(daoTrial(player).completed, false);
    sword.award(trialSkill, 3);
    assert.equal(daoTrial(player).progress, 60);
    assert.equal(daoTrial(player).completed, true);
    assert.equal(daoLevel(player), 2);
    player.tier = foundationTier;
    assert.equal(daoLevel(player), 3);
    for (const other of daoSchools) if (id !== other.id) assert.equal(daoLevel(player, other.id), 2);
    const profile = publicProfile(snapshotPlayer(player));
    assert.equal(daoLevel(profile), 3);
    assert.equal(daoLevel({sword:profile.sword, points:profile.cultivationPoints}), 3);
  }
});

test('Máy chủ không tin cấp, Kiếm Đạo lạ hay thông thạo tự khai, kể cả bộ dự phòng', () => {
  const player = createPlayer(foundationTier, {savedSkills:{learned:['kiem-khi-ho-the']}});
  player.skillBook.sword.setDao('khi');
  player.skillBook.sword.switchPreset(1);
  player.skillBook.sword.setDao('cuong');
  const forged = save(player);
  const {sword} = forged.skills;
  Object.assign(sword, {mastery:{'kiem-khi-ho-the':60}, completed:true, level:3});
  const locked = guardProgress(snapshotPlayer(createPlayer(qiRefiningTier(3))), forged, account);
  assert.equal(locked.progress.skills.sword.dao, undefined);
  assert.equal(locked.progress.skills.sword.presets[0].dao, undefined);
  const base = snapshotPlayer(player);
  sword.dao = '__proto__';
  sword.presets[0].dao = 'unknown';
  const checked = guardProgress(base, forged, account);
  assert.deepEqual(checked.progress.skills, base.skills);
  assert.equal(daoLevel(publicProfile(checked.progress)), 2);
  assert.deepEqual(progressCorrections(checked).corrected.skills, base.skills);
});

test('Kiếm Cương cộng dồn ba chiêu đỡ đòn, tính cả luyện quái và không nhận điểm cọc', () => {
  const guards = ['kiem-khi-ho-the', 'ban-thach-kiem-the', 'thuy-kinh-hoi-phong'];
  const player = createPlayer(foundationTier, {savedSkills:{learned:guards}});
  const {sword} = player.skillBook;
  sword.setDao('cuong');
  const saved = snapshotPlayer(player);
  const claim = save(player);
  const actor = {accountId:account, sword:saved.skills.sword};
  const proofs = {};
  for (const [i, skill] of guards.entries()) {
    assert.equal(sword.award(skill, 20, true), 0);
    const n = [5, 10, 5][i];
    for (let j = 0; j < n; j++) proofs[skill] = creditSwordHit(actor, skill, {}, {targetKey:'guard'}).proof;
    claim.skills.sword.mastery[skill] = n * 3;
  }
  claim.skills.sword.training = {day:trainingDay(), points:30};
  const forged = guardProgress(saved, claim, account);
  assert.equal(daoTrial(publicProfile(forged.progress)).progress, 0);
  claim.skills.proofs = proofs;
  const legitimate = guardProgress(saved, claim, account);
  assert.deepEqual(legitimate.notes, []);
  const profile = publicProfile(legitimate.progress);
  assert.equal(daoTrial(profile).skillId, 'ban-thach-kiem-the');
  assert.equal(daoLevel(profile), 3);
  const local = createPlayer(foundationTier, {savedSkills:{learned:[guards[1]]}});
  local.skillBook.sword.award(guards[1], 60);
  assert.equal(daoLevel(local, 'cuong'), 3);
});

test('Máy khách cũ đổi bộ vẫn giữ Kiếm Đạo, máy khách mới gỡ được lựa chọn cuối cùng', () => {
  const player = createPlayer(qiRefiningTier(4));
  const base = snapshotPlayer(player);
  const {sword} = player.skillBook;
  sword.setDao('khi');
  const first = guardProgress(base, save(player), account).progress;
  assert.equal(first.skills.sword.dao, 'khi');
  sword.setDao(null);
  const empty = guardProgress(first, save(player), account).progress;
  assert.equal(empty.skills.sword, undefined);

  sword.setDao('khi');
  sword.switchPreset(1);
  sword.setDao('anh');
  const both = guardProgress(empty, save(player), account).progress;
  sword.switchPreset(0);
  const legacy = snapshotPlayer(player);
  delete legacy.skills.sword.dao;
  delete legacy.skills.sword.presets[1].dao;
  const switched = guardProgress(both, legacy, account);
  assert.deepEqual(switched.notes, []);
  assert.equal(switched.progress.skills.sword.dao, 'khi');
  assert.equal(switched.progress.skills.sword.presets[1].dao, 'anh');
});

test('Khóa đổi bộ và Kiếm Đạo trong trận vẫn nhận điểm Hộ Thể hợp lệ, đồng bộ lại bố trí', () => {
  const skill = 'kiem-khi-ho-the';
  const player = createPlayer(foundationTier, {savedSkills:{learned:[skill]}});
  const {sword} = player.skillBook;
  sword.setDao('cuong');
  sword.award(skill, 57);
  const saved = snapshotPlayer(player);
  const {proof} = creditSwordHit({accountId:account, sword:saved.skills.sword}, skill, {}, {targetKey:'guard'});
  for (const preset of [0, 1]) {
    sword.switchPreset(preset);
    sword.setDao('anh');
    const claim = save(player);
    claim.skills.sword.mastery[skill] = 60;
    claim.skills.proofs = {[skill]:proof};
    const result = guardProgress(saved, claim, account, {swordLocked:true});
    const {skills} = progressCorrections(result).corrected;
    assert.equal(skills.sword.preset, 0);
    assert.equal(skills.sword.dao, 'cuong');
    assert.equal(skills.sword.mastery[skill], 60);
    assert.equal(daoLevel(publicProfile(result.progress)), 3);
    sword.award(skill, 5);
    const liveXP = sword.xp(skill);
    assert.ok(sword.restoreLayout(skills));
    assert.equal(sword.dao, 'cuong');
    assert.equal(sword.preset, 0);
    assert.equal(sword.xp(skill), liveXP);
  }
});
