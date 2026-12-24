import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {bellId,drawBellWard,trackBellWard} from '../src/effects/bell-fx.js';

test('Chuông ở lại đúng bằng thời gian còn khiên: trúng đòn thì lóe, bị phá thì vỡ, hết giờ thì tan',()=>{
  const hero={artifactStatus:[14000,300]};
  const ward=trackBellWard(hero,10);
  assert.deepEqual([ward.amount,ward.since],[300,10]);
  hero.artifactStatus=[13000,180];
  trackBellWard(hero,11);
  assert.equal(ward.hit,11);
  hero.artifactStatus=[12500,0];
  trackBellWard(hero,11.5);
  assert.deepEqual([ward.end,ward.broke],[11.5,true]);
  hero.artifactStatus=[14000,300];
  trackBellWard(hero,30);
  hero.artifactStatus=[9000,0];
  trackBellWard(hero,35);
  assert.deepEqual([ward.end,ward.broke],[35,false]);
});

test('Người khác thấy khiên theo số máy chủ gửi, không lẫn với khiên của mình',()=>{
  const hero={artifactWard:120};
  assert.equal(trackBellWard(hero,1).amount,120);
  hero.artifactWard=0;
  assert.equal(trackBellWard(hero,2).broke,true);
});

test('Người ở bên trong chuông: sóng âm vẽ trước người, chuông vẽ sau người',()=>{
  const source=readFileSync(new URL('../src/characters/render-swordsman.js',import.meta.url),'utf8');
  const wave=source.indexOf('drawBellWard(ctx,hero,0,floor'), body=source.indexOf('ctx.scale(spriteScale,spriteScale)',wave),
    bell=source.indexOf('drawBellWard(ctx,hero,...project');
  assert.ok(wave>0 && body>wave && body<bell);
});

test('Huyền Kim Chung chỉ lan sóng dưới chân, thân chuông úp kín rồi trong dần đến khi hết khiên',t=>{
  const before=globalThis.Image;
  globalThis.Image=class { complete=true; naturalWidth=1; };
  t.after(()=>{globalThis.Image=before;});
  const artifacts={active:bellId,levels:{[bellId]:5}};
  const hero={player:{equipment:{artifacts}},artifactWard:300};
  trackBellWard(hero,0);
  function frame(age,front,reduced=false) {
    const alpha={};
    const ctx={
      globalAlpha:1,save(){},restore(){},translate(){},scale(){},rotate(){},
      drawImage(image) {
        const name=image.src.split('/').pop();
        alpha[name]=Math.max(alpha[name]||0,this.globalAlpha);
      }
    };
    drawBellWard(ctx,hero,0,0,age,reduced,front);
    return alpha;
  }
  assert.deepEqual(frame(.27,false),{});
  assert.deepEqual(Object.keys(frame(.42,false)),['chung-am.webp']);
  assert.deepEqual(frame(1.3,false),{});
  for (const age of [.28,.42]) {
    const front=frame(age,true);
    assert.equal(front['chung-than.webp'],1);
    assert.ok(!front['chung-am.webp']);
  }
  const fading=frame(.57,true);
  assert.ok(fading['chung-than.webp']>.5 && fading['chung-than.webp']<.75);
  assert.ok(fading['chung-van.webp']>0 && fading['chung-khien.webp']>0);
  assert.deepEqual(frame(.42,false,true),{});
  for (const front of [frame(.42,true,true),frame(.74,true),frame(4.95,true)]) {
    assert.ok(front['chung-than.webp']>0 && front['chung-than.webp']<.3);
    assert.ok(front['chung-khien.webp']>0);
    assert.ok(!front['chung-am.webp']);
  }
  hero.artifactWard=0;
  assert.ok(frame(5,true)['chung-khien.webp']>0);
  assert.deepEqual(frame(5.5,true),{});
});
