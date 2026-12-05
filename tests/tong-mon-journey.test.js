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
  const [first,second,last]=herbs;
  const elder=guides.find(guide=>guide.id==='elder');
  const librarian=guides.find(guide=>guide.id==='librarian');
  const warden=guides.find(guide=>guide.id==='warden');
  let visit=enter(player);
  visit.move({x:1700,y:1030});
  visit.strike(visit.training[0]);

  visit=enter(player);
  visit.move({x:785,y:918});
  assert.match(visit.hud.journeyObjective.textContent,/Chém cọc 1\/3/);
  assert.equal(visit.training[0].hitCount,1);
  visit.training.slice(1).forEach(visit.strike);
  visit.interact(elder);
  assert.match(visit.hud.journeyObjective.textContent,/Gặp Thủ các tại Tàng Vân Các/);
  visit.interact(first);
  visit.interact(second);
  visit.interact(librarian);
  assert.equal(visit.hud.interactLabel.textContent,'Nói chuyện với Thủ các');

  visit=enter(player);
  assert.equal(visit.hud.journeySpeech.hidden,true);
  assert.match(visit.hud.journeyObjective.textContent,/Linh thảo 2\/3 · Đã gặp Thủ các/);
  assert.deepEqual([...visit.state.herbs],[first.id,second.id]);
  visit.move(first);
  assert.equal(visit.hud.interactButton.hidden,true);
  visit.interact(last);
  visit.interact(warden);
  visit.strike(visit.runes[1]);

  visit=enter(player);
  assert.match(visit.hud.journeyObjective.textContent,/Đánh thức ba trụ đá · 1\/3/);
  assert.equal(visit.runes[1].hitCount,1);
  [visit.runes[0],visit.runes[2]].forEach(visit.strike);
  visit.interact({x:2845,y:1596});

  visit=enter(player);
  assert.equal(visit.hud.journeyObjective.textContent,'Gặp Hộ pháp Trấn Uyên để nghiệm bài kiếm khí.');
  assert.ok(visit.training.every(target=>target.hitCount===1));
  assert.ok(visit.runes.every(target=>target.hitCount===1));

  const independent=enter(createPlayer());
  assert.match(independent.hud.journeyObjective.textContent,/Đệ tử dẫn đường/);
  assert.equal(independent.state.herbs.size,0);
  assert.equal(independent.training[0].hitCount,undefined);
});
