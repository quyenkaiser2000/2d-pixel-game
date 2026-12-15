import test from 'node:test';
import assert from 'node:assert/strict';
import {centeredView} from '../src/engine/player-camera.js';

test('ground contact stays within half a backing pixel of center on moves, dashes and zoom', () => {
  for(const [w,h] of [[1920,1080],[827,1792],[1081,643]]) {
    for(const density of [1.37,2,3.92]) {
      for(const hero of [{x:1400.4,y:1132.6},{x:1822.21,y:784.29},{x:1303.9,y:1094.67}]) {
        const {cx,cy}=centeredView(hero,w/density,h/density,3000,2300,density);
        assert.ok(Math.abs((hero.x-cx)*density-w/2)<=.500001);
        assert.ok(Math.abs((hero.y-cy)*density-h/2)<=.500001);
      }
    }
  }
});

test('the camera stops independently at each map edge', () => {
  const view=(x,y)=>centeredView({x,y},640,360,2000,1200,3);
  assert.deepEqual(view(112,430),{cx:0,cy:250});
  assert.deepEqual(view(1925,430),{cx:1360,cy:250});
  assert.deepEqual(view(900,46),{cx:580,cy:0});
  assert.deepEqual(view(900,1164),{cx:580,cy:840});
  assert.deepEqual(view(321,181),{cx:1,cy:1});
});

test('custom map bounds and views larger than the scene', () => {
  const hero={x:460,y:10};
  assert.deepEqual(centeredView(hero,640,360,1400,900,2,-90),{cx:140,cy:-90});
  assert.deepEqual(centeredView(hero,640,360,1400,900,2,36),{cx:140,cy:36});
  assert.deepEqual(centeredView({x:29,y:14},640,360,1400,900,2,16,-43),{cx:-43,cy:16});
  assert.deepEqual(centeredView(hero,640,1080,1400,900,2),{cx:140,cy:-90});
  const {cy}=centeredView(hero,640,360,1400,386.2,2,26.1);
  assert.ok(cy>=26.1 && cy+360<=386.2);
});

test('forest guardians start in view with a centered player and room below the HUD', async () => {
  const {courtView}=await import('../src/tower/bamboo-court.js');
  const {towerStart,createTowerBattle}=await import('../src/tower/enemies.js');
  for(const floor of [2,9,10]) {
    const [x,y]=towerStart(floor);
    const {enemies}=createTowerBattle(floor);
    for(const [w,h] of [[844,390],[667,375],[1440,850],[1920,1080]]) {
      const {cx,cy,density}=courtView(w,h,{x,y});
      assert.ok(Math.abs((x-cx)*density-w/2)<=.500001);
      assert.ok(Math.abs((y-cy)*density-h/2)<=.500001);
      for(const boss of enemies) {
        const gap=Math.hypot(x-boss.x,y-boss.y);
        const offsets={jade:[236,28],ivory:[244,53],king:[184,49],cobra:[244,0]};
        assert.equal(gap,Math.hypot(...offsets[boss.kind]));
        if(floor===9) assert.equal(boss.x<x,boss.kind==='jade');
        assert.ok((boss.y-cy-boss.radius*2-12)*density>h*.16);
        assert.ok((boss.y-cy+boss.radius)*density<h*.8);
      }
    }
  }
});
