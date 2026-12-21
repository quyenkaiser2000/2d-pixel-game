import test from 'node:test';
import assert from 'node:assert/strict';
import {createEnemy,updateEnemy,createTide,strike} from '../src/maps/tran-uyen/tide.js';
import {roster} from '../src/maps/tran-uyen/enemies.js';
import {animationFrame} from '../src/maps/tran-uyen/enemy-art.js';

for(const kind of Object.keys(roster)){
  test(kind+' has eight facings and a stride cycle',()=>{
    const m=createEnemy(kind,1,1),directions=new Set();
    for(let i=0;i<8;i++){
      m.angle=i*Math.PI/4;m.stride=0;
      const start=animationFrame(m);
      directions.add(JSON.stringify(start));
      m.stride=25;
      assert.notDeepEqual(animationFrame(m),start);
      assert.ok(animationFrame(m).col<4);
    }
    assert.equal(directions.size,8);
  });
  test(kind+' locks aim, permits dodges and cancels on death',()=>{
    const m=createEnemy(kind,1,1,[0,0]),a={x:0,y:80,hp:1000},b={...a};
    const tick=dt=>updateEnemy(m,dt,[a,b],p=>p.hp--);
    tick(.01);assert.equal(m.state,'cast');
    a.x=1000;tick(m.duration);tick(.1);
    assert.equal(a.hp,1000);assert.equal(b.hp,999);
    tick(3);assert.equal(m.state,'cast');
    strike(m,m.hp);tick(2);
    assert.equal(b.hp,999);assert.deepEqual(m.zones,[]);
  });
}
test('Ma Quân thresholds and overlapping damage',()=>{
  for(const [pct,phase,count] of [[1,1,1],[.7,2,3],[.3,3,4]]){
    const m=createEnemy('ma-quan',1,1,[0,0]);
    m.hp=m.maxHp*pct;
    const p={x:40,y:0,hp:1000},tick=dt=>updateEnemy(m,dt,[p],a=>a.hp--);
    tick(0);assert.equal(m.phase,phase);assert.equal(m.zones.length,count);
    tick(m.duration);assert.equal(p.hp,999);
  }
});
test('all three lanes reach an undefended altar',()=>{
  const t=createTide();
  for(let i=0;i<1500&&t.status==='running';i++)t.tick(.1,[],()=>{});
  assert.equal(t.status,'lost');
  assert.equal(t.mobs.length,3);
  assert.ok(t.mobs.every(m=>m.attack>0));
});
test('win after single central boss in wave ten',()=>{
  const t=createTide(),bosses=[];
  for(let i=0;i<1500&&t.status==='running';i++){
    t.tick(.1,[],()=>{});
    for(const m of t.mobs){
      if(m.hp&&roster[m.kind].boss)bosses.push([t.wave,m.lane]);
      strike(m,m.hp);
    }
  }
  assert.deepEqual(bosses,[[10,1]]);
  assert.equal(t.status,'won');
});
