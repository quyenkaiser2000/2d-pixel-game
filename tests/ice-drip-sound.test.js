import assert from 'node:assert/strict';
import test from 'node:test';
import {createDripSound,dripMix,nearestImpact} from '../src/maps/dong-bang-mach/drip-sound.js';
import {impactAge} from '../src/maps/dong-bang-mach/lake-drips.js';

const pool={x:4330,y:6774,seed:3456,phase:1,interval:2.5,pause:3.5};
const env={hero:{x:pool.x+50,y:pool.y}};

test('Tiếng nước ở đúng phía vũng và xa dần thì nhỏ, dịu hơn',()=>{
  const mix=(x,y=0)=>dripMix(pool,{x:pool.x+x,y:pool.y+y});
  assert.equal(mix(0).pan,0);
  assert.ok(mix(65).pan<0&&mix(-65).pan>0);
  assert.equal(mix(-100).gain,mix(100).gain);
  assert.equal(mix(100).gain,mix(0,66).gain);
  assert.ok(mix(50).gain>mix(140).gain&&mix(50).cutoff>mix(140).cutoff);
  assert.equal(mix(390).gain,0);
});

test('Mỗi lần giọt chạm vũng phát đúng một lần theo nhịp gợn, kể cả khi FPS giảm',()=>{
  const far={...pool,x:pool.x+275};
  for(const hz of [15,30,60,144]){
    const hits=[];
    for(let i=0;i<12*hz;i++){
      const time=i/hz,dt=time-(i-1)/hz;
      const p=nearestImpact([far,pool],env.hero,time,dt);
      if(!p)continue;
      assert.equal(p,pool);
      assert.ok(impactAge(p,time)>=0);
      hits.push(time);
    }
    assert.deepEqual(hits,[1.5,5,7.5,11].map(t=>Math.ceil(t*hz)/hz));
  }
  assert.equal(nearestImpact([pool],env.hero,5.03,1),undefined);
  assert.equal(nearestImpact([pool],{x:20,y:20},5.01,.03),undefined);
});

test('Tải mẫu một lần, giới hạn giọt đồng thời và dừng khi rời động',async t=>{
  const starts=[],stops=[];
  let loads=0;
  const param=()=>({setTargetAtTime(){}});
  const node=()=>({connect(target){return target;},disconnect(){}});
  const ctx={
    currentTime:0,destination:{},decodeAudioData:async()=>({duration:4.5}),
    createGain:()=>({...node(),gain:param()}),
    createBiquadFilter:()=>({...node(),frequency:param(),Q:param()}),
    createStereoPanner:()=>({...node(),pan:param()}),
    createBufferSource:()=>({...node(),playbackRate:param(),start:(...args)=>starts.push(args),stop:()=>stops.push(true)})
  };
  t.mock.method(globalThis,'fetch',async()=>{loads++;return {ok:true,arrayBuffer:async()=>new ArrayBuffer(0)};});
  const sound=createDripSound([pool,{...pool,phase:.9}]);
  sound.tick(ctx,env,1);
  sound.tick(ctx,env,1.1);
  await new Promise(resolve=>setImmediate(resolve));
  function tick(time){ctx.currentTime=time;sound.tick(ctx,env,time);}
  tick(1.48);tick(1.51);tick(1.61);
  assert.equal(loads,1);
  assert.equal(starts.length,1);
  sound.stop();
  assert.equal(stops.length,1);
  tick(5.01);
  assert.equal(starts.length,1);
  tick(7.47);tick(7.51);
  assert.equal(starts.length,2);
  assert.notEqual(starts[0][1],starts[1][1]);
  sound.dispose();
  tick(10.99);tick(11.01);
  assert.equal(starts.length,2);
  assert.equal(stops.length,2);
});
