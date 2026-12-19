import test from 'node:test';
import assert from 'node:assert/strict';
import {createMountFollower} from '../src/characters/mount-follower.js';
import {createMountCombat,companion,absorbCraneShield,mountBoost,rememberRide,pruneEffects} from '../scripts/mount-combat.mjs';

test('Hai Hổ cùng bậc dùng hai kỹ năng riêng, đổi vai không xóa hồi chiêu',()=>{
  const battle=createMountCombat();
  const tiger={id:'rider',tier:4,skills:['loi-anh'],skill:'loi-anh',attributes:{spirit:0,stamina:0},gearOn:[]};
  const pet={...tiger,id:'pet',skills:['ho-vo'],skill:'ho-vo',deployed:true};
  const player={accountId:1,state:{mt:'bach-ho'},health:{},tiger,otherCompanion:{kind:'tiger',animal:pet}};
  assert.equal(companion(player).animal,pet);
  battle.cast(player,100);
  assert.equal(mountBoost(player,'tiger',101),1.16*1.25);
  assert.equal(battle.snapshot(player,100).secondSupport.effect.id,'ho-vo');
  pruneEffects(player,2600);
  assert.equal(mountBoost(player,'tiger',2600),1.16);
  player.tiger=pet;
  player.otherCompanion=null;
  pruneEffects(player,2700);
  battle.cast(player,2700);
  assert.equal(mountBoost(player,'tiger',2700),1);
  assert.equal(companion(player),undefined);
});

test('Đặt lại cả hai ô thú và từng thú khi chuyển tầng, giữ nguyên hồi chiêu của người khác',()=>{
  const battle=createMountCombat();
  const crane={id:'a',tier:3,skills:['vu-ho'],support:'vu-ho',attributes:{life:0}};
  const player={accountId:1,state:{mt:'bach-hac'},stats:{maxHp:1000},health:{},crane,
    otherCompanion:{kind:'crane',animal:{...crane,id:'b',skills:['thanh-phong'],support:'thanh-phong',deployed:true}}};
  const other={...player,accountId:2};
  for(const actor of [player,other]) assert.equal(battle.cast(actor,100),true);
  battle.reset(player);
  for(const key of ['craneSupport','secondSupport']) {
    assert.equal(battle.snapshot(player,101)[key].remaining,0);
    assert.equal(battle.snapshot(player,101)[key].effect,undefined);
    assert.ok(battle.snapshot(other,101)[key].remaining>0);
  }
  assert.equal(battle.cast(player,102),true);
  assert.equal(battle.snapshot(player,103).craneSupport.effect.shield,80);
});

test('Cưỡi Hạc và triệu Hạc khác giữ khiên và tăng tốc sau khi tự xuống đánh',()=>{
  const battle=createMountCombat();
  const crane={id:'a',tier:3,skills:['vu-ho'],support:'vu-ho',attributes:{life:0}};
  const player={accountId:2,state:{},stats:{maxHp:1000},health:{},crane,
    otherCompanion:{kind:'crane',animal:{...crane,id:'b',skills:['thanh-phong'],support:'thanh-phong',deployed:true}}};
  rememberRide(player,{mt:'bach-hac'},{cm:'bach-hac'},5000);
  assert.equal(battle.cast(player,100),true);
  assert.equal(absorbCraneShield(player,50,101),50);
  assert.equal(battle.snapshot(player,102).craneSupport.effect.shield,30);
  assert.equal(mountBoost(player,'crane',102),1.15);
  assert.equal(absorbCraneShield(player,80,103),30);
  assert.equal(battle.snapshot(player,104).craneSupport.effect,undefined);
});

test('Thú xuất chiến chạy theo đường đi, không nhảy vị trí khi quay đầu, dừng và lên xuống thú',()=>{
  for (const kind of ['crane','deer','tiger','kun']) {
    const follow=createMountFollower();
    const hero={x:0,y:0,direction:1,hp:100,[kind+'Companion']:4};
    let last={...follow(hero,0)};
    for (let i=1;i<=210;i++) {
      if (i<45) hero.x+=2;
      if (i===45) hero.direction=-1;
      if (i===60) hero.x-=4;
      if (i===120) hero.mounted='than-ho';
      const pet=follow(hero,i/60);
      const d=Math.hypot(pet.x-last.x,pet.y-last.y);
      assert.ok(d<=410/60+.001);
      if (i===45) assert.equal(d,0);
      if (i===119) assert.ok(pet.x>hero.x+59 && !pet.stride);
      last={...pet};
    }
    assert.ok(last.x>hero.x+121 && !last.stride);
    hero.ko=true;
    assert.equal(follow(hero,4),undefined);
  }
});

test('Thú theo sau giảm tốc khi đi bộ, giữ tốc độ cũ khi cưỡi',()=>{
  for (const kind of ['crane','deer','tiger','kun']) {
    for (const mounted of [undefined,'than-ho']) {
      for (const distance of [10,100]) {
        const follow=createMountFollower();
        const hero={x:0,y:0,direction:1,hp:100,mounted,[kind+'Companion']:4};
        const start=follow(hero,0).x;
        hero.x+=distance;
        const pet=follow(hero,.04);
        const speed=mounted ? (distance===10?205:410) : (distance===10?160:410);
        assert.ok(Math.abs(pet.x-start-speed*.04)<1e-6);
        assert.equal(pet.stride,speed*.04);
      }
    }
  }
});
