import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createSwordsman} from '../src/characters/swordsman.js';
import {defaultMount} from '../src/characters/mounts.js';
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

test('Long Lân tăng 25% tốc độ di chuyển tay và tự chạy, xuống thú trở về tốc độ đi bộ', async()=>{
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
  hero.mounted=defaultMount.id;
  assert.ok(Math.abs(step()-walking*1.25)<1e-8);
  dx=0;
  assert.ok(await autoRun.goTo(hero,150,124));
  assert.ok(Math.abs(step()-walking*1.25)<1e-8);
  hero.mounted=undefined;
  assert.ok(Math.abs(step()-walking)<1e-8);
  for(let i=0;i<120 && hero.destination;i++) character.move(1/60);
  assert.deepEqual([hero.x,hero.y],[150,124]);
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
  const gateWorld={mapWidth:1860,mapHeight:1400,canWalk:(x,y)=>!solid(x,y)};
  const autoRun=createAutoRun(gateWorld);
  const character=createSwordsman([1556.313,1357.379],gateWorld.canWalk,()=>false,
    {axes:()=>({x:0,y:0})},undefined,undefined,undefined,autoRun);
  const {hero}=character;
  assert.ok(await autoRun.goTo(hero,1587,1320));
  for(let i=0;i<180 && hero.destination;i++) character.move(1/30);
  assert.deepEqual([hero.x,hero.y],[1587,1320]);
  assert.equal(hero.destination,undefined);
});
