import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as forest from '../src/maps/van-moc/layout.js';
import {findWalkingRoute} from '../src/engine/walking-route.js';
import {trialSpawns,trialById} from '../src/maps/trials.js';
import {sharedPveMaps} from '../src/maps/shared-pve.js';

test('Vạn Mộc · đường đi đến từng bãi và hai lối vào Cổ Thụ',async()=>{
  const mobs=trialSpawns(trialById.get('van-moc')),boss=mobs.pop();
  const {spawn,canWalk,mapWidth,mapHeight}=forest;
  const start={x:spawn[0],y:spawn[1]};
  assert.deepEqual(sharedPveMaps.get('van-moc').spawn,spawn);
  assert.equal(mobs.length,47);
  for(const {x,y} of mobs)assert.ok(canWalk(x,y),[x,y].join());
  const seen=new Set(),todo=[spawn];
  for(let i=0;i<todo.length;i++){
    const [x,y]=todo[i];
    for(const [u,v] of [[x-8,y],[x+8,y],[x,y-8],[x,y+8]]){
      const key=u+mapWidth*v;
      if(!seen.has(key)&&canWalk(u,v)){seen.add(key);todo.push([u,v]);}
    }
  }
  for(const {x,y} of mobs)assert.ok(seen.has((x-x%8)+mapWidth*(y-y%8)),[x,y].join());
  assert.ok(!canWalk(boss.x,boss.y));
  for(const [x,y,w] of forest.gates){
    const outside={x:x+(w?0:45),y:y+(w?45:0)};
    assert.ok(!canWalk(x-(w?0:4),y-(w?4:0)));
    assert.ok(await findWalkingRoute({canWalk,mapWidth,mapHeight},start,outside));
    assert.ok(await findWalkingRoute(sharedPveMaps.get('van-moc'),outside,boss));
  }
  for(const [x,y] of forest.bridges){
    assert.ok(canWalk(x,y));assert.ok(!canWalk(x,y+105));
  }
  assert.ok(!canWalk(1550,2600));
  for(const {x,y} of forest.markers)assert.ok(canWalk(x,y,true));
});
