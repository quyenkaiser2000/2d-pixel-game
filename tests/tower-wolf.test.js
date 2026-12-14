import {test} from 'node:test';
import assert from 'node:assert/strict';
import {directions} from '../src/characters/directions.js';
import {createTowerBattle} from '../src/tower/enemies.js';
import {wolfFrame,wolfPose} from '../src/tower/wolf-art.js';
import {courtView} from '../src/tower/bamboo-court.js';

test('Trúc Lâm Lang faces in eight directions and commits to the indicated rush',()=>{
  const battle=createTowerBattle(1);
  const wolf=battle.enemies[0];
  for(const [direction,axis] of Object.entries(directions)){
    const target={x:wolf.x+axis.x*90,y:wolf.y+axis.y*90};
    assert.equal(wolfPose(wolf,target,[],0).direction,Number(direction));
  }
  const hero={x:548,y:417,hp:100};
  battle.update(1.79,hero);
  const snapshot=battle.snapshot();
  const initial=structuredClone(snapshot);
  const frame=wolfFrame(snapshot,.033);
  assert.ok(frame.enemies[0].x>wolf.x);
  assert.deepEqual(snapshot,initial);
  const motion=wolfPose(frame.enemies[0],{x:100,y:100},frame.attacks,frame.elapsed);
  assert.equal(motion.direction,3);
  assert.ok(motion.lift>0);
});

test('Liên Nha displays both bites after the first cast ends',()=>{
  const wolf={x:100,y:100,id:'wolf'};
  const hero={x:70,y:100};
  const strikes=[.48,.81].map(at=>({owner:wolf.id,tx:70,ty:100,age:.81-at+.48,windup:.48,resolved:true}));
  assert.equal(wolfPose(wolf,hero,strikes,2).pose,8);
  assert.equal(wolfPose(wolf,hero,[],2).pose,0);
});

test('The opening on the bamboo court fits below the boss meter and above the controls',()=>{
  for(const [width,height] of [[844,390],[667,375],[1440,850],[1920,1080]]){
    const hero={x:548,y:417};
    const {cx,cy,density}=courtView(width,height,hero);
    assert.ok((282-110-cy)*density>height*.16);
    assert.ok((hero.y-cy)*density<height*.81);
    assert.ok((hero.x-cx)*density<width*.67);
  }
});
