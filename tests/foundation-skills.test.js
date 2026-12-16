import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createPlayer} from '../src/characters/player.js';
import {snapshotPlayer, restorePlayer} from '../src/characters/player-save.js';
import {cultivationTiers} from '../src/characters/cultivation-tiers.js';
import {dashStaminaCost} from '../src/skills/combat-stats.js';
import {
  absorbFoundationShield, castFoundationEffect, clearFoundation, foundationDashCost, foundationMeditationScale,
  foundationSkills, foundationSnapshot, foundationStats, foundationSwift, foundationValues, interruptFoundationHeal,
  isFoundationAction, tickFoundation
} from '../src/skills/foundation-skills.js';
import {availableSwordStudies, comprehendSwordSkill, learnSwordSkill, swordMastery, swordQiCost, swordStudy} from '../src/skills/sword-study.js';
import {grantSpiritStones} from '../src/characters/currency.js';
import {guardProgress} from '../scripts/progress-guard.mjs';

const tier = level => cultivationTiers[level - 1];
// Căn Cơ cũng qua Tham Ngộ. Cấp Linh thạch rồi gieo 0 để chắc thành.
const comprehend = (p, id) => (grantSpiritStones(p, 100), comprehendSwordSkill(p, id, {roll:() => 0}).learned === true);

test('Căn Cơ có 5 thụ động không chiếm ô và 3 thuật chủ động dùng ô võ kỹ', () => {
  assert.equal(foundationSkills.length, 8);
  assert.equal(foundationSkills.filter(skill => skill.kind === 'foundation').length, 5);
  const arts = foundationSkills.filter(skill => skill.kind === 'active');
  assert.deepEqual(arts.map(skill => skill.action), ['can-co-shield', 'can-co-heal', 'can-co-scan']);
  assert.ok(arts.every(skill => isFoundationAction(skill.action)));
  const p = createPlayer(tier(3));
  assert.ok(comprehend(p, 'khinh-than-thuat'));
  assert.equal(p.skillBook.assign(2, 'khinh-than-thuat'), false);
  assert.ok(comprehend(p, 'hoi-xuan-thuat'));
  assert.equal(p.skillBook.assign(2, 'hoi-xuan-thuat'), true);
  assert.equal(p.skillBook.skillAt(2).id, 'hoi-xuan-thuat');
});

test('Điều kiện học theo cảnh giới và bài học, không có thông thạo hay giảm phí', () => {
  const mortal = createPlayer();
  assert.equal(swordStudy(mortal, 'khinh-than-thuat').canComprehend, false);
  assert.equal(learnSwordSkill(createPlayer(tier(2)), 'khinh-than-thuat'), false, 'Căn Cơ không học thẳng');
  const p = createPlayer(tier(2));
  assert.equal(swordStudy(p, 'khinh-than-thuat').canComprehend, true);
  assert.ok(swordStudy(p, 'khinh-than-thuat').chance > 75, 'thuật nhập môn dễ ngộ');
  assert.equal(swordStudy(p, 'hoi-xuan-thuat').canComprehend, false);
  assert.equal(swordStudy(p, 'linh-khi-ho-thuan').canComprehend, false);
  p.journeys = {'chuong-1':{flags:['lesson-sword']}};
  assert.equal(swordStudy(p, 'linh-khi-ho-thuan').canComprehend, true);
  assert.ok(availableSwordStudies(p).includes('Linh Khí Hộ Thuẫn'));
  assert.ok(comprehend(p, 'linh-khi-ho-thuan'));
  assert.equal(swordMastery(p, 'linh-khi-ho-thuan'), undefined);
  const shield = foundationSkills.find(skill => skill.id === 'linh-khi-ho-thuan');
  p.skillBook.sword.award('linh-khi-ho-thuan', 300);
  assert.equal(swordQiCost(p, shield), shield.qiCost);
});

test('Cố Bản Bồi Nguyên tăng Máu tối đa ở cả nhân vật và hồ sơ máy chủ đọc lại', () => {
  const p = createPlayer(tier(4));
  const before = p.stats.maxHp;
  assert.equal(p.stats, p.stats);
  assert.ok(comprehend(p, 'co-ban-boi-nguyen'));
  assert.equal(p.stats.maxHp, Math.round(before * (1 + foundationValues.vitality)));
  const restored = restorePlayer(snapshotPlayer(p)).player;
  assert.equal(restored.stats.maxHp, p.stats.maxHp);
  assert.equal(foundationStats({maxHp:100}, []).maxHp, 100);
});

test('Truy Phong Bộ, Điều Tức Pháp và Khinh Thân Thuật chỉ có tác dụng khi đã học', () => {
  const p = createPlayer(tier(3));
  assert.equal(foundationDashCost(p, dashStaminaCost), dashStaminaCost);
  assert.equal(foundationMeditationScale(p), 1);
  assert.ok(comprehend(p, 'dieu-tuc-phap'));
  assert.equal(foundationMeditationScale(p), 1.2);
  p.journeys = {'chuong-1':{flags:['lesson-dash']}};
  assert.ok(comprehend(p, 'truy-phong-bo'));
  assert.equal(foundationDashCost(p, dashStaminaCost), 18);
  const server = {learnedSkills:['khinh-than-thuat']};
  assert.equal(foundationSwift(server, 1000, 5999), false);
  assert.equal(foundationSwift(server, 1000, 6000), true);
  assert.equal(foundationSwift({learnedSkills:[]}, 0, 1e9), false);
});

test('Linh Khí Hộ Thuẫn đỡ sát thương rồi tan, hết giờ cũng tan', () => {
  const state = {};
  assert.ok(castFoundationEffect(state, 'linh-khi-ho-thuan', 1000, 0));
  assert.deepEqual(foundationSnapshot(state, 0), {ccs:80, cch:undefined});
  assert.equal(absorbFoundationShield(state, 50, 100), 0);
  assert.equal(absorbFoundationShield(state, 50, 200), 20);
  assert.equal(state.foundation.shield, undefined);
  castFoundationEffect(state, 'linh-khi-ho-thuan', 1000, 0);
  assert.equal(absorbFoundationShield(state, 50, foundationValues.shieldMs), 50);
  tickFoundation(state, foundationValues.shieldMs);
  assert.equal(state.foundation.shield, undefined);
});

test('Hồi Xuân Thuật hồi đều 12% trong 4 giây và bị ngắt khi trúng đòn', () => {
  const state = {};
  castFoundationEffect(state, 'hoi-xuan-thuat', 1000, 0);
  assert.equal(Math.round(tickFoundation(state, 1000)), 30);
  assert.equal(Math.round(tickFoundation(state, 9000)), 90);
  assert.equal(state.foundation.heal, undefined);
  castFoundationEffect(state, 'hoi-xuan-thuat', 1000, 0);
  tickFoundation(state, 1000);
  interruptFoundationHeal(state);
  assert.equal(tickFoundation(state, 4000), 0);
  castFoundationEffect(state, 'hoi-xuan-thuat', 1000, 0);
  clearFoundation(state);
  assert.equal(tickFoundation(state, 4000), 0);
  assert.equal(castFoundationEffect(state, 'than-thuc-tao-quet', 1000, 0), false);
});

test('Máy chủ chỉ nhận Căn Cơ ngộ được qua máy chủ, bỏ Căn Cơ khai gian', () => {
  const p = createPlayer(tier(2));
  const fresh = snapshotPlayer(p);
  // Máy chủ gieo Tham Ngộ và ghi vào bản lưu gốc; người chơi chỉ gán ô.
  assert.ok(comprehend(p, 'khinh-than-thuat'));
  assert.ok(comprehend(p, 'than-thuc-tao-quet'));
  const old = snapshotPlayer(p);
  p.skillBook.assign(2, 'than-thuc-tao-quet');
  const {progress, notes} = guardProgress(old, snapshotPlayer(p), 17);
  assert.deepEqual(notes, []);
  assert.deepEqual(progress.skills.learned, ['kiem-khi', 'khinh-than-thuat', 'than-thuc-tao-quet']);
  assert.equal(progress.skills.slots[1], 'than-thuc-tao-quet');
  const claimed = guardProgress(fresh, snapshotPlayer(p), 17);
  assert.ok(claimed.notes.includes('ky-nang:khinh-than-thuat'), 'tự khai đã ngộ thì bị gạt');
  const cheat = snapshotPlayer(p);
  cheat.skills = {...cheat.skills, learned:[...cheat.skills.learned, 'co-ban-boi-nguyen']};
  const guarded = guardProgress(old, cheat, 17);
  assert.ok(guarded.notes.includes('ky-nang:co-ban-boi-nguyen'));
  assert.ok(!guarded.progress.skills.learned.includes('co-ban-boi-nguyen'));
});
