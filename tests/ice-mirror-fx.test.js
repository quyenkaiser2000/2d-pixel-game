import assert from 'node:assert/strict';
import {test} from 'node:test';
import {drawBellWard} from '../src/effects/bell-fx.js';

const shield='bk-khien.webp', crack='bk-nut.webp', shards='bk-tan.webp';
const sheets=draws=>[...new Set(draws.map(draw=>draw.name))].sort();

function mirror(t,reduced=false) {
  const before=globalThis.Image;
  globalThis.Image=class { complete=true; naturalWidth=1; };
  t.after(()=>{globalThis.Image=before;});
  const artifacts={active:'bang-kinh',levels:{'bang-kinh':5}};
  const hero={player:{equipment:{artifacts}},artifactWard:300};
  function frame(age,amount=hero.artifactWard,front=true) {
    hero.artifactWard=amount;
    const draws=[];
    let zoom=1;
    const ctx={
      globalAlpha:1,globalCompositeOperation:'source-over',save(){},restore(){},translate(){},
      scale(k){zoom*=k;},
      drawImage(image,sx,sy,sw,sh,x,y,w,h) {
        draws.push({name:image.src.split('/').pop(),alpha:this.globalAlpha,blend:this.globalCompositeOperation,
          source:[sw,sh],size:[w*zoom,h*zoom]});
      }
    };
    drawBellWard(ctx,hero,0,0,age,reduced,front);
    return draws;
  }
  frame(0);
  return frame;
}

test('Băng Tâm Kính tầng V chỉ phủ phía trước người, thu khiên còn 75% và nứt trước khi vỡ',t=>{
  const frame=mirror(t);
  assert.deepEqual(frame(2,300,false),[]);
  const steady=frame(2);
  assert.deepEqual(sheets(steady),[shield]);
  assert.deepEqual(steady[0].source,[154,179]);
  assert.deepEqual(steady[0].size,[154*.75,179*.75]);
  const hit=frame(2.1,180);
  assert.ok(hit.some(draw=>draw.name===shield && draw.blend==='lighter'));
  assert.ok(!sheets(hit).includes(shards));
  assert.deepEqual(sheets(frame(2.18)),[shield,crack]);
  frame(2.6,0);
  assert.deepEqual(sheets(frame(2.7)),[shield,crack]);
  assert.deepEqual(sheets(frame(2.9)),[shards]);
  assert.deepEqual(frame(3.41),[]);
});

test('Khiên băng hết 5 giây tự mờ đi, không vỡ thành mảnh',t=>{
  const frame=mirror(t);
  assert.deepEqual(sheets(frame(5,0)),[shield]);
  const fading=frame(5.15);
  assert.deepEqual(sheets(fading),[shield]);
  assert.ok(fading[0].alpha>0 && fading[0].alpha<1);
  assert.deepEqual(frame(5.36),[]);
});

test('Giảm chuyển động chỉ hiện khiên băng, không lóe, nứt hay văng mảnh',t=>{
  const frame=mirror(t,true);
  for (const draws of [frame(.1),frame(2.1,180),frame(2.18),frame(2.6,0),frame(2.7),frame(2.9)]) {
    assert.deepEqual(sheets(draws),[shield]);
    assert.ok(draws.every(draw=>draw.blend!=='lighter'));
  }
  assert.deepEqual(frame(3.41),[]);
});
