import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {trackBellWard} from '../src/effects/bell-fx.js';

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
