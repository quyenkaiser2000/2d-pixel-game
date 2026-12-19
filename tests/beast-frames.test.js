import test from 'node:test';
import assert from 'node:assert/strict';
import {regalia,train,swordWheel} from '../src/characters/beast-frames.js';
import {directions} from '../src/characters/directions.js';
import {drawTiger} from '../src/characters/tiger-art.js';
import {tigerReady} from '../src/characters/tiger-loader.js';
import {tigerMountIds} from '../src/characters/tiger.js';
import {tigerAtlasNames} from '../src/characters/mounts.js';

const art={width:600,height:1200};
function context(draws) {
  return new Proxy({
    globalAlpha:1,getTransform:()=>({a:1,b:0,c:0,d:1,e:0,f:0}),
    drawImage(image,...args){
      assert.ok(args.every(Number.isFinite));
      if(image===art) {
        const [x,y,w,h]=args;
        assert.ok(x>=0&&y>=0&&x+w<=art.width&&y+h<=art.height);
      }
      draws.push([image,...args]);
    }
  },{get:(obj,key)=>obj[key]??(()=>{})});
}
test('Mỗi nhánh dùng họa tiết riêng trên cả tám hướng và hai bậc',()=>{
 for(const direction of Object.keys(directions).map(Number)){
  const designs=new Set(),extensions=new Set();
  for(const kind of ['deer','crane','kun','tiger']) for(const ridePath of [1,2]){
   for(const tier of [4,5]){
    const draws=[],ctx=context(draws),actor={direction,ridePath,stride:1};
    regalia(ctx,art,actor,kind,tier,0,-50,1,false);
    assert.ok(draws.length);
    designs.add(draws[0].slice(1,5).join());
    draws.length=0;
    if(kind==='tiger') swordWheel(ctx,art,actor,tier,-50,1,false);
    else train(ctx,art,actor,kind,tier,0,-50,1,false);
    if(tier===5) extensions.add(draws[0].slice(1,5).join());
    else assert.equal(draws.length,kind==='tiger'?1:0);
   }
  }
  assert.equal(designs.size,8);
  assert.equal(extensions.size,8);
 }
});
test('Hổ phân nhánh chỉ dùng thân không cánh, kiếm luân và giáp vai, giữ người cưỡi',()=>{
 const sheets={[tigerAtlasNames[1]]:'wingless',tigerEffects:'seal',tigerRiders:'rider',branchRegalia:art};
 for (const mounted of tigerMountIds.slice(3)) for(const ridePath of [1,2]){
  assert.ok(tigerReady(sheets,mounted,true,ridePath));
  for(const direction of Object.keys(directions).map(Number)) for(const stride of [0,1]) {
   const draws=[];
   drawTiger(context(draws),sheets,{mounted,ridePath,direction,stride,player:{}},1,false);
   for(const image of ['wingless','rider']) assert.ok(draws.some(d=>d[0]===image));
   assert.ok(draws.filter(d=>d[0]===art).length>=2);
  }
 }
});

test('Đổi từ đứng sang chạy không làm phụ kiện nhảy pha',async()=>{
  const {ornamentTime}=await import('../src/characters/ride-evolution.js');
  const actor={stride:0};
  ornamentTime(actor,900,false);
  const before=ornamentTime(actor,900.05,false);
  actor.stride=1;
  assert.equal(ornamentTime(actor,900.05,false),before);
  const after=ornamentTime(actor,900.066,false);
  assert.ok(after>before && after-before<=.0161);
  assert.equal(ornamentTime(actor,901,true),0);
});
