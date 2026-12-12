import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import { test } from 'node:test';
import { swordsmanFiles } from '../src/characters/atlas.js';
import { defaultMap, maps } from '../src/maps/index.js';
import { techniques } from '../src/skills/sword-combo.js';
import { createTrainingTargets, strikeTrainingTarget, tickTrainingTargets } from '../src/npcs/training-target.js';

test('The map catalog resolves factories and every atlas exists', async () => {
  assert.ok(maps.has(defaultMap));
  for (const [id, map] of maps) {
    assert.match(id, /^[a-z0-9-]+$/);
    assert.equal(typeof (await map.load()).createMap, 'function');
    for (const url of Object.values({...swordsmanFiles, ...map.assets})) {
      await access(new URL(url));
    }
  }
});

test('Sword stages have ordered timing and matching wind profiles', () => {
  assert.equal(new Set(techniques.map(stage => stage.id)).size, techniques.length);
  for (const stage of techniques) {
    assert.ok(stage.wind.points > 1 && stage.wind.travel < stage.wind.lifetime);
    const times = [stage.build, stage.cue, stage.strike, stage.release, stage.chain, stage.end];
    assert.ok(times.every((time, index) => time > (times[index - 1] ?? 0)), stage.name);
  }
});

test('Training target state belongs to each map instance', () => {
  const first = createTrainingTargets([[50, 50]]);
  const second = createTrainingTargets([[50, 50]]);
  strikeTrainingTarget(first[0], {x:-1, y:0});
  assert.equal(first[0].hitDirection, -1);
  assert.equal(first[0].impacts[0].dx, -1);
  assert.ok(first[0].recoil > 0);
  assert.equal(second[0].recoil, 0);
  assert.equal(second[0].impacts, undefined);

  tickTrainingTargets(first, .2);
  strikeTrainingTarget(first[0], {x:0, y:1}, 2);
  assert.equal(first[0].impacts.length, 2);
  assert.equal(first[0].impacts[1].heavy, true);
  tickTrainingTargets(first, .2);
  assert.equal(first[0].impacts.length, 1);
  assert.equal(first[0].impacts[0].dy, 1);
  tickTrainingTargets(first, .2);
  assert.equal(first[0].impacts.length, 0);
  assert.equal(first[0].recoil, 0);
});

test('A control-only hit and a rune activation do not emit wooden chips', () => {
  const [post,rune] = createTrainingTargets([[50,50],[75,80]]);
  rune.type = 'rune';
  strikeTrainingTarget(post, {x:1,y:0}, 0, {damaging:false});
  strikeTrainingTarget(rune, {x:1,y:0}, 0, {amount:100,critical:true});
  for (const target of [post,rune]) {
    assert.equal(target.hitCount, 1);
    assert.equal(target.impacts, undefined);
    assert.equal(target.damageLabels, undefined);
  }
});

test('Ảnh Hổ tách khỏi gói tải nhân vật mặc định',async()=>{
  const {tigerFiles}=await import('../src/characters/mounts.js');
  assert.equal(Object.keys(tigerFiles).length,7);
  for (const [name,url] of Object.entries(tigerFiles)) {
    assert.ok(!Object.hasOwn(swordsmanFiles,name));
    await access(new URL(url));
  }
});
