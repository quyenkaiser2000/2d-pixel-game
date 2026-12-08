import test from 'node:test';
import assert from 'node:assert/strict';
import {createSwordsman} from '../src/characters/swordsman.js';
import {
  canWalk,cliffFootAt,mapHeight,mapWidth,movementSpeedAt,spawn,waterAt,waterDepthAt
} from '../src/maps/lien-vu/layout.js';

test('The expanded lotus basin covers about four fifths of the map and its water is walkable',()=>{
  assert.ok(mapWidth*mapHeight>2.25*1728*1264);
  let total=0,wet=0,walkableWater=0;
  for(let y=10;y<mapHeight;y+=20) for(let x=10;x<mapWidth;x+=20){
    total++;
    if(!waterAt(x,y)) continue;
    wet++;
    if(canWalk(x,y)) walkableWater++;
  }
  assert.ok(wet/total>.77 && wet/total<.82);
  assert.ok(walkableWater/wet>.99);
});

test('Players can wade from the dock to the waterfall and cross a shoal on two sides',()=>{
  assert.equal(waterDepthAt(...spawn),0);
  for(let y=spawn[1];y>=310;y-=5) assert.ok(canWalk(spawn[0],y),`northbound at y=${y}`);
  assert.equal(waterDepthAt(spawn[0],1750),1);
  assert.equal(waterDepthAt(1400,288),0);
  for(const y of [1260,1320]){
    for(let x=1870;x<=2180;x+=3) assert.ok(canWalk(x,y),`eastbound at ${x},${y}`);
    assert.equal(waterDepthAt(1945,y),0);
    assert.equal(waterDepthAt(1860,y),1);
    assert.equal(waterDepthAt(2180,y),1);
  }
  for(const x of [100,610,1300,1572,2400]) assert.equal(canWalk(x,cliffFootAt(x)-2),false);
});

test('Walking speed is standard on land and drops in the visibly deeper channels',()=>{
  const axes=()=>({x:1,y:0});
  for(const [start,depth,scale] of [[spawn,0,1],[[1310,1690],1,.8],[[1800,1000],2,.65]]){
    const character=createSwordsman(start,canWalk,()=>false,{axes},undefined,undefined,movementSpeedAt);
    assert.equal(waterDepthAt(...start),depth);
    character.move(.05);
    assert.ok(Math.abs(character.hero.x-start[0]-136.5*.05*scale)<1e-8);
  }
  const character=createSwordsman(spawn,canWalk,()=>false,{axes});
  character.move(.05);
  assert.ok(Math.abs(character.hero.x-spawn[0]-136.5*.05)<1e-8);
});
