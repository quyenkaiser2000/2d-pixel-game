import {test} from 'node:test';
import assert from 'node:assert/strict';
import {trialById} from '../src/maps/trials.js';
import {terraces,onPavement,sealPitch,sealOffset} from '../src/maps/xich-diem/court-plan.js';
import {channels} from '../src/maps/xich-diem/court-inlay.js';
import {channelPoint,progressOf,ritualClock,strength} from '../src/maps/xich-diem/court-ritual.js';
import {landscape} from '../src/maps/xich-diem/layout.js';
import {sealTiming} from '../src/maps/xich-diem/fire-art.js';

const goals=trialById.get('xich-diem').counts;
const read=data=>progressOf(data,goals);

test('Xích Diễm reads the surviving guardian from the room, regardless of nearby enemies',()=>{
  const counts=[25,6,1];
  const west=read({counts,dots:[[1526,1592,1],[6280,1624,2]]});
  assert.deepEqual([west.normal,west.elite,west.west,west.east],[.5,.75,1,0]);
  const east=read({counts,dots:[[1536,1656,2],[6314,1610,0]]});
  assert.deepEqual([east.west,east.east],[0,1]);
  assert.ok(strength('chain',west)>strength('chain',east));
  assert.ok(strength('kiln',west)<strength('kiln',east));
  assert.equal(west.charge,east.charge);
  assert.equal(read(null).charge,0);
  const unknown=read({counts});
  assert.equal(unknown.west+unknown.east,0);
});

test('the seven court lights follow server access, including a direct boss preview',()=>{
  const waiting=read({counts:goals,cleared:true});
  assert.equal(waiting.open,false);
  assert.equal(waiting.cleared,false);
  const preview=read({open:true,counts:[0,0,0]});
  assert.deepEqual([preview.west,preview.east,preview.charge],[1,1,1]);
  assert.ok(strength('crown',preview)>strength('crown',waiting));
  const clock=ritualClock(goals);
  for(const packet of [null,{counts:[-5,99,0]},{open:true,openedAge:150},{open:true,cleared:true}]){
    const state=clock(packet,false,2000);
    for(const {seal} of terraces){
      const light=strength(seal,state);
      assert.ok(light>=0&&light<=1,seal);
    }
  }
});

test('gate lights progress continuously between room packets and reset in a new run',()=>{
  const clock=ritualClock(goals),open={open:true,openedAge:300};
  assert.equal(clock({},false,100).age,0);
  assert.equal(clock(open,false,500).age,300);
  assert.equal(clock(open,false,650).age,450);
  const middle=clock(open,false,200+sealTiming.duration/2);
  assert.equal(middle.awaken,1);
  assert.equal(clock({...open,openedAge:sealTiming.duration},false,2000).awaken,0);
  assert.equal(clock(open,false,2100).age,Infinity);
  assert.equal(clock(null,false,2300).age,0);
  assert.equal(clock(open,false,2500).age,300);
});

test('only a witnessed victory plays the last pulse, never on rejoin or reduced motion',()=>{
  const clock=ritualClock(goals),live={open:true},done={...live,cleared:true};
  assert.equal(clock(done,false,0).after,Infinity);
  assert.equal(clock(live,false,200).age,Infinity);
  assert.equal(clock(done,false,400).after,0);
  assert.equal(clock(done,false,890).after,490);
  clock(null,false,990);
  assert.equal(clock({...live,openedAge:20},true,1010).age,Infinity);
  assert.equal(clock(done,true,1300).after,Infinity);
  assert.equal(clock(done,false,1400).after,Infinity);
});

test('carved channels lie on their own floor and end at the foot of a real fixture',()=>{
  const {props}=landscape();
  let total=0;
  for(const d of terraces){
    const paths=channels(d);
    assert.equal(paths.filter(run=>run.source==='brazier').length,2,d.seal);
    const cy=d.y+sealOffset(d);
    for(const run of paths){
      total++;
      const [u,v]=channelPoint(run,-1);
      assert.ok(Math.abs(Math.hypot(u,v/sealPitch)-d.r)<1e-6);
      for(let i=0;i<=20;i++){
        const [x,y]=channelPoint(run,i/20);
        assert.ok(onPavement(d,d.x+x,cy+y),d.seal);
      }
      const [x,y]=channelPoint(run,2);
      assert.ok(props.some(p=>{
        if(p.kind!==run.source||Math.abs(p.y-cy-y)>.01)return false;
        const dx=p.kind==='brazier'?0:p.size*(p.kind==='gate'?.28:.185)*run.side;
        return Math.abs(p.x+dx-d.x-x)<.01;
      }),d.seal+' '+run.source);
    }
  }
  assert.equal(total,22);
});
