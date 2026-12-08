import {cultivationTiers} from '../src/characters/cultivation-tiers.js';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createPlayer} from '../src/characters/player.js';
import {createJourney,getJourneyState} from '../src/maps/tong-mon/activities.js';
import {guides,herbs,runeLocations,spawn,trainingLocations} from '../src/maps/tong-mon/layout.js';
import {createTrainingTargets,strikeTrainingTarget} from '../src/npcs/training-target.js';

function enter(player) {
  const [x,y]=spawn;
  const hero={x,y,player,hp:100};
  const hud=Object.fromEntries(['journeyZone','journeyObjective','journeySpeech','interactButton',
    'interactLabel'].map(key=>[key,{}]));
  const state=getJourneyState(player);
  const training=createTrainingTargets(trainingLocations);
  const runes=createTrainingTargets(runeLocations);
  const journey=createJourney(state,hero,hud,training,runes);
  function move({x,y}) {
    Object.assign(hero,{x,y});
    journey.update(0);
  }
  function interact(position) {
    move(position);
    journey.interact();
  }
  function strike(target) {
    strikeTrainingTarget(target,{x:0,y:-1});
    journey.update(0);
  }
  journey.update(0);
  return {state,hud,training,runes,move,interact,strike};
}

test('Tông Môn restores partial and completed trial progress for the same shared player',()=>{
  const player=createPlayer(cultivationTiers[0]);
  player.awakenSpiritRoots(()=>0);
  player.cultivation.initiation.learned=true;
  player.cultivation.initiation.practiced=true;
  const [first,second]=herbs;
  const visit=enter(player);
  visit.state.herbs.add(first.id);
  visit.state.herbs.add(second.id);
  visit.state.trainingHits.add(0);
  visit.state.runeHits.add(1);
  const restored=enter(player);
  assert.equal(restored.hud.journeySpeech.hidden,true);
  assert.match(restored.hud.journeyObjective.textContent,/Chọn hoạt động tiếp theo/);
  assert.deepEqual([...restored.state.herbs],[first.id,second.id]);
  assert.equal(restored.training[0].hitCount,1);
  assert.equal(restored.runes[1].hitCount,1);

  const independent=enter(createPlayer());
  assert.match(independent.hud.journeyObjective.textContent,/Đệ tử dẫn đường/);
  assert.equal(independent.state.herbs.size,0);
  assert.equal(independent.training[0].hitCount,undefined);
});
