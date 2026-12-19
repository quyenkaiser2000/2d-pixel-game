import test from 'node:test';
import assert from 'node:assert/strict';
import {drawMirror,mirrorStyles} from '../src/effects/ancient-mirror.js';

test('Cổ Kính dùng một thân, nền trời cố định và vành phù văn quay sau 32 giây',t=>{
  globalThis.Image=class {naturalWidth=256;};
  t.after(()=>{delete globalThis.Image;});
  function sample(level,time,moving=false){
    const calls=[],stack=[];
    let angle=0;
    const ctx={save(){stack.push(angle);},restore(){angle=stack.pop();},
      translate(){},scale(){},rotate(a){angle+=a;},beginPath(){},arc(){},moveTo(){},clip(){},
      drawImage(image,...args){calls.push({url:image.src,angle,args});}};
    drawMirror(ctx,3,time,level,moving);
    assert.equal(stack.length,0);
    assert.equal(calls.filter(c=>c.url.endsWith('/mirror-body.png')).length,1);
    assert.equal(calls[2].args[1],156*(level-1));
    assert.equal(calls[2].angle,0);
    return calls;
  }
  assert.equal(mirrorStyles.length,5);
  const counts=new Set();
  for(let level=1;level<=5;level++){
    const frame=sample(level,8);
    assert.equal(frame[3].angle,Math.PI/2);
    assert.equal(sample(level,32)[3].angle,0);
    counts.add(frame.length);
  }
  assert.equal(counts.size,5);
});
