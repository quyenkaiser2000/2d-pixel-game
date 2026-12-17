import test from 'node:test';
import assert from 'node:assert/strict';
import {drawDaoEffects} from '../src/effects/dao-fx.js';

const origin={x:100,y:150};
const actor={x:80,y:90};
const event=(action,extra={})=>({action,at:0,a:'me',origin,x:62,y:113,index:0,...extra});

function render(events,t,reduced=false) {
  const cuong={},draws=[];
  let depth=0,position;
  const ctx={globalAlpha:1,save(){depth++;},restore(){depth--;},
    translate(x,y){position=[x,y];},scale(){},rotate(a){assert.ok(Number.isFinite(a));},
    drawImage(image,x,y,w,h,...dest){
      assert.equal(image,cuong);
      assert.ok([...position,...dest].every(Number.isFinite));
      assert.ok(x>=0 && y>=0 && x+w<=1280 && y+h<=1120);
      draws.push({x,y,position,width:dest[2]});
    }};
  for (const layer of ['back','front']) {
    drawDaoEffects(ctx,undefined,layer,origin,events,null,reduced,()=>actor,null,{cuong},t);
  }
  assert.equal(depth,0);
  return draws;
}

test('Bàn Thạch có hai lớp và ngắt sớm khi nhả thế',()=>{
  const guard=event('ban-thach-kiem-the');
  const events=[guard,{...guard,phase:'release',at:300}];
  assert.deepEqual(render(events,160).map(d=>d.y),[0,160]);
  assert.equal(render(events,440).length,0);
});

test('Thủy Kính phản về đúng vị trí người bắn, kể cả khi giảm hiệu ứng',()=>{
  const mirror=event('thuy-kinh-hoi-phong');
  assert.equal(render([mirror],210)[0].y,320);
  assert.equal(render([mirror],740).length,0);
  const reflect=event('dao-reflect',{targetId:'enemy'});
  assert.deepEqual(render([reflect],200,true)[0].position,[actor.x,actor.y-14]);
  assert.equal(render([reflect],350).length,0);
});

test('Trấn Kiếm chạm đất sau 450ms, vết nứt giữ nguyên khi di chuyển',()=>{
  const slam=event('kim-cuong-tran-kiem',{scale:1.2});
  const fracture=t=>render([slam],t).find(d=>d.y===960);
  assert.equal(fracture(449),undefined);
  assert.deepEqual(fracture(450).position,[80,90]);
  assert.equal(fracture(451).width,Math.round(105*1.2*2.13));
  actor.x+=50;
  assert.deepEqual(fracture(640).position,[80,90]);
  actor.x-=50;
  assert.equal(render([slam],1060).length,0);
});
