import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getSpiritStones } from '../src/characters/currency.js';
import { recordCultivationBreakthrough } from '../src/characters/cultivation.js';
import { cultivationTiers, foundationTier } from '../src/characters/cultivation-tiers.js';
import { createSwordsman } from '../src/characters/swordsman.js';
import { applyEquipment, applyPlayerTier, createPlayer } from '../src/characters/player.js';
import { createSnowWolf } from '../src/npcs/snow-wolf.js';
import { createTrainingTargets } from '../src/npcs/training-target.js';
import { createCombat } from '../src/skills/combat.js';
import { createSkillCasting } from '../src/skills/skill-casting.js';
import { advanceHeavenSword, getHeavenSwordProfile } from '../src/skills/heaven-sword.js';
import { getSpiritRootSkill } from '../src/skills/spirit-root-skills.js';
import { phaPhongKiemEffect, phaPhongKiemSkill } from '../src/skills/pha-phong-kiem.js';
import {
  calculateCombatPower, calculateDamageReduction, calculateHitDamage, calculateSwordComboDamage
} from '../src/skills/combat-stats.js';

function prepareCombat(spawn = [100, 100], tier, lootRoll = () => .5, terrain = {}, {flyingSwordLock} = {}) {
  const axes = {x: 0, y: 0};
  const input = {axes: () => axes};
  const canWalk = () => true;
  const leavesFootprint = () => false;
  const character = createSwordsman(spawn, canWalk, leavesFootprint, input, undefined, createPlayer(tier));
  const {hero} = character;
  const world = {canWalk, leavesFootprint, trainingPosts: [], bridgeY: 292, riverX: () => 240, riverHalfWidth: 30, ...terrain};
  const noEffect = () => {};
  const effects = {
    update: noEffect, beginSwordWind: noEffect, scatterPowder: noEffect,
    burst: noEffect, impact: {force: 0}, reducedEffects: {matches: true}
  };
  const heroHUD = {};
  const hud = {
    showStatus: noEffect,
    showHero: ({hp, stamina}, combatPower) => Object.assign(heroHUD, {hp, stamina, combatPower}),
    showTarget: noEffect,
    dashButton: {
      getAttribute: noEffect, setAttribute: noEffect, classList: {toggle: noEffect},
      style: {getPropertyValue: noEffect, setProperty: noEffect}
    },
    dashCountdown: {},
    comboCount: {}
  };
  const combat = createCombat(character, world, input, effects, hud, {
    canAct: () => hero.hp > 0,
    targetDirection: () => enemy.targetDirection(),
    hitEnemy: (technique, axis) => enemy.hitWolf(technique, axis),
    hitSpiritSkill: (cast, start, end) => enemy.hitSpiritSkill(cast, start, end),
    flyingSwordTargets: () => {
      const target = enemy.flyingSwordTarget();
      return target ? [target] : [];
    },
    flyingSwordLock,
    spiritTarget: () => enemy.encounter.targeted ? enemy.wolf : undefined
  });
  const enemy = createSnowWolf(world, hero, combat.fight, combat, effects, hud, input, effects.reducedEffects, lootRoll);
  const advanceFrames = frames => {
    for (let i = 0; i < frames; i++) combat.update(.05);
  };
  const advanceEncounterFrame = () => {
    const {x, y} = hero;
    const wasDashing = combat.dash.active;
    combat.update(.05);
    enemy.updateWolf(.05, wasDashing, x, y);
    combat.updateHUD();
  };
  return {combat, hero, enemy, axes, heroHUD, advanceFrames, advanceEncounterFrame};
}

test('Nhảy tại chỗ, lướt trên không theo hướng mới và nối đòn khi tiếp đất', () => {
  const {combat, hero, axes, advanceFrames} = prepareCombat();
  assert.equal(combat.requestJump(), true);
  advanceFrames(3);
  assert.equal(hero.x, 100);
  assert.ok(hero.jumpHeight > 12);
  assert.equal(combat.requestJump(), false);
  axes.x=1;
  combat.requestDash();
  assert.equal(hero.stamina, 80);
  assert.equal(hero.airDashing, true);
  assert.equal(combat.attack(), true);
  assert.equal(combat.fight.index, -1);
  advanceFrames(5);
  combat.requestDash();
  assert.equal(hero.stamina, 80);
  assert.ok(hero.x > 150);
  advanceFrames(2);
  assert.equal(hero.jumpHeight, 0);
  assert.equal(hero.jumpProgress, undefined);
  assert.equal(hero.airDashing, false);
  assert.equal(combat.fight.index, 0);
});

test('Lướt trên không dừng trước vật cản và chậm lại khi bật từ dưới đầm', () => {
  const dry = prepareCombat();
  const wet = prepareCombat(undefined, undefined, undefined, {movementSpeedAt:() => .65});
  const blocked = prepareCombat(undefined, undefined, undefined, {canWalk:x => x<120 || x>122});
  for (const scene of [dry, wet, blocked]) {
    scene.axes.x=1;
    scene.combat.requestJump();
    scene.advanceFrames(3);
    scene.combat.requestDash();
    scene.advanceFrames(7);
    assert.equal(scene.hero.jumpProgress, undefined);
  }
  assert.ok(wet.hero.x < dry.hero.x);
  assert.ok(blocked.hero.x < 120);
});

test('Đứng dậy sau khi lướt vẫn nhận lệnh chém ngay', () => {
  const {combat, hero, axes, advanceFrames} = prepareCombat();
  axes.x=1;
  combat.requestDash();
  advanceFrames(5);
  assert.equal(combat.dash.active, false);
  assert.equal(hero.dashRecovery, 1);
  advanceFrames(1);
  assert.ok(hero.dashRecovery>0 && hero.dashRecovery<1);
  assert.equal(combat.attack(), true);
  assert.equal(combat.fight.index, 0);
  assert.equal(hero.dashRecovery, 0);
});

test('Lướt tiêu hao thể lực, chặn khi cạn và phục hồi sau khi ngừng lướt', () => {
  const {combat, hero, advanceFrames} = prepareCombat();
  for (const remaining of [80, 60, 40, 20, 0]) {
    combat.requestDash();
    assert.equal(combat.dash.active, true);
    assert.equal(hero.stamina, remaining);
    advanceFrames(12);
    assert.equal(combat.dash.cooldown, 0);
  }
  combat.requestDash();
  assert.equal(combat.dash.active, false);
  assert.equal(hero.stamina, 0);
  advanceFrames(30);
  assert.ok(hero.stamina >= 20);
  combat.requestDash();
  assert.equal(combat.dash.active, true);
  advanceFrames(140);
  assert.equal(hero.stamina, hero.player.stats.maxStamina);
  assert.equal(hero.qi, hero.player.stats.maxQi);
});

test('Hồi thể lực độc lập theo thời gian khi tab game ngừng vẽ', () => {
  const {combat, hero} = prepareCombat();
  hero.stamina=20;
  combat.requestDash();
  assert.equal(hero.stamina,0);

  combat.recoverStamina(.75);
  assert.equal(hero.stamina,0);
  combat.recoverStamina(.75);
  assert.equal(hero.stamina,10);
  combat.recoverStamina(10);
  assert.equal(hero.stamina,hero.player.stats.maxStamina);
  assert.equal(combat.dash.age,0);
  assert.equal(hero.x,100);
});

test('Lệnh lướt trong lúc chém chỉ trừ thể lực khi bắt đầu lướt', () => {
  const {combat, hero, advanceFrames} = prepareCombat();
  combat.attack();
  combat.requestDash();
  assert.equal(combat.dash.active, false);
  assert.equal(hero.stamina, hero.player.stats.maxStamina);
  advanceFrames(6);
  assert.equal(combat.dash.active, true);
  assert.equal(hero.stamina, hero.player.stats.maxStamina - 20);
});

test('Phá Phong Kiếm lấy đà rồi đâm thẳng, mỗi mục tiêu trên đường chỉ trúng một lần', () => {
  const trainingPosts = createTrainingTargets([[155, 102], [196, 102], [158, 121], [90, 102]]);
  const {combat, hero, advanceFrames} = prepareCombat(undefined, undefined, undefined, {trainingPosts});
  const {player} = hero;
  const casting = createSkillCasting(() => 1);
  assert.ok(player.skillBook.learn(phaPhongKiemSkill.id, player.tier));
  assert.ok(player.skillBook.assign(2, phaPhongKiemSkill.id));
  hero.direction=1;
  assert.ok(casting.cast(hero, 2, () => combat.castSwordLunge()));
  assert.equal(hero.qi, player.stats.maxQi-phaPhongKiemSkill.qiCost);
  assert.equal(hero.stamina, player.stats.maxStamina);
  assert.equal(casting.remaining(player, phaPhongKiemSkill.id), phaPhongKiemSkill.cooldown);
  assert.ok(combat.attack());
  advanceFrames(1);
  assert.deepEqual([hero.x,hero.y], [100,100]);
  assert.ok(trainingPosts.every(post => post.hitCount === undefined));
  advanceFrames(6);
  assert.ok(Math.abs(hero.x-100-phaPhongKiemEffect.distance)<1e-6);
  assert.equal(hero.y, 100);
  assert.deepEqual(trainingPosts.map(post => post.hitCount ?? 0), [1,1,0,0]);
  assert.equal(combat.fight.index, 0);
});

test('Phá Phong Kiếm lao qua mục tiêu khóa lệch hướng và chỉ đâm trúng một lần', () => {
  const spawn = [100, 100];
  const [x,y] = spawn;
  const target = {x:x+110, y:y+30};
  const [post] = createTrainingTargets([[target.x, target.y+2]]);
  const {combat, hero, advanceFrames} = prepareCombat(spawn, undefined, undefined,
    {trainingPosts:[post]}, {flyingSwordLock:() => target});

  assert.ok(combat.castSwordLunge());
  advanceFrames(7);

  const targetDistance = Math.hypot(target.x-x, target.y-y);
  const travel = Math.hypot(hero.x-x, hero.y-y);
  const cross = (hero.x-x)*(target.y-y)-(hero.y-y)*(target.x-x);
  assert.equal(combat.dash.active, false);
  assert.ok(Math.abs(cross)<1e-6);
  assert.ok(hero.x>target.x && hero.y>target.y);
  assert.ok(travel>=targetDistance+phaPhongKiemEffect.passDistance-1e-6);
  assert.ok(travel<=phaPhongKiemEffect.distance+phaPhongKiemEffect.passDistance+1e-6);
  assert.equal(post.hitCount, 1);
});

test('Phá Phong Kiếm lao theo phím và không đâm xuyên vật cản', () => {
  const trainingPosts = createTrainingTargets([[142, 102]]);
  const {combat, hero, axes, advanceFrames} = prepareCombat(undefined, undefined, undefined, {
    canWalk:x=>x<125 || x>129, trainingPosts
  });
  hero.direction=-1;
  axes.x=1;
  assert.ok(combat.castSwordLunge());
  axes.x=0;
  advanceFrames(6);
  assert.equal(combat.dash.active, false);
  assert.ok(hero.x>120 && hero.x<125);
  assert.equal(hero.y, 100);
  assert.equal(trainingPosts[0].hitCount, undefined);
});

test('Choáng dừng cú lao Phá Phong Kiếm và hủy đòn đã đặt trước', () => {
  const {combat, hero, advanceFrames} = prepareCombat();
  assert.ok(combat.castSwordLunge());
  assert.ok(combat.attack());
  advanceFrames(2);
  const {x,y} = hero;
  combat.applyStatus({stun:1});
  advanceFrames(4);
  assert.deepEqual([hero.x,hero.y], [x,y]);
  assert.equal(combat.dash.active, false);
  assert.equal(combat.fight.index, -1);
});

// Chém liên tục từng combo đến khi hạ sói (Kiếm Khí đã giảm còn một phần năm sát thương).
function killWolf(combat, enemy, advanceFrames) {
  for (let combo = 0; combo < 20 && enemy.encounter.outcome !== 'won'; combo++) {
    for (let strike = 0; strike < 3; strike++) combat.attack();
    advanceFrames(50);
  }
}

test('Kiếm Khí trừ 3, 4 và 6 máu của Tuyết Lang, hạ quái ở đòn thứ 22', () => {
  const {combat, enemy, hero, advanceFrames} = prepareCombat([69, 292]);
  assert.equal(enemy.wolf.hp, 78);
  enemy.toggleTarget();
  for (let strike = 0; strike < 3; strike++) combat.attack();

  for (const [index, remainingHp] of [75, 71, 65].entries()) {
    for (let frame = 0; frame < 30 && combat.fight.hits <= index; frame++) advanceFrames(1);
    assert.equal(combat.fight.hits, index + 1);
    assert.equal(enemy.wolf.hp, remainingHp);
  }

  killWolf(combat, enemy, advanceFrames);
  assert.equal(combat.fight.hits, 22);
  assert.equal(enemy.wolf.hp, 0);
  assert.equal(enemy.encounter.outcome, 'won');
  const {equipment} = hero.player;
  assert.deepEqual(equipment.inventory, []);
  const expected = {
    fang:2, hide:2, frost:1, thorn:0, scale:0, moon:0,
    'cuc-linh-tuy':0, 'linh-thiet':2, 'phu-ho-ren':0
  };
  assert.deepEqual(equipment.materials, expected);
  assert.equal(getSpiritStones(hero.player), 12);
  combat.attack();
  advanceFrames(20);
  assert.deepEqual(equipment.materials, expected);
  assert.equal(getSpiritStones(hero.player), 12);
});

test('Tuyết Lang chỉ gieo và cấp vật phẩm hiếm một lần khi bị hạ', () => {
  let rolls = 0;
  const {combat, enemy, hero, advanceFrames} = prepareCombat([69, 292], cultivationTiers[6], () => {
    rolls++;
    return .001;
  });
  enemy.toggleTarget();
  killWolf(combat, enemy, advanceFrames);
  assert.equal(enemy.wolf.hp, 0);
  assert.equal(rolls, 2);
  assert.equal(hero.player.equipment.materials['cuc-linh-tuy'], 1);
  assert.equal(hero.player.equipment.materials['phu-ho-ren'], 1);
  combat.attack();
  advanceFrames(30);
  assert.equal(rolls, 2);
  assert.equal(hero.player.equipment.materials['cuc-linh-tuy'], 1);
  assert.equal(hero.player.equipment.materials['phu-ho-ren'], 1);
});

test('Tuyết Lang cần 17 đòn ở tầng 3, 9 ở tầng 4 và 4 ở tầng 7', () => {
  for (const [level, hits] of [[3, 17], [4, 9], [7, 4]]) {
    const {combat, enemy, advanceFrames} = prepareCombat([69, 292], cultivationTiers[level - 1]);
    enemy.toggleTarget();
    killWolf(combat, enemy, advanceFrames);
    assert.equal(combat.fight.hits, hits, `Số đòn ở tầng ${level}`);
    assert.equal(enemy.encounter.outcome, 'won');
    assert.equal(enemy.wolf.hp, 0);
  }
});

test('Tấn công từ trang bị và cường hóa tăng sát thương thực tế lẫn chiến lực trên HUD', () => {
  const sword = 'hoang-ha-weapon';
  for (const [level, attack, wolfHp, power] of [[0, 12, 74, 111], [10, 14.32, 73, 124]]) {
    const {combat, hero, enemy, heroHUD, advanceFrames} = prepareCombat([69, 292]);
    hero.player.equipment.inventory.push(sword);
    hero.player.equipment.enhancements[sword] = level;
    assert.equal(applyEquipment(hero, 'weapon', sword), true);
    assert.equal(hero.player.stats.attack, attack);
    enemy.toggleTarget();
    combat.attack();
    advanceFrames(4);
    combat.updateHUD();
    assert.equal(enemy.wolf.hp, wolfHp);
    assert.equal(heroHUD.combatPower, power);
  }
});

test('Cú vồ Tuyết Lang chịu ảnh hưởng của phòng ngự và có thể lướt né', () => {
  const playPounce = (shouldDash, defense = 3) => {
    const {combat, hero, enemy, axes, heroHUD, advanceEncounterFrame} = prepareCombat([202, 292]);
    combat.updateHUD();
    assert.deepEqual(heroHUD, {hp: 100, stamina: 100, combatPower: 100});
    hero.player.stats.defense = defense;

    for (let frame = 0; frame < 20 && enemy.wolf.state !== 'windup'; frame++) advanceEncounterFrame();
    assert.equal(enemy.wolf.state, 'windup');
    for (let frame = 0; frame < 20 && enemy.wolf.state === 'windup'; frame++) advanceEncounterFrame();
    assert.equal(enemy.wolf.state, 'lunge');

    if (shouldDash) {
      axes.x = -1;
      combat.requestDash();
      axes.x = 0;
      assert.equal(combat.dash.active, true);
    }
    for (let frame = 0; frame < 10 && !enemy.wolf.struck; frame++) advanceEncounterFrame();
    assert.equal(enemy.wolf.struck, true);
    assert.equal(enemy.encounter.dodged, shouldDash);
    return heroHUD;
  };

  assert.deepEqual(playPounce(false), {hp: 78, stamina: 100, combatPower: 100});
  assert.deepEqual(playPounce(true), {hp: 100, stamina: 80, combatPower: 100});
  assert.deepEqual(playPounce(false, 40), {hp: 88, stamina: 100, combatPower: 130});
});

test('Tuyết Lang cắn khi áp sát và gây ít sát thương hơn cú vồ', () => {
  const {enemy, hero, advanceEncounterFrame} = prepareCombat([150, 292]);
  advanceEncounterFrame();
  assert.equal(enemy.wolf.state, 'biteWindup');
  for (let frame = 0; frame < 10 && enemy.wolf.state === 'biteWindup'; frame++) advanceEncounterFrame();
  assert.equal(enemy.wolf.state, 'bite');
  assert.equal(hero.hp, 88);
});

test('Nhảy đúng lúc né được cú cắn thấp của Tuyết Lang', () => {
  const {combat, enemy, hero, advanceEncounterFrame} = prepareCombat([150, 292]);
  advanceEncounterFrame();
  assert.equal(enemy.wolf.state, 'biteWindup');
  advanceEncounterFrame();
  advanceEncounterFrame();
  combat.requestJump();
  for (let frame = 0; frame < 10 && enemy.wolf.state === 'biteWindup'; frame++) advanceEncounterFrame();
  assert.equal(enemy.wolf.state, 'bite');
  assert.equal(enemy.encounter.dodged, true);
  assert.equal(hero.hp, 100);
});

test('Kim Phong Trảm theo hướng khóa, xuyên phòng ngự và dùng Chân khí một lần khi hồi chiêu', () => {
  const {combat, enemy, hero, advanceFrames} = prepareCombat([202, 292]);
  hero.player.setTestSpiritRoots({rootIds:['kim']});
  hero.player.skillBook.assign(2, 'kim-phong-tram');
  const casting = createSkillCasting(() => 0);
  enemy.toggleTarget();
  assert.equal(casting.cast(hero, 2, combat.castSpiritSkill), true);
  assert.equal(enemy.wolf.hp, 78);
  advanceFrames(7);
  assert.equal(enemy.wolf.hp, 78);
  advanceFrames(1);
  assert.equal(enemy.wolf.hp, 61);
  assert.equal(hero.qi, 48);
  assert.equal(casting.remaining(hero.player, 'kim-phong-tram'), 7);
  assert.equal(casting.cast(hero, 2, combat.castSpiritSkill), false);
  advanceFrames(40);
  assert.equal(hero.qi, 48);
  advanceFrames(120);
  assert.ok(hero.qi > 48 && hero.qi <= 60);
});

test('Linh nhận bám tọa độ mục tiêu đang khóa giữa hai hướng của sprite', () => {
  const {combat, enemy, advanceFrames} = prepareCombat([190, 318]);
  enemy.toggleTarget();
  assert.equal(enemy.encounter.targeted, true);
  assert.equal(combat.castSpiritSkill(getSpiritRootSkill('kim')), true);
  advanceFrames(10);
  assert.equal(enemy.wolf.hp, 61);
});

test('Có thể đệm lướt trong lúc tụ khí và linh nhận trượt nếu sói rời đường đánh', () => {
  const {combat, enemy, hero, advanceFrames} = prepareCombat([202, 292]);
  enemy.toggleTarget();
  assert.equal(combat.castSpiritSkill(getSpiritRootSkill('kim')), true);
  combat.requestDash();
  advanceFrames(4);
  assert.equal(combat.dash.active, false);
  assert.equal(hero.stamina, hero.player.stats.maxStamina);
  enemy.wolf.y += 32;
  advanceFrames(1);
  assert.equal(combat.dash.active, true);
  assert.equal(hero.stamina, hero.player.stats.maxStamina - 20);
  advanceFrames(12);
  assert.equal(enemy.wolf.hp, 78);
});

test('Linh nhận vẫn trúng nếu sói băng qua mặt sóng giữa hai khung', () => {
  const {combat, enemy, advanceFrames} = prepareCombat([202, 292]);
  enemy.toggleTarget();
  assert.equal(combat.castSpiritSkill(getSpiritRootSkill('kim')), true);
  advanceFrames(6);
  assert.equal(enemy.wolf.hp, 78);
  enemy.wolf.x = 170;
  advanceFrames(1);
  assert.equal(enemy.wolf.hp, 61);
});

test('Hàn Thủy Ấn chỉ gây sát thương ở mép ấn sau khi vòng băng lan tới', () => {
  const {combat, enemy, advanceFrames} = prepareCombat([196, 292]);
  enemy.toggleTarget();
  assert.equal(combat.castSpiritSkill(getSpiritRootSkill('thuy')), true);
  enemy.wolf.y += 27;
  advanceFrames(10);
  assert.equal(enemy.wolf.hp, 78);
  advanceFrames(3);
  assert.equal(enemy.wolf.hp, 69);
});

test('Hàn Thủy Ấn làm chậm sói đang chạy. Liệt Hỏa Chưởng thiêu đốt và chỉ cấp chiến lợi phẩm một lần', () => {
  const expected = prepareCombat([196, 292]);
  const chilled = prepareCombat([196, 292]);
  chilled.enemy.toggleTarget();
  assert.equal(chilled.combat.castSpiritSkill(getSpiritRootSkill('thuy')), true);
  assert.equal(chilled.enemy.wolf.hp, 78);
  chilled.advanceFrames(7);
  assert.equal(chilled.enemy.wolf.hp, 69);
  expected.advanceEncounterFrame();
  chilled.advanceEncounterFrame();
  assert.ok(Math.abs((chilled.enemy.wolf.x - 128) / (expected.enemy.wolf.x - 128) - .65) < 1e-9);

  const {combat, enemy, hero, advanceFrames} = prepareCombat([180, 292]);
  enemy.wolf.hp = 17;
  enemy.toggleTarget();
  assert.equal(combat.castSpiritSkill(getSpiritRootSkill('hoa')), true);
  assert.equal(enemy.wolf.hp, 17);
  advanceFrames(10);
  assert.equal(enemy.wolf.hp, 5);
  hero.x = 350;
  for (const hp of [3, 1, 0, 0]) {
    enemy.updateWolf(1, false, hero.x, hero.y);
    assert.equal(enemy.wolf.hp, hp);
  }
  assert.equal(getSpiritStones(hero.player), 12);
});

test('Liệt Hỏa Chưởng gây sát thương khi tới mép tầm 92 đơn vị', () => {
  const inRange = prepareCombat([128, 384]);
  const beyondRange = prepareCombat([128, 385]);
  const skill = getSpiritRootSkill('hoa');
  for (const encounter of [inRange, beyondRange]) {
    encounter.enemy.toggleTarget();
    assert.equal(encounter.combat.castSpiritSkill(skill), true);
    encounter.advanceFrames(10);
    assert.equal(encounter.enemy.wolf.hp, 78);
  }
  inRange.advanceFrames(1);
  assert.equal(inRange.enemy.wolf.hp, 66);
  beyondRange.advanceFrames(20);
  assert.equal(beyondRange.enemy.wolf.hp, 78);
});

test('Liệt Hỏa Chưởng giữ đúng nhịp tụ lực khi game chạy nền', () => {
  const {combat, enemy, advanceFrames} = prepareCombat([180, 292]);
  enemy.toggleTarget();
  assert.equal(combat.castSpiritSkill(getSpiritRootSkill('hoa')), true);
  advanceFrames(3);
  const pose = combat.spiritCasterPose();
  assert.equal(pose.type, 'cone');
  combat.advanceAmbient(10);
  assert.deepEqual(combat.spiritCasterPose(), pose);
  assert.equal(enemy.wolf.hp, 78);
  advanceFrames(8);
  assert.equal(enemy.wolf.hp, 66);
});

test('Thanh Mộc Hồi Nguyên hồi từng nhịp, Thạch Giáp hấp thụ cú cắn rồi vỡ khi hết giáp', () => {
  const healing = prepareCombat();
  const moc = getSpiritRootSkill('moc');
  assert.equal(healing.combat.castSpiritSkill(moc), false);
  healing.hero.hp = 70;
  assert.equal(healing.combat.castSpiritSkill(moc), true);
  healing.advanceFrames(19);
  assert.equal(healing.hero.hp, 70);
  for (const hp of [73, 76, 79, 82]) {
    healing.advanceFrames(hp === 73 ? 1 : 20);
    assert.equal(healing.hero.hp, hp);
  }

  const shielding = prepareCombat([150, 292]);
  assert.equal(shielding.combat.castSpiritSkill(getSpiritRootSkill('tho')), true);
  for (let frame = 0; frame < 12; frame++) shielding.advanceEncounterFrame();
  assert.equal(shielding.hero.hp, 100);
  for (let frame = 0; frame < 22 && shielding.hero.hp === 100; frame++) shielding.advanceEncounterFrame();
  assert.equal(shielding.hero.hp, 91);
});

test('Phòng ngự giảm sát thương theo tỷ lệ và đòn trúng gây ít nhất 1 sát thương', () => {
  const reductionAt40 = calculateDamageReduction(40);
  const reductionAt80 = calculateDamageReduction(80);
  assert.equal(reductionAt40, .5);
  assert.ok(reductionAt80 - reductionAt40 < reductionAt40);
  assert.equal(calculateHitDamage(1, 10, 40), 5);
  assert.equal(calculateHitDamage(1, 1, 80), 1);
  assert.equal(calculateHitDamage(1, 0, 40), 0);
});

test('Chiến lực tính theo sát thương combo, sức chịu đòn và số lượt lướt', () => {
  const {stats} = createPlayer();
  assert.equal(calculateSwordComboDamage(stats), 15);
  assert.equal(calculateCombatPower(stats), 100);

  const stronger = {...stats, attack:11};
  assert.equal(calculateSwordComboDamage(stronger), 16);
  assert.equal(calculateCombatPower(stronger), 106);
  assert.equal(calculateCombatPower({...stats, maxHp:120}), 107);
  assert.equal(calculateCombatPower({...stats, maxStamina:119}), 100);
  assert.equal(calculateCombatPower({...stats, maxStamina:120}), 102);
  assert.equal(calculateCombatPower({...stats, maxQi:120}), 100);
});

test('Chỉ ghi nhận đột phá ở 100% và chỉ đặt lại tu vi một lần', () => {
  const {hero} = prepareCombat();
  const cultivation = hero.player.cultivation;
  cultivation.progress = .99;
  assert.equal(recordCultivationBreakthrough(cultivation), false);
  assert.equal(cultivation.progress, .99);
  assert.equal(cultivation.breakthroughCount, 0);

  cultivation.progress = 1;
  assert.equal(recordCultivationBreakthrough(cultivation), true);
  assert.equal(cultivation.progress, 0);
  assert.equal(recordCultivationBreakthrough(cultivation), false);
  assert.equal(cultivation.breakthroughCount, 1);
});

test('Khóa Tuyết Lang qua sông và theo dõi mục tiêu mà AI đang nhắm', () => {
  const hero = {x:399, y:292, hp:100, player:{name:'Thanh Vân'}};
  const world = {bridgeY:292, riverX:()=>240, riverHalfWidth:30, canWalk:()=>true};
  let target;
  const enemy = createSnowWolf(world, hero, {index:-1}, {}, {}, {
    showTarget: value => { target = value; }
  });

  enemy.toggleTarget();
  assert.equal(target.locked, false);
  hero.x=398;
  enemy.toggleTarget();
  assert.equal(target.locked, true);
  assert.equal(target.focusName, undefined);
  hero.x=458;
  enemy.updateEncounterHUD();
  assert.equal(target.locked, true);
  hero.x=459;
  enemy.updateEncounterHUD();
  assert.equal(target.locked, false);

  hero.x=200;
  enemy.updateWolf(0, false, hero.x, hero.y);
  enemy.toggleTarget();
  assert.equal(target.locked, true);
  assert.equal(target.focusName, hero.player.name);
  hero.x=370;
  enemy.updateWolf(0, false, hero.x, hero.y);
  enemy.updateEncounterHUD();
  assert.equal(target.locked, true);
  assert.equal(target.focusName, undefined);
});

test('Không bấm hướng (đi bằng chuột): lướt và chém theo hướng nhân vật đang đi', () => {
  const {combat, hero, advanceFrames} = prepareCombat([300, 300]);
  hero.direction = -1;                      // đang chạy sang trái theo đường đi chuột phải
  combat.requestDash();
  assert.equal(combat.dash.direction, -1);
  advanceFrames(20);
  assert.ok(hero.x < 300);
  hero.direction = -3;                      // chéo
  combat.attack();
  assert.equal(combat.fight.direction, -3);
});

test('Đang khóa mục tiêu: đi bằng phím hay bấm chuột chạy tới đều quay theo hướng đi, đứng yên mới quay về mục tiêu', () => {
  const axes = {x: 0, y: 0};
  const input = {axes: () => axes};
  let waypoint;
  const autoRun = {cancel() { waypoint = undefined; }, target: () => waypoint};
  const character = createSwordsman([300, 300], () => true, () => false, input, undefined, createPlayer(), undefined, autoRun);
  const {hero} = character;
  const noEffect = () => {};
  const effects = {update: noEffect, beginSwordWind: noEffect, scatterPowder: noEffect, burst: noEffect, impact: {force: 0}, reducedEffects: {matches: true}};
  const hud = {showStatus: noEffect, showHero: noEffect, showTarget: noEffect,
    dashButton: {getAttribute: noEffect, setAttribute: noEffect, classList: {toggle: noEffect}, style: {getPropertyValue: noEffect, setProperty: noEffect}},
    dashCountdown: {}, comboCount: {}};
  const world = {canWalk: () => true, leavesFootprint: () => false, trainingPosts: []};
  // Mục tiêu đang khóa ở bên trái.
  const combat = createCombat(character, world, input, effects, hud, {targetDirection: () => -1});

  combat.update(.05);
  assert.equal(hero.direction, -1);                 // đứng yên: nhìn về mục tiêu
  axes.x = 1;
  combat.update(.05);
  assert.equal(hero.direction, 1);                  // đi phím sang phải: quay phải, không đi lùi
  axes.x = 0;
  waypoint = {x: hero.x + 200, y: hero.y};          // chuột phải bấm một điểm bên phải
  combat.update(.05);
  combat.update(.05);
  assert.equal(hero.direction, 1);
  waypoint = undefined;
  combat.update(.05);
  assert.equal(hero.direction, -1);
});

test('Kiếm Vực nhấc người thi triển và giữ tâm ở vị trí xuất chiêu khi họ bước đi', () => {
  const trainingPosts=createTrainingTargets([[500,300],[52,300],[51,300]]);
  const {combat,hero,axes,advanceFrames}=prepareCombat([300,300],undefined,undefined,{trainingPosts},
    {flyingSwordLock:()=>({x:600,y:300})});
  assert.ok(combat.castSwordDomain());
  axes.x=1;
  advanceFrames(11);
  assert.equal(combat.spiritCasterPose()?.type,'domain');
  assert.ok(combat.spiritCasterPose().height>40);
  assert.equal(hero.x,300);
  assert.equal(combat.attack(),false);
  assert.equal(combat.requestJump(),false);
  assert.ok(trainingPosts.every(post=>post.hitCount===undefined));

  advanceFrames(5);
  assert.deepEqual(trainingPosts.map(post=>post.hitCount ?? 0),[1,1,0]);
  assert.equal(hero.x,300);
  advanceFrames(6);
  assert.ok(hero.x>300);
  assert.equal(combat.spiritCasterPose(),undefined);
  assert.deepEqual(trainingPosts.map(post=>post.hitCount ?? 0),[2,2,0]);
  advanceFrames(60);
  assert.deepEqual(trainingPosts.map(post=>post.hitCount ?? 0),[11,11,0]);
});

test('Lưỡng Nghi Hồi Kiếm giữ tâm tại chỗ, quét ba nhịp rồi phóng kiếm theo hướng', () => {
  const posts = [
    [0,0], [80,0], [0,80], [50,0], [110,0], [110,18], [117,0]
  ].map(([dx,dy]) => ({x:100+dx, y:102+dy, recoil:0}));
  Object.assign(posts[1], {hitTechnique:2, hitDirection:-1});
  const {combat, hero, advanceFrames} = prepareCombat(undefined, undefined, undefined, {trainingPosts:posts});
  const hits = () => posts.map(post => post.hitCount ?? 0);
  const id = 'luong-nghi-hoi-kiem';
  const casting = createSkillCasting(() => 0);
  assert.ok(hero.player.skillBook.learn(id, cultivationTiers[0]));
  assert.ok(hero.player.skillBook.assign(2, id));
  hero.qi = 16;
  assert.ok(casting.cast(hero, 2, () => combat.castMoonSword()));
  assert.equal(hero.qi, 0);
  assert.equal(casting.remaining(hero.player,id), 9);
  advanceFrames(11);
  assert.ok(posts.every(post => !post.hitCount));
  assert.equal(combat.requestJump(), false);
  advanceFrames(2);
  assert.deepEqual(hits(), [0,1,1,1,0,0,0]);
  assert.equal(posts[1].hitTechnique, undefined);
  assert.equal(posts[1].hitDirection, 1);

  // Tâm trận đứng yên khi người thi triển rời đi. Mục tiêu chạy vào tâm
  // tránh được các nhịp xoay còn lại nhưng trúng lúc sáu kiếm thu về.
  hero.x += 200;
  posts[3].x = 110;
  advanceFrames(5);
  assert.deepEqual(hits(), [0,2,2,1,0,0,0]);
  advanceFrames(4);
  assert.deepEqual(hits(), [0,3,3,1,0,0,0]);
  advanceFrames(10);
  assert.deepEqual(hits(), [1,3,3,2,0,0,0]);

  // Kiếm cần thời gian bay tới đích. Giữa hai hướng và ngoài tầm đều an toàn.
  advanceFrames(4);
  assert.deepEqual(hits(), [1,4,3,2,0,0,0]);
  // Mục tiêu đã trúng chuyển tới hướng khác trước khi kiếm tới, không bị tính lần hai.
  Object.assign(posts[1], {x:155,y:102 + 55*Math.sqrt(3)});
  advanceFrames(3);
  assert.deepEqual(hits(), [1,4,3,2,1,0,0]);
  advanceFrames(15);
  assert.deepEqual(hits(), [1,4,3,2,1,0,0]);
});

test('Lưỡng Nghi Hồi Kiếm tính phòng ngự của Tuyết Lang trên mỗi nhịp trúng', () => {
  const {combat, hero, enemy, advanceFrames} = prepareCombat();
  Object.assign(enemy.wolf, {x:180, y:104});
  const {attack} = hero.player.stats;
  const initialHp = enemy.wolf.hp;
  const sweepDamage = calculateHitDamage(.60, attack, 5);
  const launchDamage = calculateHitDamage(.90, attack, 5);

  assert.ok(combat.castMoonSword());
  advanceFrames(22);
  assert.equal(enemy.wolf.hp, initialHp - 3*sweepDamage);
  advanceFrames(18);
  assert.equal(enemy.wolf.hp, initialHp - 3*sweepDamage - launchDamage);
});

test('Thiên Kiếm chốt điểm rơi lúc xuất chiêu và đánh tâm trước vành ngoài', () => {
  const posts = [202,234,257,269].map(x => ({x,y:102,recoil:0}));
  const {combat, hero, axes, advanceFrames} = prepareCombat(undefined,undefined,undefined,{trainingPosts:posts});
  const id = 'thien-kiem-liet-dia';
  const casting = createSkillCasting(() => 0);
  assert.ok(hero.player.skillBook.learn(id,cultivationTiers[0]));
  assert.ok(hero.player.skillBook.assign(2,id));
  axes.x=1;
  hero.qi=24;
  assert.ok(casting.cast(hero,2,() => combat.castHeavenSword()));
  assert.equal(hero.qi,0);
  assert.equal(casting.remaining(hero.player,id),15);
  advanceFrames(17);
  assert.ok(hero.x>100);
  assert.ok(posts.every(post => !post.hitCount));
  advanceFrames(1);
  assert.deepEqual(posts.map(post => post.hitCount ?? 0),[1,1,0,0]);
  posts[1].x=250;
  advanceFrames(6);
  assert.deepEqual(posts.map(post => post.hitCount ?? 0),[1,1,1,0]);
});

test('Profile của lần thi triển quyết định cả vùng trúng và hệ số sát thương', () => {
  const profile = {...getHeavenSwordProfile(),innerRadius:40,radius:80,impactMultiplier:4,shockMultiplier:2.3};
  const cast = {x:0,y:0,profile};
  const targets = [{key:'core',x:39,y:0},{key:'edge',x:78,y:0},{key:'miss',x:81,y:0}];
  const hits = [];
  const hit = (target,stage) => hits.push([target.key,stage.damageMultiplier]);
  assert.equal(advanceHeavenSword(cast,profile.impactAt,() => targets,hit),false);
  assert.deepEqual(hits,[['core',4]]);
  targets[0].x=60;
  assert.equal(advanceHeavenSword(cast,profile.shockAt,() => targets,hit),true);
  assert.deepEqual(hits,[['core',4],['edge',2.3]]);
});

test('Linh Kiếm Hộ Thân theo người đang chạy và đánh trúng Tuyết Lang khi nó đổi chỗ', () => {
  const {combat,hero,axes,enemy,advanceFrames} = prepareCombat();
  Object.assign(enemy.wolf,{x:182,y:104});
  const id = 'linh-kiem-ho-than';
  const casting = createSkillCasting(() => 0);
  assert.ok(hero.player.skillBook.learn(id,cultivationTiers[0]));
  assert.ok(hero.player.skillBook.assign(2,id));
  hero.qi = 20;
  assert.ok(casting.cast(hero,2,()=>combat.castGuardianSword()));
  assert.equal(hero.qi,0);
  assert.equal(casting.remaining(hero.player,id),16);
  assert.equal(combat.castGuardianSword(),false);
  const before = enemy.wolf.hp;
  const perHit = calculateHitDamage(.9,hero.player.stats.attack,5);
  axes.x = 1;
  advanceFrames(20);
  assert.ok(hero.x>135);
  assert.equal(enemy.wolf.hp,before);
  enemy.wolf.x+=30;
  enemy.wolf.y+=40;
  axes.x = 0;
  advanceFrames(46);
  assert.equal(enemy.wolf.hp,before-3*perHit);
  combat.clearSpiritEffects();
  advanceFrames(50);
  assert.equal(enemy.wolf.hp,before-3*perHit);
});

test('Lần triệu hồi kế tiếp dùng số kiếm của đại cảnh giới mới', () => {
  const post = {x:165,y:102,recoil:0};
  const {combat,hero,advanceFrames} = prepareCombat(undefined,undefined,undefined,{trainingPosts:[post]});
  assert.ok(combat.castGuardianSword());
  applyPlayerTier(hero,foundationTier);
  advanceFrames(34);
  assert.equal(post.hitCount,1);
  combat.clearSpiritEffects();
  assert.ok(combat.castGuardianSword());
  advanceFrames(34);
  assert.equal(post.hitCount,3);
});
