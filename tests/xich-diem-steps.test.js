import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createTrail,ashTrail} from '../src/maps/xich-diem/ash-trail.js';
import {landscape,ASH,ROAD,DECK,LAVA,RIDGE} from '../src/maps/xich-diem/layout.js';
import {groundPointAt,surfaceHeightAt} from '../src/maps/xich-diem/elevation.js';

const {at}=landscape();
function land(x,y,tile=at){
  const step=createTrail(tile);
  step({x,y,jumpProgress:.85},1,true);
  const [mark]=step({x,y},1.05,true);
  assert.equal(step({x,y},1.1,true).length,mark?1:0);
  return mark;
}

test('Xích Diễm · tiếp đất bật tia trên cầu sắt, sạn trên đá và tro lẫn tàn lửa trên đất',()=>{
  const iron=land(3900,3352),stone=land(3900,5170),ash=land(1400,3670);
  assert.equal(iron.kind,DECK);
  assert.equal(stone.kind,ROAD);
  assert.equal(ash.kind,ASH);
  for(const m of [iron,stone,ash]){
    assert.ok(m.land&&!m.dash&&m.flakes.length>0);
    for(const p of m.flakes){
      const {x,y}=groundPointAt(m.x+p.u,m.y+p.v);
      assert.equal(at(x,y),m.kind);
      assert.ok(p.flight>0&&p.h>0);
    }
  }
  assert.ok(iron.flakes.every(p=>p.spark));
  assert.ok(stone.flakes.every(p=>!p.spark));
  assert.ok(ash.flakes.some(p=>p.spark)&&ash.flakes.some(p=>!p.spark));
  for(const tile of [LAVA,RIDGE])assert.equal(land(1400,3670,()=>tile),undefined);
  // Paved upper court, low lake island and gate stair override the ash
  // material used for the surrounding traversable collision cells.
  for(const [x,y] of [[3900,5496],[6216,3240],[3900,5655]])assert.equal(land(x,y,()=>ASH).kind,ROAD);
});

test('Xích Diễm · lướt sát đất khi stride bằng 0 bám dốc cả lúc dừng và không lệch theo FPS',()=>{
  function slide(n){
    const step=createTrail(at),hero={x:1400,y:3650,stride:0};
    step(hero,0,true);
    let marks;
    for(let i=1;i<=n;i++){
      hero.y=3650+60*i/n;
      marks=step(hero,.2*i/n,true,i<n);
    }
    assert.equal(marks.length,6);
    return marks.map((m,i)=>{
      const y=3650+i*11;
      assert.ok(m.dash&&!m.land);
      assert.ok(Math.abs(m.y-y+surfaceHeightAt(m.x,y))<.001);
      assert.ok(m.flakes.every(p=>p.v<0));
      return [m.x,m.y,Math.round(m.time*10000)];
    });
  }
  assert.deepEqual(slide(6),slide(12));
  assert.deepEqual(slide(24),slide(12));
});

test('Xích Diễm · lướt trên không và nghỉ hiệu ứng không để vết kéo dài',()=>{
  const step=createTrail(at);
  const hero={x:3892,y:3352,stride:0,airDashing:true};
  step(hero,0,true,true);
  hero.x+=32;
  assert.equal(step(hero,.1,true,true).length,0);
  hero.airDashing=false;
  const marks=step(hero,.2,true);
  assert.equal(marks.length,1);
  assert.ok(marks[0].land&&!marks[0].dash);
  const draw=ashTrail(at);
  draw(null,hero,0,false);
  hero.x+=23;
  draw(null,hero,.1,true,true);
  hero.x+=28;
  draw(null,hero,.2,false);
});
