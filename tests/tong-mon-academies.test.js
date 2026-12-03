import assert from 'node:assert/strict';
import {test} from 'node:test';
import {
  islandCompoundSolidAt,islandCompounds,islandMarkers,islandStructures,islandWaterAt,libraryPond,
  onSwordBed,pointInOutline
} from '../src/maps/tong-mon/island-layout.js';
import {createLand,guides,roads,segments,trainingLocations} from '../src/maps/tong-mon/layout.js';

test('Tông Môn academies have continuous approaches at both bridge entrances',()=>{
  const land=createLand();
  const routes=roads.filter(road=>road.surface==='library'||road.points[0][0]===1012);
  assert.ok(routes.length>=5);
  for(const road of routes) for(const section of segments(road.points)) {
    const {ax,ay,dx,dy,length}=section;
    for(let dist=0;dist<=length;dist+=2) {
      const x=ax+dx*dist/length,y=ay+dy*dist/length;
      const label=`Approach must be clear at ${x.toFixed(1)}, ${y.toFixed(1)}`;
      assert.ok(land.bridgeAt(x,y)||land.marginAt(x,y)>=5,label);
      assert.ok(!land.bridgeRailAt(x,y),label);
      assert.ok(!islandCompoundSolidAt(x,y) && !islandWaterAt(x,y,4) && !onSwordBed(x,y,2),label);
      assert.ok(islandMarkers.every(marker=>Math.abs(x-marker.x)>=9 || Math.abs(y-marker.y)>=5),label);
    }
  }
  const {outline}=islandCompounds.sword;
  for(const [x,y] of trainingLocations) {
    assert.ok(pointInOutline(x,y+30,outline));
    assert.ok(!islandCompoundSolidAt(x,y+30));
  }
  const librarian=guides.find(guide=>guide.id==='librarian');
  assert.ok(pointInOutline(librarian.x,librarian.y,islandCompounds.library.outline));
  assert.ok(!islandCompoundSolidAt(librarian.x,librarian.y));
});

test('Pond outline and roof footing block only their visible footprints',()=>{
  const {x,y,outline}=libraryPond;
  assert.ok(islandWaterAt(x,y));
  assert.ok(outline.every(([px,py])=>islandWaterAt(px,py,4)));
  assert.ok(!islandWaterAt(x,y+100,4));
  for(const [px,py] of [[3394,614],[3438,646],[3533,614],[3578,646]]) {
    assert.ok(!islandCompoundSolidAt(px,py));
  }
  for(const structure of islandStructures) {
    if(structure.wall) {
      assert.ok(islandCompoundSolidAt(structure.x,structure.y-7));
      assert.ok(!islandCompoundSolidAt(structure.x,structure.y+7));
    } else {
      assert.ok(structure.posts.every(post=>islandCompoundSolidAt(post.x,post.y)));
      assert.ok(!islandCompoundSolidAt(structure.x,structure.y-8));
    }
  }
});
