import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createPlayer} from '../src/characters/player.js';
import {snapshotPlayer, restorePlayer} from '../src/characters/player-save.js';
import {cultivationTiers, foundationTier, perfectedTier} from '../src/characters/cultivation-tiers.js';
import {getSpiritStones, grantSpiritStones} from '../src/characters/currency.js';
import {comprehensionChance, comprehensionInsight, comprehensionJourney, comprehensionRules, manualProfile,
  rollComprehension, skillPower, skillQiScale, backlashLeft, comprehensionEarly} from '../src/skills/comprehension.js';
import {cultivationPoints, pointsLabel, skillRank} from '../src/skills/skill-grades.js';
import {comprehendSwordSkill, swordQiCost, swordSkillPower, swordStudy} from '../src/skills/sword-study.js';
import {getSkillCatalog} from '../src/skills/skill-catalog.js';
import {guardProgress} from '../scripts/progress-guard.mjs';

const lk = n => cultivationTiers[n - 1];
const fail = {roll:() => .999};

test('Điểm tu vi: Luyện Khí tầng n = n, Viên Mãn 10, Trúc Cơ 1 = 11', () => {
  assert.equal(cultivationPoints(createPlayer().tier), 0);
  assert.equal(cultivationPoints(lk(3)), 3);
  assert.equal(cultivationPoints(perfectedTier), 10);
  assert.equal(cultivationPoints(foundationTier), 11);
  assert.equal(pointsLabel(10), 'Luyện Khí Viên Mãn');
  assert.equal(pointsLabel(20), 'Trúc Cơ Đại Viên Mãn');
  assert.equal(skillRank('huyen', 2).label, 'Huyền giai Trung phẩm');
  assert.ok(skillRank('dia', 1).stones > skillRank('huyen', 3).stones);
});

test('Tỷ lệ: 50% ở mốc ngộ, ±8% mỗi điểm, linh căn và ngộ tính cộng thêm, kẹp 1–95%', () => {
  const profile = manualProfile('huyen', 2, 5, 7, 9, ['kim']);
  // Chỉ cần tier, linh căn và hành trình nên dùng đối tượng thường.
  const p = {tier:lk(7), spiritRoots:undefined, journeys:{[comprehensionJourney]:{insight:{}, wit:5}}};
  assert.equal(comprehensionChance(p, profile).chance, 50);
  p.tier = lk(5);
  assert.equal(comprehensionChance(p, profile).chance, 34);
  p.spiritRoots = {awakened:true, rootIds:['kim', 'moc'], primaryId:'moc'};
  assert.equal(comprehensionChance(p, profile).chance, 44, 'linh căn phụ hợp +10');
  p.spiritRoots.primaryId = 'kim';
  assert.equal(comprehensionChance(p, profile).chance, 54, 'chủ căn hợp +20');
  p.journeys[comprehensionJourney].wit = 8;
  assert.equal(comprehensionChance(p, profile).chance, 63, 'ngộ tính 8 → +9');
  p.tier = foundationTier;
  assert.equal(comprehensionChance(p, profile).chance, 95);
  const heaven = manualProfile('thien', 1, 32, 40, 45);
  p.tier = lk(5);
  assert.equal(comprehensionChance(p, heaven).chance, 1);
  assert.equal(comprehensionChance(p, heaven).gateMet, false);
});

test('Thất bại tốn Linh thạch, được Tâm Đắc +8% cho đúng bộ đó; thành công xóa Tâm Đắc', () => {
  const p = createPlayer(lk(5), {savedSkills:{learned:['tang-phong-bo']}});
  p.skillBook.sword.award('tang-phong-bo', 15);
  const id = 'nhat-kiem-cach-the';
  grantSpiritStones(p, 200);
  const before = swordStudy(p, id).chance;
  const first = comprehendSwordSkill(p, id, fail);
  assert.equal(first.ok, true);
  assert.equal(first.success, false);
  assert.equal(getSpiritStones(p), 200 - swordStudy(p, id).cost);
  assert.equal(comprehensionInsight(p, id), 1);
  // Lần đầu thử lộ ngộ tính, nên so phần Tâm Đắc chứ không so cả tỷ lệ.
  assert.ok(swordStudy(p, id).chanceParts.some(part => part.label.startsWith('Tâm Đắc') && part.value === comprehensionRules.insight));
  assert.ok(before > 0);
  const win = comprehendSwordSkill(p, id, {roll:() => 0});
  assert.equal(win.learned, true);
  assert.equal(comprehensionInsight(p, id), 0);
  assert.equal(swordStudy(p, id).learned, true);
});

test('Không đủ Linh thạch hoặc chưa tới ngưỡng thì không được thử, không mất gì', () => {
  const p = createPlayer(lk(4), {savedSkills:{learned:['tang-phong-bo']}});
  p.skillBook.sword.award('tang-phong-bo', 15);
  const id = 'nhat-kiem-cach-the';
  assert.equal(comprehendSwordSkill(p, id).ok, false);
  p.tier = lk(5);
  const broke = comprehendSwordSkill(p, id);
  assert.equal(broke.ok, false);
  assert.match(broke.reason, /Linh thạch/);
  assert.equal(comprehensionInsight(p, id), 0);
});

test('Ngộ tính ẩn 3–8 lộ ra ở lần đầu và giữ nguyên về sau', () => {
  for (const value of [0, .5, .99]) {
    const p = createPlayer(lk(3));
    grantSpiritStones(p, 10);
    rollComprehension(p, 'x', manualProfile('hoang', 1, 1, 1, 1), {roll:() => value});
    const wit = p.journeys[comprehensionJourney].wit;
    assert.ok(wit >= 3 && wit <= 8, String(wit));
    grantSpiritStones(p, 10);
    rollComprehension(p, 'x', manualProfile('hoang', 1, 1, 1, 1), {roll:() => .3});
    assert.equal(p.journeys[comprehensionJourney].wit, wit);
  }
});

test('Tẩu hỏa chỉ khi tỷ lệ dưới 15%, chặn thử lại đúng 5 phút', () => {
  const p = createPlayer(lk(1));
  grantSpiritStones(p, 1000);
  const hard = manualProfile('huyen', 3, 1, 9, 10);
  const now = 1_000_000;
  const out = rollComprehension(p, 'hard', hard, {roll:() => .2, now});
  assert.equal(out.success, false);
  assert.equal(out.backlash, true);
  assert.equal(backlashLeft(p, now + 1000), comprehensionRules.backlashMs - 1000);
  assert.equal(rollComprehension(p, 'hard', hard, {roll:() => 0, now:now + 1000}).ok, false);
  assert.equal(rollComprehension(p, 'hard', hard, {roll:() => 0, now:now + comprehensionRules.backlashMs}).success, true);
  const easy = manualProfile('hoang', 1, 1, 1, 1);
  const safe = rollComprehension(p, 'easy', easy, {roll:() => .99, now:now + comprehensionRules.backlashMs});
  assert.equal(safe.success, false);
  assert.equal(safe.backlash, false);
});

test('Lực bất tòng tâm: 60% uy lực ở ngưỡng, 100% từ mốc phát huy đủ, tốn Chân khí tới +30%', () => {
  const profile = manualProfile('dia', 1, 10, 15, 20);
  assert.equal(skillPower(10, profile), .6);
  assert.equal(skillPower(15, profile), .8);
  assert.equal(skillPower(20, profile), 1);
  assert.equal(skillPower(30, profile), 1);
  assert.equal(Math.round(skillQiScale(10, profile) * 100), 130);
  assert.equal(skillQiScale(20, profile), 1);
});

test('Tâm Đắc và ngộ tính lưu lại, nhưng bản lưu tự khai không sửa được', () => {
  const p = createPlayer(lk(3));
  p.journeys = {[comprehensionJourney]:{insight:{'kiem-vuc':2}, wit:6}};
  const restored = restorePlayer(snapshotPlayer(p)).player;
  assert.deepEqual(restored.journeys[comprehensionJourney], {wit:6, insight:{'kiem-vuc':2}});
  const old = snapshotPlayer(p);
  const claim = snapshotPlayer(p);
  claim.journeys = {...claim.journeys, [comprehensionJourney]:{insight:{'kiem-vuc':50}, wit:10}};
  const {progress} = guardProgress(old, claim, 17);
  assert.deepEqual(progress.journeys[comprehensionJourney], old.journeys[comprehensionJourney]);
});

test('Chỉ chiêu ngộ sớm mới bị Lực bất tòng tâm; chiêu học từ trước giữ đủ uy lực', () => {
  const id = 'nhat-kiem-cach-the';
  const skill = getSkillCatalog('kiem-tu').find(item => item.id === id);
  const legacy = createPlayer(lk(5), {savedSkills:{learned:[id]}});
  assert.equal(swordSkillPower(5, id, comprehensionEarly(legacy)), 1);
  assert.equal(swordStudy(legacy, id).power, 1);
  assert.equal(swordQiCost(legacy, skill), skill.qiCost);
  const p = createPlayer(lk(5), {savedSkills:{learned:['tang-phong-bo']}});
  p.skillBook.sword.award('tang-phong-bo', 15);
  grantSpiritStones(p, 100);
  assert.equal(comprehendSwordSkill(p, id, {roll:() => 0}).learned, true);
  assert.deepEqual(comprehensionEarly(p), [id]);
  assert.equal(swordSkillPower(5, id, comprehensionEarly(p)), .6);
  assert.ok(swordQiCost(p, skill) > skill.qiCost);
  assert.equal(swordSkillPower(9, id, comprehensionEarly(p)), 1, 'tới mốc phát huy đủ thì hết phạt');
  const restored = restorePlayer(snapshotPlayer(p)).player;
  assert.deepEqual(comprehensionEarly(restored), [id]);
});
