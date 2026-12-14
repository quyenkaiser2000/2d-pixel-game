import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createSpiritRootProfile} from '../src/characters/spirit-roots.js';
import {ritualFrame,awakeningDuration,awakeningReleaseAt} from '../src/maps/tong-mon/awakening-art.js';
import {fiveElements} from '../src/skills/five-elements.js';

const profile=createSpiritRootProfile({awakened:true,rootIds:['moc','thuy','kim'],primaryId:'thuy'});

test('The stone resonates with the nearby primary root without reordering the profile',()=>{
  const before=structuredClone(profile);
  const near=ritualFrame(2,false,undefined,profile,25);
  assert.equal(near.primary,'thuy');
  assert.equal(near.color,fiveElements.find(({id})=>id==='thuy').color);
  assert.equal(near.resonance,1);
  assert.equal(ritualFrame(2,false,undefined,profile,140).resonance,0);
  for(const empty of [undefined,createSpiritRootProfile()]) {
    const idle=ritualFrame(2,false,undefined,empty,25);
    assert.equal(idle.primary,undefined);
    assert.equal(idle.resonance,0);
  }
  assert.deepEqual(profile,before);
});

test('The selected root lights up by release and the rite rejoins the idle orbit',()=>{
  const frame=age=>ritualFrame(10,false,age,profile,25);
  assert.equal(frame(0).resonance,0);
  for(const {id,color} of fiveElements) {
    const chosen=createSpiritRootProfile({awakened:true,rootIds:[id]});
    const release=ritualFrame(10,false,awakeningReleaseAt,chosen,25);
    assert.equal(release.resonance,1);
    assert.equal(release.color,color);
  }
  assert.ok(frame(awakeningReleaseAt+.15).pulse>0);
  const idle=frame(undefined),end=frame(awakeningDuration);
  assert.equal(end.turns-frame(0).turns,1);
  assert.equal((end.turns-idle.turns)%1,0);
  assert.equal(end.spin-idle.spin,2);
  for(const key of ['charge','pulse','lift','resonance','vortex','gather','burst']) {
    assert.ok(Math.abs(end[key]-idle[key])<1e-8,key);
  }
});

test('Streams accelerate through two turns, hold at the core and burst after release',()=>{
  const frame=age=>ritualFrame(10,false,age,profile,25);
  assert.equal(frame(undefined).gather,0);
  assert.equal(frame(undefined).burst,0);
  for(let i=0;i<=12;i++) {
    const t=i/12,stage=frame(awakeningReleaseAt*t);
    assert.ok(Math.abs(stage.spin-2*t*t)<1e-8);
    assert.equal(stage.burst,0);
  }
  assert.equal(frame(0).gather,0);
  const halfway=frame(awakeningReleaseAt/2).gather;
  assert.ok(halfway>0 && halfway<1);
  assert.equal(frame(awakeningReleaseAt).vortex,1);
  assert.equal(frame(awakeningReleaseAt).gather,1);
  assert.equal(frame(awakeningReleaseAt+.48).gather,1);
  assert.equal(frame(awakeningReleaseAt+.55).vortex,0);
  assert.equal(frame(awakeningReleaseAt+.55).gather,1);
  const peak=frame(awakeningReleaseAt+.11).burst;
  assert.ok(peak>.95 && frame(awakeningReleaseAt+.7).burst<peak);
});

test('Ritual timing is independent of session length and reduced motion keeps the stone still',()=>{
  let previous=0;
  for(let i=0;i<=120;i++) {
    const age=awakeningDuration*i/120;
    const early=ritualFrame(1+age,false,age,profile,25);
    const late=ritualFrame(86400+age,false,age,profile,25);
    assert.equal(late.spin,early.spin);
    if(age>=awakeningReleaseAt) assert.equal(early.spin,2);
    for(const key of ['turns','charge','pulse','resonance','vortex','gather','burst']) {
      assert.ok(early[key]>=0 && early[key]<=1,key);
      assert.equal(late[key],early[key],key);
    }
    assert.ok(early.turns>=previous && early.turns-previous<.05);
    previous=early.turns;
    const reduced=ritualFrame(86400+age,true,age,profile,25);
    assert.equal(reduced.clock,0);
    assert.equal(reduced.lift,0);
    assert.equal(reduced.spin,0);
    assert.equal(reduced.vortex,0);
    assert.equal(reduced.gather,0);
    assert.ok(reduced.burst>=0 && reduced.burst<=1);
  }
});
