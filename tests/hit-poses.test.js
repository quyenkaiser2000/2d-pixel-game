import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createHitPoseRenderer} from '../src/characters/hit-poses.js';
import {costumeSwordVisuals, createHeldSwordArt, swordVisuals} from '../src/characters/sword-visuals.js';

test('The equipped sword follows all six hit poses and is mirrored with the fighter', () => {
  const calls=[];
  const ctx={
    save(){}, restore(){}, translate(){},
    scale(x,y) { calls.push(['scale',x,y]); },
    drawImage(_atlas,x) { calls.push(['body',x]); }
  };
  const hero={player:{appearance:'female',skin:'truc-anh'}};
  const draw=createHitPoseRenderer(ctx,{},hero,(_ctx,x,y,dx,dy,id) => calls.push(['sword',x,y,dx,dy,id]));
  const sword='hoang-cuc-weapon';
  const hit={axis:{x:-1,y:0},down:400,heavy:true};

  for (const [column,age] of [16,65,175,375,418,471].entries()) {
    calls.length=0;
    draw(hit,age,500-age,110,false,sword);
    assert.deepEqual(calls[0],['scale',-1,1]);
    assert.equal(calls[1][0],'sword');
    assert.equal(calls[1][5],sword);
    assert.deepEqual(calls[2],['body',column*192]);

    const mirrorGrip=calls[1].slice(1,3);
    calls.length=0;
    draw({...hit,axis:{x:1,y:0}},age,500-age,110,false,sword);
    assert.equal(calls[0][0],'sword');
    assert.notDeepEqual(calls[0].slice(1,3),mirrorGrip);
    assert.equal(calls[0][5],sword);
    assert.deepEqual(calls[1],['body',column*192]);
  }

  hero.bodyStance=true;
  calls.length=0;
  draw(hit,65,435,110,false,sword);
  assert.equal(calls.some(([kind]) => kind==='sword'),false);
});


test('A costume sword uses its original sprite and pivot in the shared sword renderer', () => {
  const images=Object.fromEntries(Object.keys({...swordVisuals,...costumeSwordVisuals})
    .map(id => [id,{dataset:{}}]));
  const draw=createHeldSwordArt(images);

  for (const [id,visual] of Object.entries(costumeSwordVisuals)) {
    const calls=[];
    const ctx={
      save(){}, restore(){}, translate(){}, rotate(){},
      scale(x,y) { calls.push([x,y]); },
      drawImage(...args) { calls.push(args); }
    };
    draw(ctx,0,0,1,0,id);
    assert.deepEqual(calls[0],[visual.scale,visual.scale]);
    assert.deepEqual(calls[1],[images[id],-visual.grip[0],-visual.grip[1]]);
  }
});
