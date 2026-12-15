import assert from 'node:assert/strict';
import {test} from 'node:test';
import {centeredView} from '../src/engine/player-camera.js';
import {citadelFraming} from '../src/maps/tong-mon/thien-mon-hall.js';
import {skyHeight} from '../src/maps/tong-mon/citadel-sky.js';
import {citadelView,courtAxis,hallCliff,mainHallWidth,mainHallY,summitBounds} from '../src/maps/tong-mon/plaza-layout.js';
import {mapWidth,mapHeight} from '../src/maps/tong-mon/layout.js';

const roof=citadelView.doorY-skyHeight;
const hall={x:courtAxis,y:mainHallY,w:mainHallWidth,h:mainHallY-roof,anchor:0};

test('The whole palace clears the map header and the hero clears the controls on the citadel stair',()=>{
  for(const [width,height,safeFeet,safeRoof] of [[640,360,.75,.04],[720,360,.71,.1],[560,360,.68,.14]]) {
    for(const y of [citadelView.doorY,470,530,586,602,623]) {
      const {atHall,hallZoom,lookUp,northLimit}=citadelFraming({width,height},hall,y,1,safeFeet,safeRoof);
      assert.equal(atHall,1);
      const zoom=Math.min(.6,hallZoom);
      const {cx,cy}=centeredView({x:courtAxis,y:y-height/zoom*lookUp},
        width/zoom,height/zoom,mapWidth,mapHeight,zoom*3,northLimit);
      assert.ok((roof-cy)*zoom>=height*safeRoof-.5,`crest at ${y}`);
      assert.ok((y-cy)*zoom<=height*safeFeet+.5,`hero at ${y}`);
      assert.ok(courtAxis-hall.w/2>cx && courtAxis+hall.w/2<cx+width/zoom);
    }
  }
});

test('The citadel camera releases when leaving by a side passage or descending to the ritual court',()=>{
  for(const [y,central] of [[595,0],[720,0],[790,1],[972,1]]) {
    const view=citadelFraming({width:640,height:360},hall,y,central,.75,.04);
    assert.equal(view.atHall,0);
    assert.equal(view.lookUp,0);
    assert.ok(view.northLimit===0);
  }
});

test('The high pass and outer ridges are in view without changing the cliff foot',()=>{
  assert.equal(summitBounds.y+summitBounds.h,hallCliff.y+hallCliff.h);
  assert.equal(summitBounds.x+summitBounds.w/2,courtAxis);
  const width=640,height=360;
  for(const y of [citadelView.doorY,530,585,623]) {
    const {hallZoom,lookUp,northLimit}=citadelFraming({width,height},hall,y,1,.75,.04);
    const zoom=Math.min(.6,hallZoom);
    const {cx,cy}=centeredView({x:courtAxis,y:y-height/zoom*lookUp},
      width/zoom,height/zoom,mapWidth,mapHeight,zoom*3,northLimit);
    assert.ok(cy>=summitBounds.y && cy<=-163,`mountain above the halo at ${y}`);
    assert.ok(cx<courtAxis-721 && cx+width/zoom>courtAxis+721,`flanking ridges at ${y}`);
  }
});
