import test from 'node:test';
import assert from 'node:assert/strict';
import {drawDaoEffects} from '../src/effects/dao-fx.js';

const origin={x:100,y:150};
const actor={x:80,y:90};
const event=(action,extra={})=>({action,at:0,a:'me',origin,x:62,y:113,index:0,...extra});
const step=event('dao-step',{skill:'phong-loi-bo-kiem'});
const moon='kinh-hong-nhat-thuan';

function render(events,t,reduced=false) {
  const anh={},draws=[];
  let depth=0,position;
  const ctx={globalAlpha:1,save(){depth++;},restore(){depth--;},
    translate(x,y){position=[x,y];},scale(){},rotate(a){assert.ok(Number.isFinite(a));},
    drawImage(image,x,y,w,h,...dest){
      assert.equal(image,anh);
      assert.ok([...position,...dest].every(Number.isFinite));
      assert.ok(x>=0 && y>=0 && x+w<=1280 && y+h<=672);
      draws.push({x,y,position,width:dest[2]});
    }};
  for (const layer of ['back','front']) {
    drawDaoEffects(ctx,undefined,layer,origin,events,null,reduced,()=>actor,null,{anh},t);
  }
  assert.equal(depth,0);
  return draws;
}

test('Lưu Tinh có ba nhịp riêng, nhát xuyên dài hơn và giữ hướng khi ngắm dọc',()=>{
  const e=event('luu-tinh-kiem',{x:100,y:50});
  const lengths=[110,240,380].map(t=>render([e],t,true).find(d=>d.y===0).width);
  assert.ok(lengths[2]>lengths[0] && lengths[2]>lengths[1]);
  assert.equal(render([e],620).length,0);
});

test('Phong Lôi giữ vệt theo bước đã lướt, tắt bóng ở mức thấp, không vẽ khi bị chặn',()=>{
  for(const end of [{x:100,y:171},{x:67,y:150},{x:132,y:175}]) {
    const e={...step,...end};
    const bolt=render([e],62).find(d=>d.y===64);
    assert.equal(bolt.width,Math.round(Math.hypot(end.x-origin.x,end.y-origin.y)));
    assert.ok(render([e],62).length>render([e],62,true).length);
  }
  assert.deepEqual(render([{...step,...origin}],5),[]);
  assert.deepEqual(render([step],330),[]);
});

test('Lôi điện nối từ địch trúng trực tiếp cùng bước, bỏ qua người thi triển khác',()=>{
  const hit=event('dao-hit',{skill:step.skill,x:123,y:141});
  const chain={...hit,x:160,chain:true};
  const draws=render([hit,{...hit,x:158,a:'other'},chain],70);
  assert.equal(draws.find(d=>d.y===64).width,37);
});

test('Kinh Hồng chỉ tách trăng khi đánh trúng, mảnh vỡ tan hết',()=>{
  const cast=event(moon);
  const hit=event('dao-hit',{skill:moon,at:140});
  assert.ok(render([cast],110).some(d=>d.x===144 && d.width>50));
  assert.deepEqual(render([cast],190),[]);
  const split=render([cast,hit],200);
  assert.equal(split.filter(d=>d.y===456 && d.width===33).length,2);
  assert.ok(split.length>render([cast,hit],200,true).length);
  assert.deepEqual(render([cast,hit],550),[]);
});
