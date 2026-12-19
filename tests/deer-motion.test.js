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

test('Nguyệt Lộc dùng một khung hoàn chỉnh cho mỗi tư thế, đủ tám hướng',async()=>{
  const {mountArtKeys}=await import('../src/characters/mount-art.js');
  const sheet={},old={},art={moonDeer:sheet,branchRegalia:old,tienDeerDown:old,tienDeer:old,vanDeer:old};
  const calls=[],mirrors=[];
  const ctx={save(){},restore(){},beginPath(){},ellipse(){},fill(){},setTransform(){},
    getTransform:()=>({a:2,b:0,c:0,d:2,e:0,f:0}),scale:x=>mirrors.push(x),drawImage:(...args)=>calls.push(args)};
  for (const mounted of ['van-loc','tien-loc']) {
    assert.deepEqual(mountArtKeys(mounted,2).required,['moonDeer']);
    assert.ok(!mountArtKeys(mounted,1).required.includes('moonDeer'));
    for(const [i,direction] of [2,3,1,4,-2,-3,-1,-4].entries()) {
      const actor={mounted,direction,ridePath:2,stride:0};
      for (const stride of [0,1]) {
        actor.stride=stride;
        const seen=new Set();
        for(let n=0;n<60;n++){
          calls.length=mirrors.length=0;
          drawDeer(ctx,art,actor,stride*3+n/30,false,false);
          assert.equal(calls.length,1);
          assert.equal(calls[0][0],sheet);
          assert.deepEqual(calls[0].slice(2,5),[Math.min(i,8-i)*156,192,156]);
          assert.equal(mirrors.includes(-1),i>4);
          seen.add(calls[0][1]/192);
        }
        assert.deepEqual([...seen],Array.from({length:8},(_,k)=>stride*8+k));
      }
    }
  }
});
