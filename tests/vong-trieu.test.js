import assert from 'node:assert/strict';
import {test} from 'node:test';
import {bell,buildings,frontagePaths,landmarks,quay,riverAt,spawn,stairs,walkable} from '../src/maps/vong-trieu/layout.js';

function reachable(open) {
  const points=[spawn],seen=new Set([spawn.join()]),step=7;
  for(let i=0;i<points.length;i++){
    const [x,y]=points[i];
    for(const [dx,dy] of [[step,0],[-step,0],[0,step],[0,-step]]){
      const target=[x+dx,y+dy],key=target.join();
      if(seen.has(key)||!walkable(...target,open)) continue;
      seen.add(key);
      points.push(target);
    }
  }
  return points;
}

test('The wharf is accessible before the floodway unlocks',()=>{
  const points=reachable(false);
  for(const item of landmarks.slice(0,2)){
    assert.ok(points.some(([x,y])=>Math.hypot(x-item.x,y-item.y)<32),item.id);
  }
  assert.ok(points.every(([,y])=>y<stairs.bottom));
  const y=stairs.bottom-10;
  assert.ok(!walkable(stairs.x,y,false));
  assert.ok(riverAt(stairs.x,y,false));
});

test('The open sluice connects the stairs, dry bed and bell from the town',()=>{
  const points=reachable(true);
  const marker=landmarks.find(item=>item.id==='bell');
  assert.ok(points.some(([x,y])=>Math.hypot(x-marker.x,y-marker.y)<32));
  for(let y=stairs.top;y<stairs.bottom;y+=5) assert.ok(walkable(stairs.x,y,true),`stairs at ${y}`);
  assert.ok(!riverAt(marker.x,marker.y,true));
  assert.ok(!walkable(bell.x,bell.y,true));
  assert.ok(!walkable(135,947,true));
  assert.ok(riverAt(135,947,true));
});

test('The town gate has a continuous passage and both market rows can reach the square',()=>{
  const [gate]=buildings;
  for(let y=gate.y-29;y<gate.y+24;y++){
    for(const x of [gate.x-22,gate.x,gate.x+22]) assert.ok(walkable(x,y,false));
  }
  assert.ok(!walkable(gate.x-48,gate.y-6,false));
  assert.ok(!walkable(gate.x+48,gate.y-6,false));
  for(let x=320;x<=1160;x+=5) assert.ok(walkable(x,496,false),`market crossing at ${x}`);
});

test('The quay sits on the dry bank and leaves just the stairs open toward the river',()=>{
  for(let i=1;i<quay.length;i++){
    const [x1,y1]=quay[i-1],[x2,y2]=quay[i];
    const x=(x1+x2)/2,y=(y1+y2)/2;
    assert.ok(!riverAt(x,y-2,false),`dry side of quay at ${x}`);
    if(x>stairs.x-stairs.width/2 && x<stairs.x+stairs.width/2){
      assert.ok(walkable(x,y+5,false));
    }else{
      assert.ok(riverAt(x,y+2,false));
      assert.ok(!walkable(x,y+2,false));
    }
  }
  for(const path of frontagePaths) for(let i=1;i<path.length;i++){
    const [x,y]=path[i],[previousX,previousY]=path[i-1];
    assert.ok(x===previousX||y===previousY,`frontage corner at ${x},${y}`);
  }
});
