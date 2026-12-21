import test from 'node:test';
import assert from 'node:assert/strict';
import {animationFrame,bodyMotion,renderEnemies,trackEnemies} from '../src/maps/tran-uyen/enemy-motion.js';
import {createEnemy,updateEnemy} from '../src/maps/tran-uyen/tide.js';
import {walkFrame} from '../src/maps/tran-uyen/locomotion.js';
import {roster} from '../src/maps/tran-uyen/enemies.js';

const packet=(x,event=1)=>({status:'running',event,mobs:[{
  ...createEnemy('huyet-nga',7,0,[x,100]),unit:7,id:'uyen:7',stride:x
}]});

test('Trấn Uyên · nội suy bước chân, giữ nguyên tọa độ và khóa mục tiêu máy chủ',()=>{
  const prev=packet(10),next=packet(20);
  trackEnemies(prev,null,0);
  trackEnemies(next,prev,66);
  const [view]=renderEnemies(next,'uyen:7',99);
  assert.equal(view.x,15);
  assert.equal(view.stride,15);
  assert.equal(view.selected,true);
  assert.equal(next.mobs[0].x,20);
  assert.equal(renderEnemies(next,null,200)[0].x,20);
  for(const msg of [packet(320),packet(22,2)]){
    trackEnemies(msg,next,132);
    assert.equal(renderEnemies(msg,null,132)[0].x,msg.mobs[0].x);
  }
});

test('Đòn thường tiến giữa hai gói tin nhưng chỉ báo trúng khi máy chủ xác nhận',()=>{
  const s=packet(20);
  const basic={duration:.5,progress:.6,hit:false};
  Object.assign(s.mobs[0],{state:'basic',basic,timer:.2});
  trackEnemies(s,null,0);
  const [view]=renderEnemies(s,null,50);
  assert.equal(view.basic.progress,.7);
  assert.equal(view.basic.hit,false);
  assert.equal(basic.progress,.6);
});

for(const k of Object.keys(roster)){
  test(k+' · đủ tư thế di chuyển, tụ lực, xuất chiêu và đánh thường trong 8 hướng',()=>{
    for(let i=0;i<8;i++){
      const angle=i*Math.PI/4,m=createEnemy(k,5,0,[0,0]);
      const target={hp:5000,x:60*Math.cos(angle),y:60*Math.sin(angle)};
      const strides=new Set();
      m.angle=angle;
      for(m.stride=0;m.stride<96;m.stride+=3){
        strides.add(JSON.stringify(animationFrame(m)));
        const offset=bodyMotion(m,m.stride/roster[k].speed,false);
        assert.ok(Number.isFinite(offset.x)&&Number.isFinite(offset.y));
      }
      assert.ok(strides.size>=2);
      const frames=new Set(),states=new Set();
      for(let j=0;j<240;j++){
        const t=j/60;
        updateEnemy(m,1/60,[target],()=>{});
        const frame=animationFrame(m),motion=bodyMotion(m,t,false);
        assert.ok(Number.isFinite(motion.x)&&Number.isFinite(motion.y));
        assert.ok(frame.row>=0&&frame.row<=4&&frame.col>=0&&frame.col<=3);
        frames.add(JSON.stringify(frame));states.add(m.state);
        assert.deepEqual(bodyMotion(m,t,true),bodyMotion(m,0,true));
      }
      assert.ok(frames.size>=3);
      for(const state of ['cast','hit','basic'])assert.ok(states.has(state));
    }
  });
}

test('travel uses separate distance-driven frames in every direction',()=>{
  for(const [kind,period] of Object.entries({'huyet-nga':94,'thiet-giap':76,'do-hon':82,'ma-quan':82})){
    for(let direction=0;direction<8;direction++){
      const m=createEnemy(kind,1,1);
      m.angle=direction*Math.PI/4;
      const frames=new Set();
      for(m.stride=0;m.stride<period;m.stride++){
        const frame=animationFrame(m);
        assert.equal(frame.travel,true);
        assert.deepEqual(animationFrame({...m,stride:m.stride+period}),frame);
        const {row,col}=frame;
        const {rect:[x,y,w,h,px,py]}=walkFrame(kind,row,col);
        assert.ok(x<px&&px<x+w&&y<py&&py<y+h);
        assert.ok(x>=0&&y>=0&&x+w<=(row<3?1774:1536)&&y+h<=(row<3?887:1024));
        frames.add(col);
      }
      assert.equal(frames.size,kind==='ma-quan'?5:6);
      assert.equal(animationFrame({...m,state:'idle'}).travel,undefined);
    }
  }
  assert.equal(animationFrame(createEnemy('nhiep-hon',1,1)).travel,undefined);
});
