import test from 'node:test';
import assert from 'node:assert/strict';
import {drawDaoEffects} from '../src/effects/dao-fx.js';
const origin={x:50,y:60};
const cast=(action,a='me')=>({origin,action,a,x:186,y:114,targetId:'post',at:0});
const hit=(event,index,at)=>({...event,action:'dao-hit',skill:event.action,index,at});
function render(events,t,reduced=false) {
  const draws=[];
  const pixel={};
  let depth=0;
  const ctx={globalAlpha:1,save(){depth++;},restore(){depth--;},
    translate(x,y){assert.ok(Number.isFinite(x+y));},rotate(a){assert.ok(Number.isFinite(a));},
    drawImage(img,...args){
      assert.equal(img,pixel);
      assert.ok(args.every(Number.isFinite));
      const [x,y,w,h]=args;
      assert.ok(x>=0 && y>=0 && x+w<=1536 && y+h<=752);
      draws.push(y);
    }};
  for (const layer of ['back','front']) {
    drawDaoEffects(ctx,undefined,layer,origin,events,null,reduced,id=>id==='post'?events[0]:origin,null,{pixel},t);
  }
  assert.equal(depth,0);
  return draws;
}
test('Tam Tài chỉ rời trận khi xuất kích, lóe sau khi kiếm đến đích',()=>{
  const e=cast('tam-tai-phi-kiem');
  const shots=[e,hit(e,0,180)];
  assert.equal(render([e],300,true).filter(y=>y===0).length,3);
  assert.equal(render(shots,240,true).includes(80),false);
  assert.equal(render(shots,300,true).includes(80),true);
  assert.equal(render(shots,400,true).filter(y=>y===0).length,2);
  assert.equal(render([e,hit(cast(e.action,'other'),0,180)],400,true).filter(y=>y===0).length,3);
});
test('Truy Tinh chỉ tích dấu của đúng người và mục tiêu, nổ theo sự kiện trúng',()=>{
  const e=cast('truy-tinh-kiem');
  const list=[e,hit(e,0,180),{...hit(e,1,480),targetId:'other'}];
  assert.equal(render(list,740,true).filter(y=>y===0).length,2);
  assert.deepEqual(render(list,1090),[]);
  assert.ok(render([...list,hit(e,3,1040)],1090).length>0);
});
test('Thiên Hà giữ hướng chéo, giảm số sprite ở cấu hình thấp và tan hết sau đợt cuối',()=>{
  for (const sign of [-1,1]) {
    const e={...cast('thien-ha-dao-quyen'),x:sign*155};
    for(const t of [100,350,819,1800,4000,4900]) {
      const low=render([e],t,true);
      assert.ok(low.length>0 && low.length<render([e],t).length);
    }
    assert.deepEqual(render([e],5180),[]);
  }
});

test('Thiên Hà dịch toàn bộ hiệu ứng theo người thi triển, cả khi xem đồng đội',()=>{
  for (const remote of [false,true]) {
    const event=cast('thien-ha-dao-quyen',remote?'ally':null);
    function positions(actor) {
      const points=[];
      const ctx={globalAlpha:1,save(){},restore(){},drawImage(){},rotate(){},
        translate(x,y){points.push([x,y]);}};
      for(const layer of ['back','front']) {
        drawDaoEffects(ctx,undefined,layer,remote?origin:actor,[event],null,false,
          id=>id==='ally'?actor:undefined,null,{pixel:{}},850);
      }
      return points;
    }
    const before=positions(origin);
    assert.ok(before.length>0);
    assert.deepEqual(positions({x:origin.x+160,y:origin.y-80,direction:-1}),
      before.map(([x,y])=>[x+160,y-80]));
  }
});
