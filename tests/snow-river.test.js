import test from 'node:test';
import assert from 'node:assert/strict';
import {createMap} from '../src/maps/snow-forest.js';
import {frozenCrossings,snowRoutes,landmarks,snowLocation,trailSigns} from '../src/maps/snow-expansion.js';
import {bankWidth,downstream,openWidth,passBridge,riverLength,riverX} from '../src/maps/snow-river.js';
import {mapMarkers} from '../src/maps/minimap-markers.js';

const world=createMap();

test('The river runs diagonally across the forest and follows a continuous open channel',()=>{
  const {mapHeight:h,mapWidth:w}=world;
  assert.ok(riverX(h)-riverX(0)>w*.76);
  let area=0;
  for(let y=0;y<h;y++) {
    const x=riverX(y),bank=bankWidth(y),wet=openWidth(y);
    assert.ok(x>bank && x+bank<w && bank>wet && wet>0);
    assert.ok(Math.abs(riverX(y+.5)-x)<4);
    area+=x;
    if(y<20 || y>h-18 || [world.bridgeY,...frozenCrossings].some(v=>Math.abs(y-v)<=13) ||
      Math.abs(y-passBridge.y)<=passBridge.halfLength) continue;
    for(const side of [-1,1]) {
      assert.ok(world.atOpenRiver(x+side*(wet-1),y));
      assert.ok(!world.atOpenRiver(x+side*(wet+1),y));
      assert.ok(!world.canWalk(x+side*(bank-1),y));
    }
  }
  assert.ok(area/(w*h)>.39 && area/(w*h)<.61);
  for(let d=0;d<riverLength;d+=.5) {
    const [x,y]=downstream(d,.7);
    assert.ok(Math.abs(x-riverX(y))<openWidth(y));
  }
  assert.deepEqual(downstream(0,.5),downstream(riverLength,.5));
});

test('Every road has a continuous walking lane through the bends and across the new river',()=>{
  for(const route of snowRoutes(riverX)) for(let i=1;i<route.length;i++) {
    const [a,b]=route[i-1],[x,y]=route[i];
    const length=Math.ceil(Math.hypot(x-a,y-b));
    for(let j=0;j<=length;j++) {
      const u=a+(x-a)*j/length,v=b+(y-b)*j/length;
      for(const [dx,dy] of [[0,0],[-4,0],[4,0],[0,-4],[0,4]]) {
        if(!world.canWalk(u+dx,v+dy)) assert.fail('Road blocked at '+[u+dx,v+dy].join(','));
      }
    }
  }
});

test('The pass bridge meets both banks with dry decks and solid railings',()=>{
  const {x,y,halfWidth,halfLength}=passBridge;
  for(let v=-halfLength;v<=halfLength;v++) for(let u=-halfWidth;u<=halfWidth;u++) {
    assert.ok(world.canWalk(x+u,y+v));
    assert.ok(!world.leavesFootprint(x+u,y+v));
    assert.ok(!world.atOpenRiver(x+u,y+v));
  }
  for(const side of [-1,1]) {
    assert.ok(world.canWalk(x,y+side*(halfLength+5)));
    assert.ok(!world.canWalk(x+side*(halfWidth+2),y));
    assert.ok(world.canWalk(x+side*(halfWidth+2),y,true));
  }
});

test('The old wolf cave has no collider, directions or marker and the lake encounter stays available',()=>{
  const pins=mapMarkers('rung-tuyet',world);
  assert.ok(!landmarks.some(o=>o.type==='cave'));
  assert.ok(!world.objects.some(o=>o.type==='cave'));
  assert.ok(!trailSigns.some(o=>o.boards.some(([s])=>s.includes('Hang sói'))));
  assert.ok(!pins.some(p=>p.name==='Hang Tuyết Lang'));
  assert.notEqual(snowLocation(112,120),'Hang Tuyết Lang');
  assert.ok(world.canWalk(112,120));
  const wolf=pins.find(p=>p.name==='Tuyết Lang');
  assert.ok(wolf && world.onIce(wolf.x,wolf.y));
});
