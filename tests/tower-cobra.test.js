import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createPlayer} from '../src/characters/player.js';
import {createTowerDuel} from '../src/tower/duel.js';

test('Thanh Độc Xà can be selected across the raised hood, neck and coils',()=>{
  const duel=createTowerDuel(createPlayer(),{floor:2});
  const {x,y,radius}=duel.state().enemies[0];
  assert.equal(radius,23);
  for(const [dx,dy] of [[0,-92],[-44,-69],[44,-69],[0,-36],[-52,-16],[52,-16],[0,0]]) {
    assert.ok(duel.pick(x+dx,y+dy));
  }
  assert.equal(duel.pick(x,y-101),false);
  assert.equal(duel.pick(x+50,y-69),false);
  assert.equal(duel.pick(x+58,y-16),false);
});
