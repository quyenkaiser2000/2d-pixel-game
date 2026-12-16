import assert from 'node:assert/strict';
import {test} from 'node:test';
import {herbBeds,herbChannels,herbCulverts,herbGardenBasins,herbGardenDrains,
  herbGardenIntakes,herbGardenSluices,herbGardenTiers,herbGardenWaterCovers,herbOverflowMouth} from '../src/maps/tong-mon/herb-garden-layout.js';
import {herbHallCanalCrossing} from '../src/maps/tong-mon/herb-hall-layout.js';
import {herbBrook,valleySolidAt} from '../src/maps/tong-mon/valley-layout.js';

const covered=(u,v)=>herbGardenWaterCovers.some(({x,y,w,h})=>u>=x && u<=x+w && v>=y && v<=y+h);
const feeders=herbChannels.filter(c=>c.role==='feeder');

test('Each spring runs out to its own bank and downhill to a drain, with a western overflow to the brook',()=>{
  assert.equal(feeders.length,2);
  assert.equal(new Set(feeders.map(f=>f.points.at(-1)[0])).size,2);
  for(const {x,y,bank} of herbGardenBasins) {
    const main=feeders.find(({points})=>points[0][0]===x);
    const drain=herbGardenDrains.find(sink=>sink.x===bank);
    assert.deepEqual(main.points,[[x,y],[bank,y],[bank,drain.y]]);
    assert.ok(covered(x,y) && covered(bank,drain.y));
    let surface=y;
    for(const tier of herbGardenTiers) {
      const drop=herbGardenSluices.find(s=>s.x===bank && s.y>=tier.top && s.y<tier.front);
      assert.ok(drop.y>surface);
      assert.equal(drop.depth,tier.depth);
      surface=drop.y+drop.depth;
      assert.ok(covered(bank,drop.y) && covered(bank,surface));
    }
    assert.ok(drain.y>surface);
  }
  const {points}=herbChannels.find(c=>c.role==='overflow');
  const west=feeders.map(f=>f.points[1]).sort(([a],[b])=>a-b)[0];
  assert.deepEqual(points[0],west);
  assert.deepEqual(points.at(-1),herbBrook[0]);
  for(let i=1;i<points.length;i++) assert.ok(points[i][1]>=points[i-1][1]);
});

test('The overflow enters the east face horizontally and meets the brook beneath the walkable L-shaped bridge',()=>{
  const {points,width}=herbChannels.find(c=>c.role==='overflow');
  const {x,y}=herbOverflowMouth,deck=herbHallCanalCrossing;
  const half=(width+11)/2; // Include the stone coping on both banks.
  assert.equal(x,deck.x+deck.w);
  assert.ok(y-half>=deck.y && y+half<=deck.y+deck.h);
  const i=points.findIndex(([u])=>u<x);
  assert.ok(i>0 && points[i-1][0]>x);
  assert.equal(points[i-1][1],y);
  assert.equal(points[i][1],y);
  for(let v=deck.y;v<=deck.y+deck.h;v++) {
    for(let u=deck.x;u<=deck.x+deck.w;u+=2) assert.equal(valleySolidAt(u,v),false);
  }
  assert.equal(valleySolidAt(...herbBrook[0]),false);
  assert.equal(valleySolidAt(...herbBrook.at(-1)),true);
});

test('Every bed has a dedicated branch entering its soil from the high side before the next drop',()=>{
  const branches=herbChannels.filter(c=>c.role==='branch');
  assert.equal(branches.length,herbBeds.length);
  const fed=new Set();
  for(const [i,bed] of herbBeds.entries()) {
    const {x,y,bank,outlet}=herbGardenIntakes[i];
    const channel=branches.find(c=>c.points[0][0]===bank && c.points[0][1]===y);
    assert.deepEqual(channel.points.at(-1),[outlet,y]);
    assert.ok(Math.abs(outlet-bed.x)<bed.w/2-6);
    assert.ok(Math.abs(x-bed.x)>Math.abs(outlet-bed.x));
    assert.ok(Math.abs(bank-bed.x)>bed.w/2 && (bank-x)*(x-outlet)>0);
    assert.ok(y>bed.y-bed.h/2 && y<bed.y);
    assert.ok(covered(x,y));
    const tier=herbGardenTiers[bed.kind];
    const feeder=feeders.find(c=>c.points[1][0]===bank);
    assert.ok(y>Math.max(feeder.points[1][1],tier.top) && y<tier.front);
    fed.add(channel);
  }
  assert.equal(fed.size,herbBeds.length);
});

test('Water lands below each wall lip before the next paved crossing, with no highlights over the deck',()=>{
  for(const [i,tier] of herbGardenTiers.slice(0,-1).entries()) {
    assert.equal(tier.front+tier.depth,herbGardenTiers[i+1].top);
    for(const {bank} of herbGardenBasins) {
      const bridge=herbCulverts.find(c=>c.x+c.w/2===bank && c.y===tier.front+tier.depth);
      const drop=herbGardenSluices.find(s=>s.x===bank && s.y>=tier.top && s.y<tier.front);
      assert.ok(drop.y+drop.depth+2<bridge.y);
      for(let v=bridge.y;v<=bridge.y+bridge.h;v++) {
        for(const dx of [-5,0,5]) assert.ok(covered(bank+dx,v));
      }
      const next=herbGardenIntakes.find(p=>p.bank===bank && p.y>bridge.y);
      assert.ok(!covered(bank,(bridge.y+bridge.h+next.y)/2));
    }
  }
});
