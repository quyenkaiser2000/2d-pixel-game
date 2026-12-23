import test from 'node:test';
import assert from 'node:assert/strict';
import {landscape,canWalk} from '../src/maps/thien-loi/layout.js';
import {project} from '../src/maps/thien-loi/elevation.js';
import {createSurge,fracture,heartY} from '../src/maps/thien-loi/thunderstroke.js';

test('Vạn Lôi Đài · tám chân trụ khớp rãnh trên mặt đài, đi được dưới Lôi Tâm',()=>{
  const {props}=landscape(),orb=props.find(p=>p.kind==='orb');
  assert.ok(canWalk(orb.x,orb.y));
  const [x,y]=project(orb.x,orb.y);
  const spires=props.filter(p=>p.spire!==undefined);
  assert.equal(new Set(spires.map(p=>p.spire)).size,8);
  for(const p of spires){
    const [u,v]=project(p.x,p.y),a=(p.spire+.5)*Math.PI/4;
    assert.ok(Math.abs(u-x-420*Math.cos(a))<=.5);
    assert.ok(Math.abs(v-y-253*Math.sin(a))<=.5);
    assert.ok(!canWalk(p.x,p.y));
  }
});

test('Vạn Lôi Đài · tia dẫn đến trước cú đánh, đường dội giữ nguyên và sóng lan sau va chạm',()=>{
  const at=createSurge(),slots=new Set();
  let leaders=0,impacts=0;
  for(let i=0;i<60*18;i++){
    const state=at(i/60);
    for(const arc of state.arcs){
      const {event,head}=arc;
      if(event.slot>=0){
        slots.add(event.slot);
        continue;
      }
      if(head<1){
        assert.equal(state.power,0);
        assert.equal(state.wave,0);
        leaders++;
      }
      if(state.age>=0&&state.age<1/60){
        impacts++;
        assert.equal(head,1);
        assert.ok(state.power>.85);
        const echo=at(i/60+event.echo);
        assert.ok(echo.wave>state.wave);
        assert.equal(echo.arcs.find(a=>a.event.slot<0).event.seed,event.seed);
      }
    }
    if(i===340)assert.equal(slots.size,8);
  }
  assert.ok(leaders>=3);
  assert.equal(impacts,3);
});

test('Vạn Lôi Đài · thân sét không lệch điện cực và không chạy ngược khi chia nhánh',()=>{
  for(let i=0;i<64;i++){
    const y=heartY(i*.35),path=fracture(-388,-261,0,y,i);
    assert.deepEqual(path[0],[-388,-261,0]);
    assert.deepEqual(path.at(-1),[0,y,1]);
    for(let k=1;k<path.length;k++)assert.ok(path[k][2]>path[k-1][2]);
  }
});
