import test from 'node:test';
import assert from 'node:assert/strict';
import {drawDeer} from '../src/characters/deer-art.js';
import {deerMountIds} from '../src/characters/deer.js';
import {deerAtlasNames} from '../src/characters/mounts.js';
import {deerSpriteFrames} from '../src/characters/deer-sprite-frames.js';
import {directionFromVector} from '../src/characters/directions.js';

test('mounted deer keep both downward diagonals distinct from side gallops',()=>{
  for(const [rank,mounted] of deerMountIds.entries()) {
    const body={},seated={naturalWidth:576};
    const art={tienDeerDown:{},[deerAtlasNames[rank]]:body,deerIdleRiders:seated,
      craneDiagonalRiders:{naturalWidth:512},craneRiders:{naturalWidth:1536}};
    for(const sign of [-1,1]) for(const deerBoost of [1,1.18]) {
      const actor={mounted,player:{skin:'nguyet-hoa'},stride:1,deerBoost};
      const calls=[],scales=[],clips=[];
      const ctx={save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},clip:()=>clips.push(calls.length),ellipse(){},fill(){},rotate(){},translate(){},
        setTransform(){},getTransform:()=>({a:1,b:0,c:0,d:1,e:0,f:0}),
        scale:x=>scales.push(x),drawImage:(...args)=>calls.push(args)};
      const seen=new Set();
      for(let i=0;i<30;i++){
        const time=i/50;
        actor.direction=directionFromVector(sign,0);
        calls.length=0;
        drawDeer(ctx,art,actor,time,false);
        assert.equal(calls[0][0],body);
        const side=calls[0].slice(1,5);
        actor.direction=directionFromVector(sign,1);
        calls.length=scales.length=clips.length=0;
        drawDeer(ctx,art,actor,time,false);
        assert.equal(calls[0][0],mounted==='tien-loc'?art.tienDeerDown:body);
        const frame=calls[0].slice(1,5);
        assert.notDeepEqual(frame,side);
        const key=mounted==='tien-loc' ? (frame[0]+2*frame[1])/627
          : deerSpriteFrames[rank][1].findIndex(([, ,rect])=>frame.every((n,j)=>n===rect[j]));
        assert.ok([1,2,3].includes(key));
        seen.add(key);
        assert.equal(calls[1][0],seated);
        assert.deepEqual(calls[1].slice(1,5),[0,384,192,192]);
        assert.equal(Math.sign(scales.at(-1)),sign);
        if (mounted==='tien-loc') {
          assert.deepEqual(clips,[2]);
          assert.deepEqual(calls[2],calls[0]);
        } else assert.equal(clips.length,0);
      }
      assert.equal(seen.size,3);
    }
  }
});
