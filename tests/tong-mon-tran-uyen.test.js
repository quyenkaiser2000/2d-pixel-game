import assert from 'node:assert/strict';
import {test} from 'node:test';
import {sacredPlantings} from '../src/maps/tong-mon/forest-layout.js';
import {sealGate,sealNorthStair,sealTerraceStair} from '../src/maps/tong-mon/island-layout.js';
import {createLand,guides,sites,stairAt,stairPitch} from '../src/maps/tong-mon/layout.js';
import {createSectWalkability} from '../src/maps/tong-mon/map.js';
import {canGrowWildPlant} from '../src/maps/tong-mon/planting-layout.js';
import {createSceneryCollision} from '../src/maps/tong-mon/scenery-collision.js';
import {sealPlanting} from '../src/maps/tong-mon/seal-groves.js';
import {wards} from '../src/maps/tong-mon/seal-wards.js';
import {sealPathRows,sealPaths} from '../src/maps/tong-mon/tran-uyen-ground.js';

const land=createLand();
const solidAt=createSceneryCollision([
  ...sites,...wards,...sealPlanting,...sacredPlantings.map(tree=>({...tree,type:'tree'}))
]);
const walk=createSectWalkability(land,solidAt);

// Sample between the actual projected slab joints, including the bends near
// the western wall and the narrow passage beside Huyết Phong's root bed.
function checkLane(name,points) {
  for(let i=1;i<points.length;i++) {
    const [x,y]=points[i-1],dx=points[i][0]-x,dy=points[i][1]-y;
    const length=Math.hypot(dx,dy),steps=Math.ceil(length);
    for(let k=0;k<=steps;k++) for(const offset of [-6,0,6]) {
      const px=x+dx*k/steps-dy*offset/length,py=y+dy*k/steps+dx*offset/length;
      assert.ok(walk(px,py),`${name} obstructed at ${px},${py}`);
    }
  }
}

test('Trấn Uyên keeps both approaches and the entire perimeter trail clear',()=>{
  for(const [name,route] of Object.entries(sealPaths)) {
    const rows=sealPathRows(route,name.endsWith('Trail')?15:17);
    checkLane(name,rows.map(row=>row()));
  }
  const {x,y}=guides.find(guide=>guide.id==='warden');
  const crossing=sealGate.y+8;
  checkLane('Hộ pháp',[[sealGate.x,crossing],[x,crossing],[x,y]]);
});

test('Trấn Uyên stair collision follows the two raised flights and their solid side caps',()=>{
  for(const stair of [sealNorthStair,sealTerraceStair]) {
    const {x,top,bottom,width}=stair;
    assert.equal(stairPitch(stair),stair.run);
    checkLane('stair',[[x,top-12],[x,bottom+22]]);
    for(let y=top+1;y<bottom;y++) {
      assert.equal(stairAt(x,y),stair);
      for(const side of [-1,1]) {
        assert.ok(!walk(x+side*(width/2+3),y));
        assert.ok(walk(x+side*(width/2-10),y));
      }
    }
  }
});

test('Trấn Uyên has rooted trees and solid fixtures while low ferns remain passable',()=>{
  for(const {x,y,type} of sealPlanting) {
    assert.ok(canGrowWildPlant(land,x,y,14),`plant at ${x},${y}`);
    assert.equal(walk(x,y),type==='shrub',`plant collision at ${x},${y}`);
  }
  for(const {x,y} of wards) {
    assert.ok(land.marginAt(x,y)>10);
    assert.ok(solidAt(x,y));
  }
});
