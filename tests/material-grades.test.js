import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {materialGrade,materialGradeName} from '../src/characters/material-grades.js';
import {equipmentMaterials} from '../src/characters/equipment.js';
import {forgeBoosters} from '../src/characters/equipment-crafting.js';
import {alchemyMaterials} from '../src/characters/alchemy.js';
import {marketItem,marketGrades} from '../src/characters/market.js';
import {materialIconUrl} from '../src/ui/loot-icons.js';
import {foundationDrops,lootSources,rollLoot,rollWolf} from '../src/characters/loot-catalog.js';
import {awardWolf} from '../scripts/wolf-reward.mjs';
import {restorePlayer} from '../src/characters/player-save.js';
import {grantGifts} from '../scripts/loot-store.mjs';
import {dungeonDrops,dungeons,modeOdds} from '../src/maps/dungeons.js';

const dungeonIds=new Set(['ice-boss','van-moc','xich-diem','thien-loi','kiem-trung']);

test('70 nguyên liệu có hình, phẩm chất xuyên suốt kho, thông báo và Phường Thị',()=>{
  const keys=new Set([...equipmentMaterials,...forgeBoosters].map(r=>r.id).filter(materialGrade));
  for(const id of Object.keys(alchemyMaterials)){
    keys.add('alchemy:'+id);
    assert.equal(materialGrade('alchemy-'+id),materialGrade('alchemy:'+id));
  }
  keys.add('root-fragment');
  assert.equal(keys.size,70);
  for(const key of keys){
    assert.ok(materialGradeName(key),key);
    const image=materialIconUrl(key);
    assert.ok(existsSync(new URL(image)),key);
    if(key!=='frost')assert.notEqual(image,materialIconUrl('frost'),key);
    if(marketItem(key)){
      assert.equal(marketItem(key).grade,materialGradeName(key));
      assert.ok(marketGrades.includes(materialGradeName(key)));
    }
  }
  assert.equal(marketItem('pill:so-ky').grade,'Hạ phẩm');
  assert.equal(materialGrade('linh-thach'),undefined);
  assert.equal(materialGrade('manh-linh-can'),'dia');
});

test('Tuyết Lang tách xác suất, nhân số lượng theo cấp cho da, nanh và yêu đan',()=>{
  assert.deepEqual(rollWolf(0,()=>.99),{stones:5,core:0,materials:{}});
  const high=rollWolf(3,()=>0);
  assert.equal(high.stones,13);
  assert.equal(high.core,5);
  assert.deepEqual(high.materials,{fang:5,hide:5,frost:1,'phu-ho-ren':1,'cuc-linh-tuy':1,'kiem-bach-nha':1});
  const counts={};
  for(let i=0;i<1000;i++){
    const {materials,core}=rollWolf(0,()=>i/1000);
    for(const [k,v] of Object.entries({...materials,core}))counts[k]=(counts[k]??0)+v;
  }
  assert.deepEqual(counts,{core:400,hide:750,fang:650,frost:150,'cuc-linh-tuy':5,'phu-ho-ren':50,'kiem-bach-nha':5});
  const saved=awardWolf({progress:{tier:'luyen-khi-1'}},'test-wolf',3,()=>0);
  const {player}=restorePlayer(saved.progress);
  assert.equal(player.cultivation.initiation.alchemy.materials.core,5);
  assert.equal(player.cultivation.initiation.alchemy.materials.frost,0);
  assert.equal(player.cultivation.initiation.rootFragments,0);
  assert.equal(awardWolf(saved,'test-wolf',3,()=>assert.fail()).progress,undefined);
});

test('Đồ hiếm của boss và bí cảnh không bao giờ rơi chắc chắn, kể cả ở Cực hạn',()=>{
  const rare=new Set(['huyen','dia','thien']);
  // Không phải đồ rơi: giải hạng của Trấn Uyên.
  const prizes=new Set(['tide-top']);
  for(const [id,source] of Object.entries(lootSources)){
    const {guaranteed=[],extraRewards=[],separate=[],bonus=[]}=source;
    if(!prizes.has(id)) for(const gift of [...guaranteed,...extraRewards]) assert.ok(!rare.has(materialGrade(gift.id)),id+' · '+gift.name);
    for(const {odds,gift} of [...separate,...bonus]) if(rare.has(materialGrade(gift.id)))
      assert.ok(modeOdds(id,odds).every(value=>value<=90),id+' · '+gift.name);
    for(const {odds,gift} of foundationDrops(source)) assert.ok(odds.every(value=>value<=80),id+' · '+gift.name);
    // Thắng boss vẫn luôn có phần thường, không ra tay trắng.
    if(source.minShare||source.minDamage||dungeonIds.has(id)) assert.ok(guaranteed.length,id);
  }
  // Độ khó chỉ tăng tỷ lệ: món quay theo tỷ lệ trong bí cảnh lần nào rơi cũng một phần.
  for(const id of dungeons.keys()) for(const mode of [0,1,2])
    for(const drop of dungeonDrops(id,mode)) if(drop.odds!==undefined) assert.equal(drop.count,1,id+' · '+drop.name);
  for(const id of dungeons.keys()) for(const mode of [0,1,2])
    for(const drop of dungeonDrops(id,mode)) assert.equal(drop.odds===undefined,!drop.foundation && !rare.has(materialGrade(drop.id)) && !['kiem-quang-bang-vu','trung-loc'].includes(drop.id),id+' · '+drop.name);
});

test('Mảnh Linh Căn cộng đúng kho, độc lập với quà hiếm và quà bảo đảm',()=>{
  const {player}=restorePlayer({tier:'luyen-khi-1'});
  for(const id of ['han-son-tru','sa-giap-thu-linh','ice-boss','van-moc','xich-diem','thien-loi','kun-boss']){
    const src=lootSources[id];
    const gifts=rollLoot(src,()=>0);
    assert.equal(gifts.filter(g=>g.id==='root-fragment').length,1,id);
    assert.ok(src.guaranteed.every(g=>gifts.includes(g)));
    assert.ok(src.bonus?.every(({gift})=>gifts.includes(gift))??true);
    grantGifts(player,gifts);
  }
  assert.equal(player.cultivation.initiation.rootFragments,7);
});
