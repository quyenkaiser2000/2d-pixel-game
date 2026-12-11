import {cultivationTiers} from '../src/characters/cultivation-tiers.js';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createPlayer} from '../src/characters/player.js';
import {createJourney,getJourneyState} from '../src/maps/tong-mon/activities.js';
import {guides,herbs,runeLocations,spawn,trainingLocations} from '../src/maps/tong-mon/layout.js';
import {createSealMotion} from '../src/maps/tong-mon/seal-altar.js';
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
  return {state,hud,journey,training,runes,move,interact,strike};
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

test('Trấn Uyên routes each new strike to the altar and pulses the seal on interaction',()=>{
  const player=createPlayer(cultivationTiers[0]);
  player.awakenSpiritRoots(()=>0);
  player.cultivation.initiation.learned=true;
  player.cultivation.initiation.practiced=true;
  const {state,hud,journey,runes,interact,strike}=enter(player);
  const gate={x:2845,y:1596};
  const motion=createSealMotion();
  const frame=time=>motion.update(time,state.runeHits,journey.sealTouchCount());
  frame(0);
  for(const [index,rune] of runes.entries()) {
    interact(gate);
    assert.equal(hud.interactButton.hidden,true);
    assert.equal(journey.sealTouchCount(),0);
    strike(rune);
    frame(index+1);
    assert.equal(motion.arrivals[index],index+1);
    assert.equal(motion.sealAt,-Infinity);
  }

  interact(gate);
  assert.equal(hud.interactLabel.textContent,'Chạm phong ấn');
  assert.match(hud.journeySpeech.textContent,/Ba trụ đá truyền linh khí/);
  frame(5);
  assert.equal(motion.sealAt,5);
  frame(6);
  assert.equal(motion.sealAt,5);
  assert.equal(Boolean(state.sealed),false);

  interact(gate);
  frame(8);
  assert.equal(motion.sealAt,8);
  const restored=enter(player);
  const restoredMotion=createSealMotion();
  restoredMotion.update(0,restored.state.runeHits,restored.journey.sealTouchCount());
  assert.deepEqual(restoredMotion.active,[true,true,true]);
  assert.deepEqual(restoredMotion.arrivals,[-Infinity,-Infinity,-Infinity]);
  assert.equal(restoredMotion.sealAt,-Infinity);
});
