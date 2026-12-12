import test from 'node:test';
import assert from 'node:assert/strict';
import {createSwordsman} from '../src/characters/swordsman.js';
import {createCombat} from '../src/skills/combat.js';
import {createSwordControls} from '../src/skills/sword-action-buffer.js';
import {swordRestartDelays,techniques} from '../src/skills/sword-combo.js';

function setup(hz=60,contact=true) {
  const axes={x:1,y:0};
  const input={axes:()=>axes};
  const world={canWalk:()=>true,leavesFootprint:()=>false,mapWidth:20000,mapHeight:20000,trainingPosts:[]};
  const actor=createSwordsman([500,500],world.canWalk,world.leavesFootprint,input);
  const hits=[];
  const effects={impact:{force:0},reducedEffects:{matches:true},update(){},burst(){},scatterPowder(){},beginSwordWind(){}};
  const hud={showStatus(){}};
  const combat=createCombat(actor,world,input,effects,hud,{hitEnemy(technique){
    hits.push(technique.damageMultiplier);
    return contact;
  }});
  const controls=createSwordControls(combat,actor.hero,{cancel(){}},{knockedOut:()=>false,active:()=>false},input,hud);
  function frames(n) {
    for (let i=0;i<n;i++) controls.advanceCombat(1/hz);
  }
  // Mirror the input controller: a rejected opening may reserve one J.
  function press() {
    if (!controls.attack()) return controls.swordActions.queue('basic-attack',controls.attack);
    controls.swordActions.clear();
    return true;
  }
  function combo(count=3) {
    for (let i=0;i<count;i++) assert.ok(press());
  }
  return {combat,controls,axes,press,combo,hits,frames,hero:actor.hero};
}

test('Nhịp ba thức theo thời gian thực không tăng DPS khi bấm liên tục hoặc đổi tần số vẽ',()=>{
  for (const hz of [30,60,120,144]) for (const contact of [true,false]) {
    const {controls,frames,hits}=setup(hz,contact);
    for (let i=0;i<hz*60;i++) {
      controls.attack();
      frames(1);
    }
    // At 1.228 s per string, 49 strings can land in a minute. The three
    // individual damage multipliers are unchanged, including on contact.
    assert.equal(hits.length,147);
    assert.deepEqual(hits,Array.from({length:49},()=>[.36,.48,.64]).flat());
  }
});

test('Kết thúc sau một, hai hoặc ba nhát đều nhận một lệnh J mới trong lúc thu kiếm',()=>{
  for (const [index,delay] of swordRestartDelays.entries()) {
    const {combo,controls,combat,frames,hits,axes,hero}=setup(120);
    combo(index+1);
    const end=techniques.slice(0,index).reduce((sum,t)=>sum+Math.ceil(120*t.chain),0)
      +Math.ceil(120*techniques[index].end);
    frames(end);
    assert.equal(combat.fight.index,-1);
    combo(2);
    assert.equal(controls.queuedAction(),'basic-attack');
    axes.x=-1;
    const x=hero.x;
    frames(Math.floor(120*delay)-end);
    assert.equal(combat.fight.index,-1);
    assert.ok(hero.x<x);
    frames(1);
    assert.equal(combat.fight.index,0);
    assert.equal(combat.fight.direction,1);
    assert.equal(controls.queuedAction(),undefined);
    frames(80);
    assert.equal(hits.length,index+2);
  }
});

test('Lướt nối thức tiếp theo ngay, lướt sau nhát cuối không rút ngắn nhịp mở đầu',()=>{
  const chain=setup();
  chain.combo(1);
  chain.frames(14);
  chain.controls.dash();
  assert.ok(chain.combat.dash.active);
  chain.combo(1);
  chain.frames(8);
  assert.equal(chain.combat.fight.index,1);

  const restart=setup();
  restart.combo();
  restart.frames(57);
  restart.controls.dash();
  assert.ok(restart.combat.dash.active);
  restart.combo(1);
  restart.frames(16);
  assert.equal(restart.combat.fight.index,-1);
  restart.frames(1);
  assert.equal(restart.combat.fight.index,0);
});

test('Vẫn nhảy, vận chiêu và hủy J khi mất tiêu điểm hoặc choáng trong lúc chờ mở chuỗi mới',()=>{
  for (const action of ['jump','skill','blur','stun']) {
    const {combo,controls,combat,hero,frames,hits}=setup();
    combo();
    frames(57);
    combo(1);
    assert.equal(controls.queuedAction(),'basic-attack');
    if (action==='jump') {
      controls.jump();
      assert.equal(hero.jumpProgress,0);
      combo(1);
    } else if (action==='skill') {
      assert.ok(controls.castMoonSword());
      controls.swordActions.clear();
    } else if (action==='blur') controls.clearInputs();
    else combat.applyStatus({stun:.5});
    frames(16);
    assert.equal(combat.fight.index,-1);
    assert.equal(controls.queuedAction(),action==='jump' ? 'basic-attack' : undefined);
    frames(45);
    assert.equal(hits.length,action==='jump'?4:3);
  }
});
