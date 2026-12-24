import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {materialGrade,materialGradeName} from '../src/characters/material-grades.js';
import {equipmentMaterials} from '../src/characters/equipment.js';
import {forgeBoosters} from '../src/characters/equipment-crafting.js';
import {alchemyMaterials} from '../src/characters/alchemy.js';
import {marketItem,marketGrades} from '../src/characters/market.js';
import {materialIconUrl} from '../src/ui/loot-icons.js';
import {lootSources,rollLoot,rollWolf} from '../src/characters/loot-catalog.js';
import {awardWolf} from '../scripts/wolf-reward.mjs';
import {restorePlayer} from '../src/characters/player-save.js';
import {grantGifts} from '../scripts/loot-store.mjs';

test('89 nguyên liệu có hình, phẩm chất xuyên suốt kho, thông báo và Phường Thị',()=>{
  const keys=new Set([...equipmentMaterials,...forgeBoosters].map(r=>r.id).filter(materialGrade));
  for(const id of Object.keys(alchemyMaterials)){
    keys.add('alchemy:'+id);
    assert.equal(materialGrade('alchemy-'+id),materialGrade('alchemy:'+id));
  }
  keys.add('root-fragment');
  assert.equal(keys.size,89);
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
