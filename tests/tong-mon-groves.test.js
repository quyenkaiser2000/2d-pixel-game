import assert from 'node:assert/strict';
import {test} from 'node:test';
import {ascentGroves,ascentTrees} from '../src/maps/tong-mon/ascent-groves.js';
import {ascentShelves,climb} from '../src/maps/tong-mon/ascent-layout.js';
import {groveCover,shedPetals} from '../src/maps/tong-mon/grove-tree-art.js';
import {createLand} from '../src/maps/tong-mon/layout.js';
import {createSectWalkability} from '../src/maps/tong-mon/map.js';
import {sealPlanting} from '../src/maps/tong-mon/seal-groves.js';
import {sealTreeSprite} from '../src/maps/tong-mon/seal-trees.js';
import {towerGroveObstacles} from '../src/tower/groves.js';
import {towerTreeSprite} from '../src/tower/grove-trees.js';

const tower=towerGroveObstacles.filter(item=>item.type==='tree');
const seal=sealPlanting.filter(item=>item.type==='tree');

test('The server blocks the visible roots and keeps the full Sơn Môn climb open',()=>{
  const land=createLand(),walk=createSectWalkability(land);
  for(const {x,y,footprint} of [...ascentTrees,...tower,...seal]) {
    assert.ok(land.marginAt(x,y)>footprint.ry,`root over the edge at ${x},${y}`);
    assert.ok(!walk(x,y),`walkable trunk at ${x},${y}`);
  }
  for(const [x,y,,,scale] of ascentShelves) {
    assert.equal(ascentTrees.filter(t=>t.x===x && t.y===y).length,scale?1:0);
  }
  for(let i=1;i<climb.length;i++) {
    const [x,y]=climb[i-1],[u,v]=climb[i],n=Math.hypot(u-x,v-y);
    for(let k=0;k<=n;k++) {
      const a=x+(u-x)*k/n,b=y+(v-y)*k/n;
      assert.ok(walk(a,b),`blocked stair at ${a},${b}`);
    }
  }
});

test('Cached tree projections follow the wood and leaf clusters at each planting',t=>{
  const original=globalThis.document;
  t.after(()=>{
    if(original===undefined) delete globalThis.document;
    else globalThis.document=original;
  });
  const brush={setTransform(){},beginPath(){},lineTo(){},closePath(){},fill(){},ellipse(){},fillRect(){}};
  globalThis.document={createElement:()=>({getContext:()=>brush})};
  const grove=()=>[...ascentGroves(),...seal.map(tree=>({...tree,...sealTreeSprite(tree)})),
    ...tower.map(tree=>({...tree,...towerTreeSprite(tree)}))];
  const trees=grove(),again=grove();
  for(const [i,tree] of trees.entries()) {
    const {x,y,w,h,anchor,trunk,crownPads}=tree;
    assert.equal(tree.image,again[i].image);
    assert.equal(trunk[0].x,0);
    assert.equal(trunk[0].y,0);
    assert.equal(groveCover(tree,{x,y:y+1}),0);
    assert.equal(groveCover(tree,{x,y:y-3}),1);
    assert.ok(crownPads.length);
    for(const pad of crownPads) {
      assert.ok(Math.abs(pad.x)+pad.rx<w/2 && pad.y+pad.ry<h-anchor,`clipped crown at ${x},${y}`);
      assert.ok(groveCover(tree,{x:x+pad.x,y:y-Math.max(1,pad.y-8)})>.9);
    }
    let flecks=0;
    const g={globalAlpha:.45,fillRect:()=>flecks++};
    shedPetals(g,tree,4,0);
    assert.equal(flecks,0);
    shedPetals(g,tree,4,100);
    assert.equal(flecks>0,tree.kind!=='pine');
    assert.equal(g.globalAlpha,.45);
  }
});
