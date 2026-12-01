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
  assert.equal(first[0].kick, -1);
  assert.ok(first[0].recoil > 0);
  assert.equal(second[0].recoil, 0);
  tickTrainingTargets(first, 1);
  assert.equal(first[0].recoil, 0);
});
