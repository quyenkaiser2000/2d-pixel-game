import {cultivationTiers} from '../src/characters/cultivation-tiers.js';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createPlayer} from '../src/characters/player.js';
import {createJourney,getJourneyState} from '../src/maps/tong-mon/activities.js';
import {guides,herbs,runeLocations,spawn,trainingLocations} from '../src/maps/tong-mon/layout.js';
import {createSealMotion,sealArrayState,sealFlameState,sealRuneState} from '../src/maps/tong-mon/seal-altar.js';
import {sealArrayVisible} from '../src/maps/tong-mon/seal-array.js';
import {gateRuneLight,sealGateRise} from '../src/maps/tong-mon/seal-gate-art.js';
import {sealGate,sealPlaza} from '../src/maps/tong-mon/island-layout.js';
import {astrolabe} from '../src/maps/tong-mon/moon-layout.js';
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
  assert.match(restored.hud.journeyObjective.textContent,/Hộ pháp Yến Thạch/);
  assert.deepEqual([...restored.state.herbs],[first.id,second.id]);
  assert.equal(restored.training[0].hitCount,1);
  assert.equal(restored.runes[1].hitCount,1);

  const independent=enter(createPlayer());
  assert.match(independent.hud.journeyObjective.textContent,/Đệ tử dẫn đường/);
  assert.equal(independent.state.herbs.size,0);
  assert.equal(independent.training[0].hitCount,undefined);
});

test('Thiên Nghi pulses once per viewing and keeps the Tàng Vân directions',()=>{
  const {hud,journey,interact}=enter(createPlayer(cultivationTiers[0]));
  const viewer={x:astrolabe.x+27,y:astrolabe.y+20};
  assert.equal(journey.astrolabePhase(),0);
  interact(viewer);
  journey.update(1.4);
  assert.match(hud.journeySpeech.textContent,/Tàng Vân Các/);
  assert.equal(journey.astrolabePhase(),.5);
  interact(viewer);
  assert.equal(journey.astrolabePhase(),.5);
  journey.update(1.5);
  assert.equal(journey.astrolabePhase(),0);
  interact(viewer);
  journey.update(.7);
  assert.equal(journey.astrolabePhase(),.25);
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

test('Trấn Uyên lights each star only when the current reaches its socket',()=>{
  const motion=createSealMotion();
  const hits=new Set([2]);
  motion.update(0,hits);
  const restored=sealFlameState(motion,0,false);
  assert.deepEqual(restored.runes,[0,0,1]);
  assert.equal(restored.arrival,0);
  assert.equal(restored.charge,1/3);
  hits.add(0);
  motion.update(1,hits);
  assert.deepEqual(sealFlameState(motion,1.84,false),restored);
  const peak=sealFlameState(motion,2.16,false);
  assert.deepEqual(peak.pulses,[1,0,0]);
  assert.equal(peak.arrival,1);
  assert.equal(peak.charge,2/3);
  assert.deepEqual(sealFlameState(motion,2.5,false).runes,[1,0,1]);
  hits.delete(0);
  motion.update(3,hits);
  assert.deepEqual(sealFlameState(motion,3,false),restored);
});

test('The Trấn Uyên stars rise with the ground wave and stay still with reduced effects',()=>{
  const motion=createSealMotion(),hits=new Set([0,1,2]);
  motion.update(0,hits);
  const idle=sealFlameState(motion,0,false);
  motion.update(1,hits,1);
  assert.equal(sealFlameState(motion,1.35,false).flare,1);
  assert.equal(sealFlameState(motion,1.66,false).release,0);
  assert.ok(Math.abs(sealFlameState(motion,2.25,false).release-.5)<1e-9);
  assert.deepEqual(sealFlameState(motion,3.25,false),idle);
  assert.deepEqual(sealFlameState(motion,2.25,true),{...idle,reduced:true});
  motion.update(4,hits,2);
  assert.equal(sealFlameState(motion,4.35,false).flare,1);
});

test('A hit flashes only the struck stele and both southern channels feed a single socket',()=>{
  const motion=createSealMotion();
  motion.update(0,new Set());
  assert.deepEqual(sealRuneState(motion,2,0,false,.29),{active:false,impact:1,echo:0});
  motion.update(1,new Set([2]));
  assert.deepEqual(motion.active,[false,false,true]);
  assert.deepEqual(sealRuneState(motion,2,1,false,.29),{active:true,impact:1,echo:0});
  assert.deepEqual(sealRuneState(motion,0,1,false,0),{active:false,impact:0,echo:0});
  assert.deepEqual(sealFlameState(motion,1.8,false).runes,[0,0,0]);
  assert.deepEqual(sealFlameState(motion,2.6,false).runes,[0,0,1]);
});

test('The three stele glyphs respond together at the seal wave and retain a steady reduced pose',()=>{
  const motion=createSealMotion(),hits=new Set([0,1,2]);
  motion.update(0,hits);
  motion.update(1,hits,1);
  for(const i of hits) {
    assert.ok(sealRuneState(motion,i,1.67,false,0).echo>.99);
    assert.deepEqual(sealRuneState(motion,i,1.67,true,.29),{active:true,echo:0,impact:0});
    assert.deepEqual(sealRuneState(motion,i,3,false,0),{active:true,echo:0,impact:0});
  }
});

test('Trấn Uyên traces independent channels before lighting their sockets and releasing the same wave as the fire',()=>{
  const motion=createSealMotion(),hits=new Set([0]);
  motion.update(0,hits);
  hits.add(2);
  motion.update(1,hits);
  hits.add(1);
  motion.update(1.4,hits);
  const travelling=sealArrayState(motion,1.425,false);
  assert.equal(travelling.leads[0],1);
  assert.ok(travelling.leads[1]>0 && travelling.leads[1]<.05);
  assert.ok(Math.abs(travelling.leads[2]-.5)<1e-8);
  assert.deepEqual(travelling.runes,[1,0,0]);
  assert.deepEqual(sealArrayState(motion,2.3,false).leads,[1,1,1]);
  motion.update(3,hits,1);
  for(const t of [3,3.17,3.35,3.68,4.24,5.25]) {
    const {leads,...floor}=sealArrayState(motion,t,false);
    assert.deepEqual(leads,[1,1,1]);
    assert.deepEqual(floor,sealFlameState(motion,t,false));
  }
  assert.deepEqual(sealArrayState(motion,3.35,true),sealArrayState(motion,5.25,true));
});

test('The full Trấn Uyên gate stays south of the outer seal wave without fading',()=>{
  const {x,y,width}=sealGate;
  assert.equal(sealArrayVisible({x:x-width/2,y:y-sealGateRise,width,height:sealGateRise}),false);
});

test('The gate receives each socket separately and flashes all three inscriptions with the seal',()=>{
  const motion=createSealMotion(),hits=new Set([2]);
  motion.update(0,hits);
  hits.add(0);
  motion.update(1,hits);
  const lights=(t,reduced=false)=>{
    motion.update(t,hits,t>=4?1:0);
    const state=motion.lighting(reduced);
    assert.deepEqual(state,sealArrayState(motion,t,reduced));
    assert.equal(motion.lighting(reduced),state);
    return runeLocations.map((_,i)=>gateRuneLight(state,i));
  };
  const off={lit:0,flash:0},on={lit:1,flash:0};
  assert.deepEqual(lights(1.83),[off,off,on]);
  assert.ok(lights(2.16)[0].flash>.99);
  assert.deepEqual(lights(3),[on,off,on]);
  // Later chapters can touch the gate without completing the three-post trial.
  motion.update(4,hits,1);
  for(const t of [4.1,4.35,4.8,5.9]) {
    const {flare}=sealArrayState(motion,t,false);
    assert.deepEqual(lights(t).map(glyph=>glyph.flash),[flare,flare,flare]);
    assert.equal(lights(t)[1].lit,flare);
    assert.deepEqual(lights(t,true),[on,off,on]);
  }
  assert.deepEqual(lights(6),[on,off,on]);
});

test('Trấn Uyên keeps the outer wave visible as the altar leaves the viewport',()=>{
  const {x,y}=sealPlaza;
  const visible=(dx,dy)=>sealArrayVisible({x:x+dx,y:y+dy,width:2,height:2});
  for(const sign of [-1,1]) {
    assert.equal(visible(sign*162,0),true);
    assert.equal(visible(0,sign*101),true);
    assert.equal(visible(sign*200,0),false);
    assert.equal(visible(0,sign*140),false);
  }
});
