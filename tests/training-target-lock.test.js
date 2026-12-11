import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createPvp} from '../src/net/pvp.js';
import {presence} from '../src/net/presence.js';
import {createTrainingTargets,trainingTargetKey} from '../src/npcs/training-target.js';

test('Hình nộm có thể khóa bằng Q hoặc bấm vào thân, giữ mục tiêu cục bộ và bỏ khóa ngoài tầm', t => {
  const trainingPosts = createTrainingTargets([[80,100],[100,130],[170,100],[550,100]]);
  const [rune,nearest,other] = trainingPosts;
  rune.type = 'rune';
  const hero = {x:100,y:100,hp:100};
  let target, open = false, flyingTarget;
  t.mock.method(presence,'map',()=> 'tong-mon');
  t.mock.method(presence,'sendFlyingSwordCast',(_cast,id)=>{flyingTarget=id;});
  const pvp = createPvp({
    hero, trainingPosts, canLockTraining:()=>open,
    hud:{showStatus(){},showTarget(value){target=value;}}
  });
  pvp.attach({},{});
  t.after(()=>pvp.dispose());

  assert.equal(pvp.lockTrainingAt(nearest.x,nearest.y-26),false);
  pvp.cycleTarget();
  assert.equal(pvp.lockedTrainingTarget(),undefined);
  open = true;
  assert.equal(pvp.lockTrainingAt(rune.x,rune.y-26),false);

  pvp.cycleTarget();
  assert.equal(pvp.lockedTrainingTarget(),nearest);
  assert.equal(nearest.targeted,true);
  assert.equal(pvp.targetDirection(),2);
  assert.equal(target.name,'Hình nộm luyện công');
  assert.equal(target.maxHp,undefined);
  assert.equal(pvp.lockingPlayer(),false);
  pvp.cycleTarget();
  assert.equal(nearest.targeted,false);
  assert.equal(other.targeted,true);
  pvp.cycleTarget();
  assert.equal(target,null);

  assert.equal(pvp.lockAt(other.x+10,other.y-30),true);
  assert.deepEqual(pvp.flyingSwordLock(),{key:trainingTargetKey(2),x:other.x,y:other.y-2});
  pvp.announceFlyingSword({targetKey:trainingTargetKey(2)});
  assert.equal(flyingTarget,null);
  hero.x = 630;
  pvp.update(100,.016);
  assert.equal(other.targeted,false);
  assert.equal(pvp.targetDirection(),0);
  assert.equal(target,null);
});
