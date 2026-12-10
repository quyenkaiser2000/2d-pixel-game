import assert from 'node:assert/strict';
import test from 'node:test';
import {chooseAutoTarget,createAutoCombat} from '../src/engine/auto-combat.js';

test('Auto giữ mục tiêu hợp lệ và ưu tiên đối thủ gần còn sống',()=>{
  const hero={x:0,y:0};
  const near={id:'near',x:10,y:0,hp:5,playerTarget:true}, far={id:'far',x:80,y:0,hp:5};
  const targets=[{id:'safe',x:1,y:0,hp:5,protected:true},{id:'dead',x:2,y:0,hp:0},far,near];
  assert.equal(chooseAutoTarget(hero,targets),near);
  assert.equal(chooseAutoTarget(hero,targets,'far'),far);
  assert.equal(chooseAutoTarget(hero,targets,'near','near'),far);
});

test('Auto chạy tới mục tiêu hợp lệ, ưu tiên kỹ năng rồi đánh thường và dừng khi có điều khiển tay',async()=>{
  const modeChanges=[], actions=[];
  const hero={x:0,y:0,hp:100};
  const target={id:'wolf',x:100,y:0,hp:100};
  const game={world:{canWalk:()=>true},canAutoCombat:()=>true,
    autoTarget(){ return target; },
    clearAutoTarget(){ actions.push('unlock'); },
    async goTo(x,y){ actions.push('walk'); assert.ok(x>0 && x<target.x); return true; },
    cancelRun(){ actions.push('cancel'); },
    attack(){ actions.push('attack'); }
  };
  const auto=createAutoCombat(mode=>modeChanges.push(mode));
  assert.equal(auto.toggle({...game,canAutoCombat:()=>false}),false);
  assert.equal(auto.toggle(game),true);
  auto.tick(0,game,hero,false,()=>false);
  await Promise.resolve();
  hero.x=78;
  auto.tick(800,game,hero,false,()=>{ actions.push('skill'); return true; });
  auto.tick(1000,game,hero,false,()=>false);
  auto.tick(1100,game,hero,true,()=>assert.fail('blocked'));
  assert.deepEqual(actions,['walk','skill','cancel','attack','unlock']);
  assert.deepEqual(modeChanges,[true,false]);
});

test('Auto tính tới mép vùng nhận sát thương và dừng ngoài vòng của boss',async()=>{
  const boss={id:'kun-boss',x:2655,y:1130,radius:360,hp:32_000};
  const hero={x:2255,y:1130,hp:100};
  const calls=[];
  const game={
    world:{canWalk:()=>true},canAutoCombat:()=>true,autoTarget:()=>boss,
    clearAutoTarget(){},cancelRun(){},
    goTo:async(x,y)=>{ calls.push(['walk',x,y]); return true; },
    attack(){ calls.push(['melee']); }
  };
  const auto=createAutoCombat(()=>{});
  auto.toggle(game);
  auto.tick(0,game,hero,false,(_target,distance)=>{ calls.push(['skill range',distance]); return false; });
  assert.deepEqual(calls,[['skill range',40],['melee']]);
  hero.x=2150;
  auto.tick(200,game,hero,false,()=>false);
  assert.deepEqual(calls.at(-1),['walk',2261,1130]);
});
