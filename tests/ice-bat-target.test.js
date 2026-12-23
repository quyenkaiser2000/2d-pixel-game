import assert from 'node:assert/strict';
import test from 'node:test';
import {createPvp} from '../src/net/pvp.js';
import {presence} from '../src/net/presence.js';
import {iceBatIds,iceBatCampEntrance} from '../src/maps/dong-bang-mach/bat-rules.js';
import {iceVeinMapId,project,rooms} from '../src/maps/dong-bang-mach/layout.js';
import {createSwordsman} from '../src/characters/swordsman.js';
import {createCombat} from '../src/skills/combat.js';

test('Cave basic attacks lock the closest visible enemy within the expanded lock range', t=>{
  const canWalk=()=>true, leavesFootprint=()=>false, noop=()=>{};
  const input={axes:()=>({x:0,y:0})};
  const character=createSwordsman([iceBatCampEntrance.x,iceBatCampEntrance.y],canWalk,leavesFootprint,input);
  const {hero}=character;
  const first={id:iceBatIds[0],x:hero.x-310,y:hero.y,hp:400,maxHp:400,lift:38,radius:33};
  const second={id:iceBatIds[1],x:hero.x+390,y:hero.y,hp:300,maxHp:300};
  const hidden={id:iceBatIds[2],x:hero.x+12,y:hero.y,hp:300,maxHp:300};
  let target, boss;
  t.mock.method(presence,'map',()=>iceVeinMapId);
  t.mock.method(presence,'me',()=>({h:100}));
  t.mock.method(presence,'iceBats',()=>[second,first,hidden]);
  t.mock.method(presence,'worldBoss',()=>boss);
  const hud={showStatus:noop,showTarget:value=>{target=value;}};
  const effects={reducedEffects:{matches:true},impact:{force:0}};
  const controls=createPvp({hero,effects,hud,renderOptions:{project},
    canSee:x=>x!==hidden.x});
  t.after(()=>controls.dispose());
  assert.equal(controls.lockAt(...project(first.x,first.y,first.lift)),true);

  const combat=createCombat(character,{canWalk,leavesFootprint,trainingPosts:[]},input,effects,hud,{
    acquireBasicAttackTarget:controls.acquireBasicAttackTarget,targetDirection:controls.targetDirection
  });
  assert.equal(combat.attack(),true);
  assert.equal(combat.fight.direction,-1);
  assert.equal(controls.targetDirection(),-1);
  assert.equal(target.hp,first.hp);
  assert.equal(target.locked,true);
  second.x=hero.x+80;
  first.x=hero.x-510;
  controls.acquireBasicAttackTarget();
  assert.equal(controls.targetDirection(),-1,'keeps the current lock beyond the acquisition range');
  first.hp=0;
  controls.acquireBasicAttackTarget();
  assert.equal(controls.targetDirection(),1);
  assert.equal(target.hp,second.hp);

  hero.x=rooms.lake.x;
  hero.y=rooms.lake.y+70;
  boss={x:rooms.lake.x,y:rooms.lake.y,hp:900};
  assert.equal(controls.lockAt(boss.x,boss.y-55),false,'Không khóa lệch xuống dưới Hồ Lõi');
  assert.equal(controls.lockAt(...project(boss.x,boss.y,55)),true,'Khóa boss ngay trên thân ở cao độ Hồ Lõi');
  boss.lift=145;
  assert.equal(controls.lockAt(...project(boss.x,boss.y,boss.lift+55)),true,'Khóa đúng khi Huyền Thú bật nhảy');
  boss.lift=0;
  controls.acquireBasicAttackTarget();
  assert.equal(controls.targetDirection(),-2);
  assert.equal(target.rank,'boss');
});
