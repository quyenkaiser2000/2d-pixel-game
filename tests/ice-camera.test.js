import assert from 'node:assert/strict';
import test from 'node:test';
import {createIceCamera} from '../src/maps/dong-bang-mach/ice-camera.js';
import {createIceHalls} from '../src/maps/dong-bang-mach/ice-halls.js';
import {canCrossIce,rooms,projectY,spawn,temple} from '../src/maps/dong-bang-mach/layout.js';

test('Cửa Động giữ trọn đỉnh sen, đài đón và khoảng trống dưới chân ở độ phân giải game',()=>{
  const hero={x:spawn[0],y:spawn[1]};
  for(const width of [480,640,840]){
    for(const dpr of [1,2,3]){
      const camera=createIceCamera();
      const view={width,height:360};
      const {bounds,foot}=camera(hero,view,width*dpr,1,0,false);
      const {left,top,right,bottom}=bounds;
      assert.ok(top<projectY(temple.x,temple.y)-456);
      assert.ok(left<temple.x-360&&right>temple.x+360);
      assert.ok((foot-top)/(bottom-top)<.76);
      const zoom=camera(hero,view,width*dpr,1.55,.1,true);
      assert.ok(zoom.density>width*dpr/(right-left));
    }
  }
});

test('Đôi hồ ly và chân cổng có va chạm riêng, năm bậc chính để thông lối',()=>{
  const {objects}=createIceHalls();
  const {x,y}=temple;
  for(const s of [-1,1]){
    for(const [u,v] of [[x+s*159,y+115],[x+s*195,y]]){
      assert.ok(objects.some(p=>p.x===u&&p.y===v));
      assert.ok(!canCrossIce(u,v,{}));
    }
  }
  for(let v=y-120;v<=spawn[1];v+=4){
    for(let u=x-84;u<=x+84;u+=4)assert.ok(canCrossIce(u,v,{}));
  }
});

test('Khi lên Hồ Lõi, camera để lộ đầu Huyền Thú và giữ nhân vật trên màn hình',()=>{
  const {x,y}=rooms.lake;
  const camera=createIceCamera(),view={width:640,height:360};
  const {foot,bounds}=camera({x,y:y+540},view,1920,1,0,false);
  assert.ok(bounds.top<projectY(x,y)-149);
  assert.ok(foot<bounds.bottom-135);
  const centre=camera({x,y},view,1920,1,.1,false);
  assert.ok(Math.abs((centre.bounds.top+centre.bounds.bottom)/2-centre.foot)<1);
});
