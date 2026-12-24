import test from 'node:test';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {readFileSync} from 'node:fs';
import {createIsland,mapHeight,mapWidth,walkSurvey} from '../src/maps/tran-uyen/layout.js';
import {groundFile,packSurvey,readSurvey} from '../scripts/tran-uyen-ground.mjs';

test('Địa hình Trấn Uyên tính sẵn khớp với đảo dựng trực tiếp',()=>{
  const island=createIsland();
  assert.ok(gunzipSync(readFileSync(groundFile)).equals(packSurvey(island.survey())),
    'Địa hình đã đổi. Chạy lại: node scripts/tran-uyen-ground.mjs');
  const canWalk=walkSurvey(readSurvey());
  let open=0;
  for(let y=-20;y<mapHeight+20;y+=17.3)for(let x=-20;x<mapWidth+20;x+=15.7){
    const walkable=canWalk(x,y);
    if(walkable!==island.canWalk(x,y))assert.fail(`Khác nhau tại ${x},${y}`);
    if(walkable)open++;
  }
  assert.ok(open>10_000);
});
