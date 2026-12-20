import assert from 'node:assert/strict';
import {test} from 'node:test';
import {conMount} from '../src/characters/mounts.js';
import {createSwordsman} from '../src/characters/swordsman.js';
import {createAutoRun,findWalkingRoute} from '../src/engine/walking-route.js';
import {sites} from '../src/maps/tong-mon/layout.js';
import {createSceneryCollision} from '../src/maps/tong-mon/scenery-collision.js';

const world={
  mapWidth:200,mapHeight:160,
  canWalk:(x,y)=>x>=4 && x<=196 && y>=4 && y<=156 && !(x>=87 && x<=108 && y<102)
};

test('Auto-run uses a clear detour and stops at the selected map point',async()=>{
  const autoRun=createAutoRun(world);
  const character=createSwordsman([40,32],world.canWalk,()=>false,{axes:()=>({x:0,y:0})},
    undefined,undefined,()=>.65,autoRun);
  const {hero}=character;
  assert.ok(await autoRun.goTo(hero,151,35));
  let lowest=hero.y;
  for(let i=0;i<500 && hero.destination;i++){
    character.move(1/60);
    assert.ok(world.canWalk(hero.x,hero.y));
    lowest=Math.max(lowest,hero.y);
  }
  assert.ok(lowest>=102);
  assert.ok(Math.hypot(hero.x-151,hero.y-35)<.2);
  assert.equal(hero.destination,undefined);
});

test('Clicking an obstacle selects nearby ground, while manual movement cancels auto-run',async()=>{
  const autoRun=createAutoRun(world);
  let dx=0;
  const character=createSwordsman([40,32],world.canWalk,()=>false,{axes:()=>({x:dx,y:0})},
    undefined,undefined,undefined,autoRun);
  const {hero}=character;
  assert.ok(await autoRun.goTo(hero,92,33));
  assert.ok(world.canWalk(hero.destination.x,hero.destination.y));
  dx=-1;
  character.move(1/60);
  assert.equal(hero.destination,undefined);
  assert.ok(hero.x<40);
});

test('Manual movement and auto-run use the same terrain speed', async()=>{
  const autoRun=createAutoRun(world);
  let dx=1;
  const character=createSwordsman([40,124],world.canWalk,()=>false,{axes:()=>({x:dx,y:0})},
    undefined,undefined,()=>.8,autoRun);
  const {hero}=character;
  const step=()=>{
    const x=hero.x;
    character.move(.1);
    return hero.x-x;
  };
  const walking=step();
  assert.ok(Math.abs(walking-98.28*.8*.1)<1e-8);
  dx=0;
  assert.ok(await autoRun.goTo(hero,150,124));
  assert.ok(Math.abs(step()-walking)<1e-8);
  for(let i=0;i<120 && hero.destination;i++) character.move(1/60);
  assert.deepEqual([hero.x,hero.y],[150,124]);
  hero.mounted=conMount.id;
  dx=-1;
  assert.ok(Math.abs(step()+136.5*.8*.1*1.5)<1e-8);
});

test('A separated area with no opening does not create a route',async()=>{
  const sealed={...world,canWalk:(x,y)=>world.canWalk(x,y) && (x<87 || x>108)};
  const route=await findWalkingRoute(sealed,{x:40,y:32},{x:152,y:32});
  assert.equal(route,null);
});

test('Quest routes stop within reach and reject a fallback outside interaction range', async()=>{
  const autoRun=createAutoRun(world);
  const character=createSwordsman([40,124],world.canWalk,()=>false,{axes:()=>({x:0,y:0})},
    undefined,undefined,undefined,autoRun);
  const {hero}=character;
  assert.ok(await autoRun.goTo(hero,112,124,{arrivalRadius:16}));
  assert.deepEqual(hero.destination,{x:97,y:124});
  for(let i=0;i<120 && hero.destination;i++) character.move(1/60);
  assert.deepEqual([hero.x,hero.y],[97,124]);
  assert.ok(await autoRun.goTo(hero,112,124,{arrivalRadius:16}));
  assert.equal(hero.destination,undefined);
  assert.equal(await autoRun.goTo(hero,97,40,{arrivalRadius:6}),false);
  assert.equal(hero.destination,undefined);
});

test('Auto-run clears the outer footing at the great Tông Môn gate',async()=>{
  const gate=sites.find(site=>site.type==='gate' && site.style==='great');
  const solid=createSceneryCollision([gate]);
  const gateWorld={mapWidth:1860,mapHeight:gate.y+66,canWalk:(x,y)=>!solid(x,y)};
  const autoRun=createAutoRun(gateWorld);
  const character=createSwordsman([1556.313,gate.y+23.379],gateWorld.canWalk,()=>false,
    {axes:()=>({x:0,y:0})},undefined,undefined,undefined,autoRun);
  const {hero}=character;
  assert.ok(await autoRun.goTo(hero,1587,gate.y-14));
  for(let i=0;i<180 && hero.destination;i++) character.move(1/30);
  assert.deepEqual([hero.x,hero.y],[1587,gate.y-14]);
  assert.equal(hero.destination,undefined);
});

test('The five eight-frame outfits cover the Tông Môn reference distance in 2.5 seconds',()=>{
  for (const [appearance,skin] of [
    ['male','lam-phong'],['male','default'],['female','default'],
    ['female','nguyet-hoa'],['female','truc-anh']
  ]) {
    const actor=createSwordsman([0,0],()=>true,()=>false,{axes:()=>({x:1,y:0})});
    Object.assign(actor.hero.player,{appearance,skin});
    for (let frame=0;frame<75;frame++) actor.move(1/30);
    assert.ok(Math.abs(actor.hero.x-245.7)<1e-6,skin);
    assert.equal(actor.hero.stride,actor.hero.x);
  }
});

test('Reconciliation just after a turn cannot send the hero back to the previous waypoint',async()=>{
  const run=createAutoRun(world);
  const character=createSwordsman([40,32],world.canWalk,()=>false,{axes:()=>({x:0,y:0})},
    undefined,undefined,undefined,run);
  const {hero}=character;
  assert.ok(await run.goTo(hero,151,35));
  const first=run.target(hero);
  const duration=Math.hypot((first.x-hero.x)/98.28,(first.y-hero.y)/73.44);
  character.move(.01);
  const [second]=character.walkIntent.ahead;
  character.move(duration-.01+.005);
  assert.deepEqual(character.walkIntent.to,second);
  const gap=()=>Math.hypot((hero.x-first.x)/98.28,(hero.y-first.y)/73.44);
  assert.ok(Math.abs(gap()-.005)<1e-6);
  hero.y+=.1;
  character.move(1/60);
  assert.deepEqual(character.walkIntent.to,second);
  assert.ok(gap()>.015);
});
