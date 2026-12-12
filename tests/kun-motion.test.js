import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {kunFiles} from '../src/characters/mounts.js';
import {kunFrames} from '../src/characters/kun-frames.js';
import {createKunMotion,kunAngles,kunCycles,kunGait} from '../src/characters/kun-motion.js';
import {directions} from '../src/characters/directions.js';

test('all four young Kun atlases have 8 views with 14 swim, 6 idle and 10 sprint cells each',()=>{
  assert.deepEqual(new Set(kunAngles),new Set(Object.keys(directions).map(Number)));
  assert.equal(kunFrames.length,4);
  for (const [rank,url] of Object.values(kunFiles).entries()) {
    const file=readFileSync(new URL(url));
    assert.equal(file.toString('ascii',12,16),'VP8X');
    const width=file.readUIntLE(24,3)+1,height=file.readUIntLE(27,3)+1;
    const used=new Set();
    for (const direction of kunAngles) {
      for (const [mode,count] of [['swim',14],['rest',6],['sprint',10]]) {
        const actor={direction,stride:mode==='rest'?0:1,kunMode:mode};
        const animate=createKunMotion();
        for (let i=0;i<count;i++) {
          const time=(i+.5)/count*kunCycles[mode].period*(1+rank*.09);
          const {index,rider}=animate(actor,rank,time,false);
          const [x,y,w,h,left,top]=kunFrames[rank][index];
          assert.ok(x>=0 && y>=0 && w>0 && h>0 && x+w<=width && y+h<=height);
          assert.ok(left<0 && left+w>0 && top<0 && top+h>9);
          assert.ok(rider>=0 && rider<14);
          used.add(x+','+y);
        }
      }
    }
    assert.equal(used.size,240);
  }
});

test('moving, boosting, stopping and reduced motion use the expected cycles',()=>{
  const actor={stride:1,direction:1};
  const animate=createKunMotion();
  assert.equal(kunGait(actor),'swim');
  const before=animate(actor,0,.39,false);
  assert.equal(before.index,7);
  actor.direction=-1;
  actor.lootSpeedBoost=true;
  assert.equal(animate(actor,0,.39,false).index,5*30+20+5);
  actor.stride=0;
  assert.equal(kunGait(actor),'rest');
  assert.deepEqual(animate(actor,0,3,true),animate(actor,0,5,true));
  for(const boost of ['craneRate','deerBoost','tigerBoost','kunChasing']) {
    assert.equal(kunGait({stride:1,[boost]:1.2}),'sprint');
  }
});
