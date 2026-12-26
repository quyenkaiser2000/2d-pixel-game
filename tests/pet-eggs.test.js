import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import test from 'node:test';
import {managePet} from '../scripts/linh-thu.mjs';
import {applyLoot} from '../scripts/loot-store.mjs';
import {createCraneCapture} from '../scripts/crane-capture.mjs';
import {guardProgress} from '../scripts/progress-guard.mjs';
import {cultivationTiers} from '../src/characters/cultivation-tiers.js';
import {equipmentMaterials} from '../src/characters/equipment.js';
import {baseGrade,grades,petStats,topGrade} from '../src/characters/linh-thu.js';
import {lootSources,rollLoot} from '../src/characters/loot-catalog.js';
import {marketItem} from '../src/characters/market.js';
import {groundBranches,mountStableSlots} from '../src/characters/mount-stable.js';
import {eggPotential,petEggs,petStone,potentialGain,rollPet,validPet} from '../src/characters/pet-eggs.js';
import {createPlayer} from '../src/characters/player.js';
import {restorePlayer,snapshotPlayer} from '../src/characters/player-save.js';
import {dungeonDrops,dungeons} from '../src/maps/dungeons.js';
import {chapterOneKey,chapterOneView,featureUnlocked,mainPath,recordChapterOne,recordFeatureControl,recordPetFoodKill,
  restoreChapterOne} from '../src/quests/chapter-one.js';
import {materialIconUrl} from '../src/ui/loot-icons.js';
import {winGifts} from '../src/ui/tran-uyen.js';

const live={mounted:false,map:'khe-truc'};
const profile={trait:2,potential:[500,500,500,500]};
// Chạy một thao tác kho đồ của máy chủ trên bản lưu, không cần cơ sở dữ liệu.
function serve(player,command) {
  const steps=applyLoot(7,{revision:0,progress:snapshotPlayer(player)},{revision:0,live,...command},100);
  let step=steps.next();
  while (!step.done) step=steps.next([]);
  return {...step.value,player:step.value.progress && restorePlayer(step.value.progress).player};
}

test('Phẩm từng loài: Hạc thấp nhất, Lộc thứ hai, Hổ và Côn ngang nhau, mỗi con chỉ lên thêm hai phẩm',()=>{
  const range=kind=>[grades[baseGrade[kind]],grades[topGrade(kind)]];
  assert.deepEqual(['crane','deer','tiger','kun'].map(range),[['Phàm','Huyền'],['Linh','Địa'],['Huyền','Thiên'],['Huyền','Thiên']]);
  for (const branch of groundBranches) {
    const {player}=restorePlayer({tier:'truc-co-1'});
    const stock=player.equipment.materials;
    const egg=petEggs.find(({kind})=>kind===branch.kind);
    const hatched=serve(player,{action:branch.kind,id:'hatch'});
    assert.equal(hatched.status,409);
    Object.assign(stock,{[egg.id]:1,[petStone]:40});
    const born=serve(player,{action:branch.kind,id:'hatch'});
    assert.equal(born.status,200);
    const pet=branch.activeRecord(born.player);
    assert.equal(born.result.born,pet.id);
    assert.ok(validPet(pet));
    assert.equal(pet.spirit.grade,baseGrade[branch.kind]);
    assert.equal(born.player.equipment.materials[egg.id],0);
    for (const cost of [6,12]) {
      const before=born.player.equipment.materials[petStone];
      assert.ok(managePet(born.player,branch,'quality',pet.id).message);
      assert.equal(before-born.player.equipment.materials[petStone],cost);
    }
    assert.equal(pet.spirit.grade,topGrade(branch.kind));
    assert.ok(managePet(born.player,branch,'quality',pet.id).error);
    assert.equal(born.player.equipment.materials[petStone],22);
    // Bản lưu ghi quá phẩm cao nhất thì bị kéo về.
    pet.spirit.grade=9;
    assert.equal(branch.activeRecord(restorePlayer(snapshotPlayer(born.player)).player).spirit.grade,topGrade(branch.kind));
  }
});

test('Nâng tối đa một linh thú tốn đúng 133 Thú Linh Thạch, không cần nguyên liệu nào khác',()=>{
  const {player}=restorePlayer({tier:'truc-co-1'});
  player.equipment.materials['trung-ho']=1;
  const {player:owner}=serve(player,{action:'tiger',id:'hatch'});
  const branch=groundBranches.find(({kind})=>kind==='tiger');
  const pet=branch.activeRecord(owner), stock=owner.equipment.materials;
  pet.xp=1e9;
  pet.xp=restorePlayer(snapshotPlayer(owner)).player.journeys.ho.slots[0].xp;
  stock[petStone]=133;
  const others=JSON.stringify({...stock,[petStone]:0});
  const run=(id,target)=>{ const result=managePet(owner,branch,id,pet.id,target);assert.ok(result.message,id+' '+result.error); };
  for (let i=0;i<4;i++) run('evolution');
  for (let i=0;i<2;i++) run('quality');
  for (let i=0;i<4;i++) {
    run('forge-'+i,'1');
    for (let rank=1;rank<10;rank++) run('temper-'+i);
    for (let grade=0;grade<4;grade++) run('refine-'+i);
  }
  assert.equal(stock[petStone],0);
  assert.equal(JSON.stringify({...stock,[petStone]:0}),others);
  assert.deepEqual([pet.tier,pet.spirit.grade],[5,4]);
  assert.ok(petStats(branch.profile(owner),'tiger').power>1260);
});

test('Trứng dư cho con cùng loài ăn tăng tư chất, hết chỗ tăng thì không mất trứng',()=>{
  const {player}=restorePlayer({tier:'truc-co-1'});
  player.equipment.materials['trung-con']=9;
  let owner=serve(player,{action:'kun',id:'hatch'}).player;
  const pet=()=>owner.journeys.kun.slots[0];
  const start=pet().potential.reduce((a,b)=>a+b,0);
  const fed=serve(owner,{action:'kun',id:'feed-egg',birdId:pet().id});
  assert.equal(fed.status,200);
  const gain=potentialGain(pet());
  owner=fed.player;
  assert.equal(pet().potential.reduce((a,b)=>a+b,0)-start,gain);
  assert.ok(gain>0 && gain<=eggPotential*4);
  pet().potential=[544,544,544,544];
  const full=serve(owner,{action:'kun',id:'feed-egg',birdId:pet().id});
  assert.equal(full.status,409);
  assert.equal(owner.equipment.materials['trung-con'],7);
  // Trứng loài khác không dùng được.
  owner.equipment.materials['trung-ho']=1;
  assert.equal(serve(owner,{action:'tiger',id:'feed-egg'}).status,409);
});

test('Ngoài đồng chỉ còn đàn Hạc, không có lệnh nào bắt được Lộc, Hổ, Côn',()=>{
  const {birds}=createCraneCapture().snapshot();
  assert.ok(birds.length && birds.every(({id})=>id.startsWith('hac-hoang-')));
  const {player}=restorePlayer({tier:'truc-co-1'});
  for (const [action,id] of [['deer','loc-hoang-1'],['tiger','ho-hoang-1'],['kun','kun-hoang-1'],['kun','kun-hai-thao']])
    assert.equal(serve(player,{action,id,validateCapture:()=>true,captureProfile:profile}).status,409,id);
});

test('Tỷ lệ rơi: Thú Linh Thạch 45/67,5/90% theo độ khó, Trứng Lộc luôn 5%, Trứng Hổ và Côn 2,5%',()=>{
  for (const id of dungeons.keys()) {
    const odds=item=>[0,1,2].map(mode=>dungeonDrops(id,mode).find(drop=>drop.id===item)?.odds);
    assert.deepEqual(odds(petStone),[45,67.5,90],id);
    assert.deepEqual(odds('trung-loc'),[5,5,5],id);
  }
  const holders=item=>Object.entries(lootSources).filter(([,source])=>[...source.guaranteed??[],...source.extraRewards??[],
    ...[...source.separate??[],...source.bonus??[]].map(({gift})=>gift)].some(({id})=>id===item)).map(([id])=>id);
  assert.deepEqual(holders(petStone).sort(),['ice-boss','kiem-trung','thien-loi','van-moc','xich-diem']);
  assert.deepEqual(holders('trung-ho'),['tran-uyen-thu-trieu']);
  assert.deepEqual(holders('trung-con'),['kun-boss']);
  let eggs=0;
  for (let i=0;i<1000;i++) if (rollLoot(lootSources['kun-boss'],()=>i/1000).some(({id})=>id==='trung-con')) eggs++;
  assert.equal(eggs,25);
});

test('Bảng Trấn Uyên ghi đủ thưởng thắng trận, có Trứng Hổ',()=>{
  assert.equal(winGifts(),'Thắng trận · 30 Linh Thạch, 45% nhận 3 Triều Ngọc, 2,5% nhận 1 Trứng Hổ');
});

test('Trứng và Thú Linh Thạch có hình riêng, chỉ trứng bán được ở Phường Thị, nguyên liệu linh thú cũ không còn',()=>{
  const ids=[petStone,...petEggs.map(({id})=>id)];
  assert.equal(new Set(ids.map(materialIconUrl)).size,4);
  for (const id of ids) assert.ok(existsSync(new URL(materialIconUrl(id))),id);
  assert.equal(marketItem(petStone),undefined);
  assert.deepEqual(petEggs.map(({id})=>[marketItem(id).min,marketItem(id).max]),[[60,240],[150,600],[150,600]]);
  const old=['long-hac-rung','son-loc-thao','ho-nha-thach','thuy-lan','hac-van-thach','loc-an-tien','ho-an-than','an-hai-kinh','moi-thu-hac'];
  assert.ok(!equipmentMaterials.some(({id})=>old.includes(id)));
  const {player}=restorePlayer({tier:'truc-co-1',equipment:{materials:Object.fromEntries(old.map(id=>[id,9]))}});
  assert.ok(old.every(id=>!player.equipment.materials[id]));
});

test('Bản lưu trước đợt làm lại không còn linh thú nào, kể cả Côn tặng sẵn',()=>{
  const id=n=>'21bc30de-48d4-414c-99e2-10000000000'+n;
  const pet=(n,extra)=>({id:id(n),trait:1,tier:5,xp:2000,deployed:n===1,...extra});
  const old={tier:'truc-co-1',journeys:{hac:{slots:[pet(1),{...pet(2),id:'legacy'}],activeId:id(1)},loc:{slots:[null,null,pet(3)]},
    ho:{slots:[null,null,null,pet(4)]},kun:{legacy:true,slots:[null,null,null,null,pet(5)]}},equipment:{materials:{'hac-tien-vu':3}}};
  const {player}=restorePlayer(old);
  assert.deepEqual(mountStableSlots(player),[null,null,null,null]);
  assert.deepEqual(mountStableSlots(restorePlayer(snapshotPlayer(player)).player),[null,null,null,null]);
  // Gửi lại linh thú cũ từ trình duyệt cũng không lấy lại được.
  const forged={...snapshotPlayer(player),journeys:{...snapshotPlayer(player).journeys,...old.journeys}};
  assert.deepEqual(mountStableSlots(restorePlayer(guardProgress(snapshotPlayer(player),forged).progress).player),[null,null,null,null]);
});

function trainee(level,flags) {
  const player=createPlayer(cultivationTiers[level-1]);
  player.awakenSpiritRoots(()=>0);
  Object.assign(player.cultivation.initiation,{learned:true,practiced:true});
  player.journeys={'tong-mon':{sealed:true},[chapterOneKey]:restoreChapterOne({flags:['guided-start',...flags],work:['gate-errand/1']})};
  return player;
}
const before=step=>mainPath.slice(0,mainPath.findIndex(entry=>entry.step===step)).filter(({complete})=>!complete).map(({event})=>event);

test('Nhiệm vụ bắt Hạc ở Luyện Khí tầng 4: gặp Võ sư, lấy thức ăn, bắt, cho ăn rồi ra trận thì nhận thưởng một lần',()=>{
  let player=trainee(4,before('pet-master'));
  const step=()=>chapterOneView(player).step;
  assert.equal(step(),'pet-master');
  assert.equal(chapterOneView(player).targetMap,'khe-truc');
  assert.equal(recordPetFoodKill(player),false);
  // Trình duyệt ghi bước gặp Võ sư và ba lần hạ quái, máy chủ chạy lại đúng như vậy.
  const saved=snapshotPlayer(player);
  assert.ok(recordChapterOne(player,'pet-master').changed);
  for (let i=1;i<=3;i++) {
    assert.match(chapterOneView(player).objective,new RegExp(`${i-1}/3`));
    assert.ok(recordPetFoodKill(player));
  }
  assert.equal(step(),'pet-capture');
  const checked=guardProgress(saved,snapshotPlayer(player));
  assert.deepEqual(checked.notes,[]);
  player=restorePlayer(checked.progress).player;
  assert.equal(step(),'pet-capture');

  const caught=serve(player,{action:'crane',id:'hac-hoang-1',validateCapture:()=>true,captureProfile:profile});
  assert.equal(caught.status,200);
  player=caught.player;
  assert.equal(step(),'pet-care');
  // Bấm nút Linh thú hay tự gửi cờ lên đều không xong bước.
  assert.equal(recordFeatureControl(player,{closest:()=>({})}).changed,false);
  const forged=snapshotPlayer(player);
  forged.journeys[chapterOneKey].flags.push('pet-care');
  assert.equal(chapterOneView(restorePlayer(guardProgress(snapshotPlayer(player),forged).progress).player).step,'pet-care');

  const birdId=player.journeys.hac.activeId;
  player.equipment.materials['thuc-an-linh-thu']=3;
  const fed=serve(player,{action:'crane',id:'feed',birdId});
  assert.equal(fed.status,200);
  assert.equal(chapterOneView(fed.player).step,'pet-care');
  assert.match(chapterOneView(fed.player).objective,/Xuất chiến/);
  const done=serve(fed.player,{action:'crane',id:'deploy',birdId,targetId:birdId});
  assert.equal(done.status,200);
  assert.match(done.result.message,/\+5 Thức Ăn Linh Thú, \+2 Thú Linh Thạch/);
  assert.ok(done.result.chapter.flags.includes('pet-care'));
  assert.equal(chapterOneView(done.player).step,'sect-tablet');
  assert.deepEqual(['thuc-an-linh-thu',petStone].map(id=>done.player.equipment.materials[id]),[7,2]);
  // Thu về rồi thả luôn cũng không phải làm lại, và không nhận thưởng lần hai.
  const back=serve(done.player,{action:'crane',id:'recall',birdId,targetId:birdId});
  assert.equal(back.result.chapter,undefined);
  const freed=serve(back.player,{action:'crane',id:'release-crane',targetId:birdId});
  assert.equal(freed.status,200);
  assert.equal(chapterOneView(freed.player).step,'sect-tablet');
  assert.equal(freed.player.equipment.materials[petStone],2);
});

test('Bài hướng dẫn Bí cảnh và Boss thế giới chỉ hiện khi đủ tầng, không chặn đường lên tầng 4',()=>{
  const flags=mainPath.filter(({complete,event})=>!complete && !['guide-dungeons','guide-world-boss'].includes(event)).map(({event})=>event);
  for (const [level,step] of [[3,'cultivate-4'],[4,'complete'],[5,'guide-dungeons'],[7,'guide-dungeons']])
    assert.equal(chapterOneView(trainee(level,flags)).step,step,'tầng '+level);
  assert.equal(chapterOneView(trainee(6,[...flags,'guide-dungeons'])).step,'complete');
  assert.equal(chapterOneView(trainee(7,[...flags,'guide-dungeons'])).step,'guide-world-boss');
  // Đi từ đầu tới cuối: bước nào hiện ra thì tính năng của bước đó cũng đã mở.
  for (let level=1;level<=9;level++) for (const {event} of mainPath) {
    const player=trainee(level,before(event) ?? []);
    const current=mainPath.find(({step})=>step===chapterOneView(player).step);
    if (current?.unlocks) assert.ok(current.unlocks.some(feature=>featureUnlocked(player,feature)),level+' '+current.step);
  }
});

test('Tố chất và tư chất gieo ngẫu nhiên nằm trong giới hạn',()=>{
  let seed=5;
  const roll=(a,b)=>a+(seed=(Math.imul(seed,1664525)+1013904223)>>>0)%(b-a);
  const seen=new Set();
  for (let i=0;i<300;i++) { const pet=rollPet(roll);assert.ok(validPet(pet));seen.add(pet.trait); }
  assert.deepEqual([...seen].sort(),[1,2,3]);
});
