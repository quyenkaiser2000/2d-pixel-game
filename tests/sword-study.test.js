import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createPlayer} from '../src/characters/player.js';
import {restorePlayer, snapshotPlayer} from '../src/characters/player-save.js';
import {cultivationTiers, foundationTier} from '../src/characters/cultivation-tiers.js';
import {getSkillCatalog} from '../src/skills/skill-catalog.js';
import {trainingDay} from '../src/skills/sword-archive.js';
import {applySwordImpact, attachSwordProofs, recordSwordHit, takeSwordUpdate} from '../src/skills/sword-practice.js';
import {comprehendSwordSkill, learnSwordSkill, swordMastery, swordPassives, swordStudy, swordStudyOrder} from '../src/skills/sword-study.js';
import {grantSpiritStones} from '../src/characters/currency.js';
import {guardProgress} from '../scripts/progress-guard.mjs';
import {creditSwordHit} from '../scripts/sword-ledger.mjs';

const basic = 'kiem-khi', passive = 'dan-khi-quy-kiem', lunge = 'tang-phong-bo';
const account = 17;
const sure = {roll:() => 0};
// Tham Ngộ chắc chắn thành: cấp Linh thạch rồi gieo 0.
const comprehend = (p, id) => (grantSpiritStones(p, 500), comprehendSwordSkill(p, id, sure).learned === true);

test('Bài nhập môn mở đúng bí kíp, vẫn cần xác nhận học một lần', () => {
  const p = createPlayer();
  assert.equal(learnSwordSkill(p, passive), false);
  assert.equal(learnSwordSkill(p, 'vo-danh'), false);
  p.journeys = {'chuong-1':{flags:['lesson-sword']}};
  assert.equal(swordStudy(p, passive).canLearn, true);
  assert.equal(p.skillBook.sword.hasLearned(passive), false);
  assert.equal(learnSwordSkill(p, passive), true);
  assert.equal(learnSwordSkill(p, passive), false);
  assert.equal(learnSwordSkill(p, lunge), false);
  p.journeys['chuong-1'].flags.push('lesson-dash');
  assert.equal(learnSwordSkill(p, lunge), true);
  assert.equal(p.skillBook.skillAt(2), null);
  assert.equal(p.skillBook.assign(2, lunge), true);
});

test('Có đủ đường luyện cho 27 võ kỹ, 15 tâm pháp và 8 kỹ năng Căn Cơ, kể cả nhân vật bỏ qua nhiệm vụ', () => {
  const player = createPlayer(foundationTier);
  const active = getSkillCatalog('kiem-tu');
  assert.equal(active.filter(skill => skill.path !== 'can-co').length, 27);
  assert.equal(active.filter(skill => skill.path === 'can-co').length, 8);
  assert.equal(swordPassives.length, 15);
  assert.deepEqual(new Set(swordStudyOrder), new Set([...active,...swordPassives].map(s => s.id)));
  // Năm võ kỹ Trúc Cơ cần Tàn Quyển và tu vi cao hơn, mọi bí kíp khác học đủ ngay ở Trúc Cơ tầng 1.
  const foundation = new Set(active.filter(skill => skill.dao === null).map(skill => skill.id));
  assert.equal(foundation.size, 5);
  for (const id of swordStudyOrder.filter(id => !foundation.has(id))) {
    // Kiếm Vực là tuyệt học, chỉ nhận qua truyền thừa.
    if (id === 'kiem-vuc') {
      assert.equal(comprehend(player, id), false);
      player.skillBook.learn(id, player.tier);
    } else if (id !== basic) assert.equal(comprehend(player, id), true, id);
    if (player.skillBook.hasLearned(id)) player.skillBook.sword.award(id, 60);
  }
  for (const id of foundation) assert.equal(comprehend(player, id), false, id);
  player.tier = cultivationTiers.find(tier => tier.id === 'truc-co-9');
  for (const id of ['tan-quyen-tang-kiem','tan-quyen-loi-tran','tan-quyen-tho-cuong']) player.equipment.materials[id] = 10;
  for (const id of foundation) assert.equal(comprehend(player, id), true, id);
  assert.equal(player.skillBook.snapshot().learned.length, 35);
  assert.equal(player.skillBook.sword.snapshot().learned.length, 15);
  assert.equal(learnSwordSkill(createPlayer(undefined, {character:{classId:'the-tu'}}), passive), false);
});

test('Tàng Vân Các yêu cầu đã hoàn thành việc, không chỉ nhận việc, và đủ tu vi', () => {
  const id = 'linh-kiem-ho-than';
  const p = createPlayer(cultivationTiers[0]);
  p.journeys = {'chuong-1':{work:['accepted/library-errand/1']}};
  assert.deepEqual(swordStudy(p,id).requirements.map(r => r.met), [false,false]);
  p.journeys['chuong-1'].work.push('library-errand/1');
  assert.equal(learnSwordSkill(p, id), false, 'bí kíp không phải nhập môn không học thẳng được');
  assert.equal(comprehend(p, id), false, 'chưa tới ngưỡng tham ngộ');
  p.tier = cultivationTiers[2];
  assert.equal(swordStudy(p, id).canComprehend, true);
  assert.equal(comprehend(p, id), true);
});

test('Học và luyện trong chế độ thử linh căn không thay đổi hồ sơ thật', () => {
  const p = createPlayer();
  const old = p.skillProgress;
  p.setTestSpiritRoots(p.spiritRoots);
  p.skillBook.sword.award(basic, 5);
  assert.ok(learnSwordSkill(p, passive));
  assert.ok(learnSwordSkill(p, lunge));
  assert.deepEqual(p.skillProgress, old);
  p.setTestSpiritRoots();
  assert.equal(p.skillBook.sword.xp(basic), 0);
});

test('Một lần dùng nhiều nhịp có thể trúng tâm muộn, chỉ thêm một điểm và một lần nội tại', () => {
  const skill = 'thien-kiem-tram', focus = 'kiem-tam';
  const p = createPlayer(undefined, {savedSkills:{learned:[skill], sword:{mastery:{[skill]:14}, learned:[focus], passives:[focus]}}});
  const hero = {player:p, hp:80, qi:0, stamina:0};
  const cast = {};
  recordSwordHit(hero,skill,cast,{targetKey:'a',training:true});
  recordSwordHit(hero,skill,cast,{targetKey:'b',training:true,precision:true});
  recordSwordHit(hero,skill,cast,{targetKey:'c',training:true,precision:true});
  assert.equal(swordMastery(p, skill).xp, 16);
  assert.deepEqual(takeSwordUpdate(p).notices, ['Thiên Kiếm Trảm · Tiểu thành','Kiếm Tâm']);
  assert.equal(takeSwordUpdate(p), undefined);
  assert.equal(hero.qi, 6);
  assert.equal(hero.stamina, 0);
  recordSwordHit(hero,skill,{}, {targetKey:'a',precision:true});
  assert.equal(hero.qi, 6);
  assert.equal(hero.stamina, 1);
});

test('Kiểm tra cả chuỗi học, luyện chiêu mới và đổi bộ giữa hai lần lưu', () => {
  const p = createPlayer();
  const old = snapshotPlayer(p);
  p.skillBook.sword.award(basic, 5, true);
  assert.ok(learnSwordSkill(p, lunge));
  p.skillBook.assign(2, lunge);
  p.skillBook.sword.award(lunge, 5, true);
  // Chiêu Tham Ngộ do máy chủ ghi vào bản lưu gốc; bản lưu tự khai thì bị gạt.
  const forged = snapshotPlayer(p);
  assert.ok(comprehend(p, 'dap-tuyet'));
  const claimed = snapshotPlayer(p);
  claimed.currency = forged.currency;
  assert.ok(!guardProgress(forged, claimed, account).progress.skills.sword.learned.includes('dap-tuyet'));
  p.skillBook.sword.assignPassive(1,'dap-tuyet');
  p.skillBook.sword.switchPreset(2);
  p.skillBook.assign(3, lunge);
  const base = {...old, skills:{...old.skills, sword:{...old.skills.sword, learned:['dap-tuyet']}}};
  const {progress,notes} = guardProgress(base, snapshotPlayer(p), account);
  assert.deepEqual(notes, []);
  assert.deepEqual(progress.skills, p.skillProgress);
  const restored = restorePlayer(progress).player;
  restored.skillBook.sword.switchPreset(0);
  assert.equal(restored.skillBook.skillAt(2).id, lunge);
});

test('Máy chủ không nhận cảnh giới giả, XP thiếu bằng chứng, Hộ Thể đánh cọc hay ô bí kíp bị khóa', () => {
  const old = snapshotPlayer(createPlayer(undefined, {savedSkills:{learned:['kiem-khi-ho-the']}}));
  const id = 'thien-kiem-liet-dia';
  const sword = {
    mastery:{[basic]:400,[id]:300,'kiem-khi-ho-the':40}, confirmed:{[basic]:300},
    training:{day:trainingDay(),points:400}, learned:['kiem-tam'], passives:['kiem-tam'],
    presets:[null,{slots:[null,id],passives:['kiem-tam']}]
  };
  const claim = {...old,tier:foundationTier.id, skills:{learned:[basic,id],slots:[null,id],sword}};
  const {progress,notes} = guardProgress(old, claim, account);
  assert.ok(notes.length);
  assert.deepEqual(progress.skills.learned,[basic,'kiem-khi-ho-the']);
  assert.equal(progress.skills.slots[1], null);
  assert.deepEqual(progress.skills.sword.mastery, {[basic]:30});
  assert.equal(progress.skills.sword.confirmed, undefined);
  assert.equal(progress.skills.sword.passives[0], null);
  assert.equal(progress.skills.sword.presets[1].slots[1], null);
  assert.equal(progress.skills.sword.presets[1].passives[0], null);
  claim.skills.sword.training.day = '2099-01-01';
  assert.equal(guardProgress(progress,claim,account).progress.skills.sword.mastery[basic],30);
});

test('Xen kẽ điểm cọc và thực chiến, mỗi xác nhận chỉ có giá trị một lần cho đúng chiêu', () => {
  const p = createPlayer();
  const old = snapshotPlayer(p);
  const server = {accountId:account};
  const hero = {player:p, hp:50, stamina:0, qi:0};
  const cast = {};
  const event = creditSwordHit(server, basic, cast, {targetKey:'wolf', finisher:true});
  assert.equal(creditSwordHit(server,basic,cast,{targetKey:'wolf',finisher:true}),undefined);
  recordSwordHit(hero,basic,{}, {targetKey:'post:1',training:true});
  applySwordImpact(hero,event);
  assert.ok(learnSwordSkill(p,lunge));
  const claim = snapshotPlayer(p);
  attachSwordProofs(p,claim);
  const saved = guardProgress(old, claim, account).progress;
  assert.deepEqual(saved.skills,p.skillProgress);
  assert.equal(saved.skills.sword.mastery[basic],5);
  assert.equal(saved.skills.sword.confirmed[basic],4);
  claim.skills.sword.mastery = {[basic]:9,[lunge]:4};
  claim.skills.proofs[lunge] = event.proof;
  assert.deepEqual(guardProgress(saved,claim,account).progress.skills,saved.skills);
});
