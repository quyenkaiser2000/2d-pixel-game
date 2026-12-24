import assert from 'node:assert/strict';
import test from 'node:test';
import {alchemistTrial, promoteAlchemist, alchemistProfile, alchemistRanks, brewMessage, brewOdds, brewPill, pillCount, pillGrades, recipeMastery,
  fieldBrewChance, getPillRecipe, pillRecipes, restoreAlchemy, successCap, takePills} from '../src/characters/alchemy.js';
import {advanceFromPractice, foundationChance, practiceAdvancePlan} from '../src/characters/intro-cultivation.js';
import {restorePlayer, snapshotPlayer} from '../src/characters/player-save.js';
import {applyPlayAction} from '../scripts/play-session.mjs';
import {grantGifts} from '../scripts/loot-store.mjs';
import {lootSources, rollLoot} from '../src/characters/loot-catalog.js';
import {equipmentMaterials} from '../src/characters/equipment.js';
import {fieldSupplies} from '../src/characters/field-supplies.js';

function qiPlayer(tier='luyen-khi-1', alchemy) {
  return restorePlayer({tier, spiritRoots:{awakened:true, rootIds:['kim']}, journeys:{realm:{kept:[]}},
    cultivation:{initiation:{learned:true, element:'kim', rootProgress:{kim:1}, alchemy}}}).player;
}
const sequence = (...values) => { let index = 0; return () => values[index++ % values.length]; };

test('Bản lưu cũ giữ nguyên nguyên liệu và đan, viên cũ tính là Hạ phẩm', () => {
  const old = {materials:{herb:7, core:3, frost:2}, pills:{'so-ky':4, 'ho-mach':1}, lastHarvest:99, introBrewed:true};
  const alchemy = restoreAlchemy(old);
  assert.deepEqual(alchemy.materials, {herb:7, core:3, frost:2, 'tuyet-lien':0, 'bang-tam':0, 'tru-dam':0, 'loi-tuy':0,
    'tinh-kim':0, 'tinh-moc':0, 'tinh-thuy':0, 'tinh-hoa':0, 'tinh-tho':0});
  assert.equal(alchemy.pills['so-ky'], 4);
  assert.equal(alchemy.introBrewed, true);
  assert.deepEqual(alchemy.master, {xp:0, recipes:{}});
  const player = qiPlayer('luyen-khi-1', old);
  assert.deepEqual(pillGrades(player, 'so-ky'), {ha:4, trung:0, thuong:0, cuc:0});
  // Qua một vòng lưu và tải lại, không mất gì.
  const again = restorePlayer(JSON.parse(JSON.stringify(snapshotPlayer(player)))).player;
  assert.deepEqual(again.cultivation.initiation.alchemy.materials, alchemy.materials);
  assert.equal(pillCount(again, 'so-ky'), 4);
});

test('Lò thành, nổ hũ, phẩm chất và thất bại thu hồi một nửa nguyên liệu', () => {
  const player = qiPlayer('luyen-khi-1', {materials:{herb:30, core:10, 'tuyet-lien':10}});
  const {materials} = player.cultivation.initiation.alchemy;
  // Thất bại: 3 Linh thảo trả 1, Yêu đan và Tuyết Liên Tử mất hết.
  const failed = brewPill(player, 'so-ky', () => .99);
  assert.equal(failed.success, false);
  assert.deepEqual(failed.refund, {herb:1});
  assert.deepEqual([materials.herb, materials.core, materials['tuyet-lien']], [28, 9, 9]);
  assert.equal(pillCount(player, 'so-ky'), 0);
  assert.equal(failed.xp, 3);
  assert.match(brewMessage(failed), /thất bại, thu hồi được 1 Linh thảo/);
  // Thành, không nổ hũ, Hạ phẩm.
  const plain = brewPill(player, 'so-ky', () => .5);
  assert.deepEqual([plain.success, plain.burst, plain.count, plain.quality], [true, false, 1, 'ha']);
  // Nổ hũ, Thượng phẩm: roll thành .1, nổ .01, thêm viên thứ ba .99 (Đan Đồng không có), phẩm .02.
  const burst = brewPill(player, 'so-ky', sequence(.1, .01, .99, .02));
  assert.deepEqual([burst.burst, burst.count, burst.quality], [true, 2, 'thuong']);
  assert.match(brewMessage(burst), /Nổ hũ! Thu được 2 viên .*Thượng phẩm.*Dư lực: tầng mới có sẵn 8% Tu vi/);
  assert.equal(pillCount(player, 'so-ky'), 3);
  assert.deepEqual(pillGrades(player, 'so-ky'), {ha:1, trung:0, thuong:2, cuc:0});
  assert.equal(recipeMastery(player, 'so-ky').brews, 3);
  assert.equal(alchemistProfile(player).xp, 3 + 6 + 9);
});

test('Nhập Môn Đan của bài nhập môn luôn thành và không nổ hũ', () => {
  const {player} = restorePlayer({tier:'pham-nhan', spiritRoots:{awakened:true, rootIds:['kim']},
    cultivation:{initiation:{learned:true, element:'kim', alchemy:{materials:{herb:1}, lastHarvest:5}}}});
  const result = brewPill(player, 'nhap-mon', () => 0);
  assert.deepEqual([result.success, result.count, result.burst], [true, 1, false]);
  assert.equal(player.cultivation.initiation.alchemy.introBrewed, true);
  assert.equal(brewOdds(player, 'nhap-mon').success, 1);
});

test('Tay nghề cao nhất vẫn có lúc hỏng: đan thường tối đa 90%, đan đột phá và đan Trúc Cơ tối đa 80%', () => {
  const best = qiPlayer('luyen-khi-9', {master:{xp:1800, recipes:Object.fromEntries(pillRecipes.map(({id}) => [id, 70])), arts:{fire:3}, school:'healer'},
    orders:{buff:'focus', grade:'cuc'}, furnaces:{levels:{bronze:5}, active:'bronze'}});
  for (const item of pillRecipes.filter(({tutorial}) => !tutorial)) {
    const {success} = brewOdds(best, item.id);
    assert.ok(success <= successCap(item) && successCap(item) <= .9, item.name);
  }
  assert.deepEqual(['so-ky', 'truc-co', 'ket-nguyen', 'canh-kim'].map(id => brewOdds(best, id).success), [.9, .8, .8, .8]);
  // Đan và tán mang theo người cũng vậy, chỉ bùa, hương và đèn là ghép vật liệu nên luôn thành.
  assert.deepEqual(fieldSupplies.filter(({chance}) => !chance).map(({id}) => id),
    ['don-hanh-phu', 'hoi-tong-phu', 'linh-hoa-dang', 'khinh-hanh-phu', 'tu-linh-huong', 'dan-yeu-huong']);
  for (const item of fieldSupplies) if (item.chance) assert.ok(fieldBrewChance(best, item) <= .9 && fieldBrewChance(qiPlayer(), item) === item.chance, item.name);
});

test('Phẩm cấp Luyện Đan Sư và thành thạo tăng tỷ lệ thành, nổ hũ và phẩm chất', () => {
  const novice = qiPlayer();
  const master = qiPlayer('luyen-khi-1', {master:{xp:alchemistRanks[4].xp, recipes:{'truc-co':40}}});
  assert.equal(alchemistProfile(master).label, 'Tứ phẩm Đan Sư');
  assert.equal(recipeMastery(master, 'truc-co').label, 'Tinh thông');
  const low = brewOdds(novice, 'truc-co'), high = brewOdds(master, 'truc-co');
  assert.equal(low.success, .5);
  assert.ok(high.success > low.success + .15 && high.success <= successCap(getPillRecipe('truc-co')));
  assert.ok(high.burst > low.burst);
  assert.ok(high.quality.cuc > 0 && low.quality.cuc === 0);
  for (const odds of [low, high]) {
    assert.ok(Math.abs(Object.values(odds.quality).reduce((a, b) => a + b, 0) - 1) < 1e-9);
  }
  // Từ Tam phẩm, nổ hũ có thể ra viên thứ ba.
  master.cultivation.initiation.alchemy.materials = {herb:8, core:4, frost:3, 'tuyet-lien':2, 'tru-dam':2};
  master.tier = restorePlayer({tier:'luyen-khi-vien-man', spiritRoots:{awakened:true, rootIds:['kim']}}).player.tier;
  const triple = brewPill(master, 'truc-co', sequence(.1, .01, .01, .001));
  assert.deepEqual([triple.count, triple.quality], [3, 'cuc']);
  assert.equal(master.cultivation.breakthroughPills, 3);
});

test('Đan tốt dùng trước và mang hiệu ứng kèm khi lên tầng hoặc đột phá', () => {
  const player = qiPlayer('luyen-khi-1', {pills:{'so-ky':3}, graded:{'so-ky':{cuc:2}}});
  const hero = {player, hp:100, qi:60, stamina:100};
  const plan = practiceAdvancePlan(player);
  assert.equal(plan.cost, 2);
  assert.equal(advanceFromPractice(hero, true), 'advanced');
  // Hai viên Cực phẩm: tầng 2 bắt đầu với 15% Tu vi.
  assert.equal(player.cultivation.initiation.rootProgress.kim, .15);
  assert.equal(player.cultivation.progress, .15);
  assert.deepEqual(pillGrades(player, 'so-ky'), {ha:1, trung:0, thuong:0, cuc:0});

  const ready = qiPlayer('luyen-khi-vien-man', {pills:{'ho-mach':1}, graded:{'truc-co':{thuong:1}, 'ho-mach':{cuc:1}}});
  ready.cultivation.breakthroughPills = 1;
  const plain = foundationChance(ready);
  assert.equal(plain.pill, .06);
  assert.equal(foundationChance(ready, {protect:true}).guard, .04);
  assert.ok(Math.abs(foundationChance(ready, {protect:true}).total - (plain.total + .04)) < 1e-9);
  assert.deepEqual(takePills(ready, 'truc-co', 1), ['thuong']);
  assert.deepEqual(pillGrades(ready, 'truc-co'), {ha:1, trung:0, thuong:0, cuc:0});
});

test('Máy chủ luyện đan bằng số ngẫu nhiên của máy chủ và trả lời kết quả lò', () => {
  const progress = snapshotPlayer(qiPlayer('luyen-khi-1', {materials:{herb:6, core:2, 'tuyet-lien':2}}));
  let state, saved = {progress:{...progress, location:{map:'tieu-vu', x:640, y:450}}};
  const play = (action, now, details, roll) => {
    const result = applyPlayAction(state, saved, {action, now, tab:'tab', hash:'hash', details, roll});
    state = result.state;
    if (result.progress) saved = {progress:result.progress};
    return result.view;
  };
  play('claim', 1000);
  const failed = play('brew', 1001, {recipe:'so-ky'}, () => .99);
  assert.equal(failed.changed, true);
  assert.equal(failed.brew.success, false);
  assert.match(failed.reason, /thất bại/);
  assert.equal(failed.alchemy.materials.herb, 4);
  const burst = play('brew', 1002, {recipe:'so-ky'}, sequence(.1, .01, .99, .5));
  assert.equal(burst.brew.count, 2);
  assert.equal(burst.alchemy.pills['so-ky'], 2);
  assert.match(burst.reason, /Nổ hũ/);
  assert.equal(restorePlayer(saved.progress).player.cultivation.initiation.alchemy.master.xp, 3 + 9);
});

test('Nguyên liệu luyện đan mới rơi vào kho Đan Phòng, vật liệu quái mới vào túi', () => {
  const player = qiPlayer();
  const known = new Set(equipmentMaterials.map(({id}) => id));
  for (const id of ['bach-vi-thu', 'bang-tam', 'han-son-tru']) {
    const gifts = rollLoot(lootSources[id], () => .1);
    assert.ok(gifts.length >= 2, id);
    for (const gift of gifts) assert.ok(gift.id.startsWith('alchemy:') || known.has(gift.id), gift.id);
    grantGifts(player, gifts);
  }
  const {materials} = player.cultivation.initiation.alchemy;
  assert.deepEqual([materials['tuyet-lien'], materials['bang-tam'], materials['tru-dam']], [1, 1, 1]);
  assert.deepEqual(['tuyet-vi-mao', 'bang-tam-ti', 'han-tru-bi'].map(id => player.equipment.materials[id]), [1, 1, 1]);
});

test('Đan Đồng đủ kinh nghiệm vẫn phải tự luyện, khảo hạch đúng một lần và giữ kinh nghiệm',()=>{
  const p=qiPlayer('luyen-khi-1',{master:{xp:39,recipes:{}},materials:{herb:8,core:2,'tuyet-lien':2},pills:{'so-ky':5}});
  brewPill(p,'nhap-mon');
  assert.equal(brewPill(p,'nhap-mon').xp,0);
  assert.equal(alchemistProfile(p).grade,0);
  assert.equal(alchemistTrial(p).ready,false);
  brewPill(p,'so-ky',()=>.99);
  assert.equal(promoteAlchemist(p,1),false);
  brewPill(p,'so-ky',sequence(.1,.9,.95));
  assert.equal(alchemistTrial(p).ready,true);
  const xp=alchemistProfile(p).xp;
  assert.equal(promoteAlchemist(p,2),false);
  assert.equal(promoteAlchemist(p,1),'Nhất phẩm Đan Sư');
  assert.equal(promoteAlchemist(p,1),false);
  const saved=restorePlayer(snapshotPlayer(p)).player;
  assert.equal(alchemistProfile(saved).grade,1);
  assert.equal(alchemistProfile(saved).xp,xp);
  assert.equal(recipeMastery(saved,'so-ky').best,'ha');
});

test('Hồ sơ cũ giữ phẩm cấp, khảo hạch Tam phẩm cần hai công thức khác nhau và giữ thành tích tốt nhất',()=>{
  const p=qiPlayer('luyen-khi-1',{master:{xp:398,recipes:{'so-ky':20}},materials:{herb:15,core:6,'tuyet-lien':3,'bang-tam':2,frost:1}});
  assert.equal(alchemistProfile(p).grade,2);
  brewPill(p,'so-ky',sequence(.1,.9,.01));
  brewPill(p,'so-ky',sequence(.1,.9,.95));
  assert.equal(recipeMastery(p,'so-ky').best,'thuong');
  assert.equal(alchemistTrial(p).passed.length,1);
  assert.equal(promoteAlchemist(p,3),false);
  brewPill(p,'trung-ky',sequence(.1,.9,.2));
  assert.equal(alchemistTrial(p).ready,true);
  const progress=snapshotPlayer(p);
  progress.location={map:'tieu-vu',x:640,y:450};
  const saved={progress};
  const play=(state,now,count)=>applyPlayAction(state,saved,{action:state?'alchemist-exam':'claim',now,tab:'t',hash:'h',details:{count}});
  const claim=play(null,1000);
  assert.equal(play(claim.state,1001,4).view.changed,false);
  const exam=play(claim.state,1002,3);
  assert.equal(exam.view.changed,true);
  saved.progress=exam.progress;
  assert.equal(play(exam.state,1003,3).view.changed,false);
  assert.equal(alchemistProfile(restorePlayer(saved.progress).player).grade,3);
});

test('Ngũ phẩm cũ không cần khảo hạch lại',()=>{
  const p=qiPlayer('luyen-khi-1',{master:{xp:1900,recipes:{}}});
  assert.equal(alchemistTrial(p),null);
  assert.equal(promoteAlchemist(p,6),false);
});
