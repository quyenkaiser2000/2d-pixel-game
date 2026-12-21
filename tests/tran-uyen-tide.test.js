import test from 'node:test';
import assert from 'node:assert/strict';
import {wavePlan,laneLimit,createEnemy,updateEnemy,createTide,strike} from '../src/maps/tran-uyen/tide.js';
import {createIsland} from '../src/maps/tran-uyen/layout.js';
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
  const {canWalk}=createIsland();
  const t=createTide(canWalk);
  for(let i=0;i<1500&&t.status==='running';i++)t.tick(.1,[],()=>{});
  assert.equal(t.status,'lost');
  assert.equal(t.mobs.length,30);
  assert.ok(t.mobs.every(m=>canWalk(m.x,m.y)));
  for(const lane of [0,1,2])assert.ok(t.mobs.some(m=>m.lane===lane&&m.attack>0));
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

test('Phệ Huyết moves in world coordinates, bites only on contact and stays put',()=>{
  const m=createEnemy('huyet-nga',1,0,[0,0]),p={x:130,y:0,hp:1000};
  const tick=dt=>updateEnemy(m,dt,[p],(a,n)=>a.hp-=n);
  tick(0);tick(m.duration-.1);
  assert.ok(m.x>0&&m.x<90);assert.equal(p.hp,1000);
  tick(.1);assert.equal(m.x,90);assert.equal(p.hp,905);
  tick(.5);assert.equal(m.x,90);assert.equal(p.hp,905);
  p.x=310;tick(.2);assert.ok(m.x>90);assert.equal(m.state,'move');
});

test('sidestep leaves the hound at the end of its original line until it turns to chase',()=>{
  for(const frames of [1,14,42]){
    const m=createEnemy('huyet-nga',1,0,[0,0]),p={x:0,y:112,hp:500};
    const tick=dt=>updateEnemy(m,dt,[p],()=>assert.fail('miss dealt damage'));
    tick(0);p.x=170;
    for(let i=0;i<frames;i++)tick(m.duration/frames);
    assert.ok(Math.abs(m.x)<1e-6);assert.ok(Math.abs(m.y-155)<1e-6);
    tick(.2);assert.equal(m.state,'hit');
    tick(.3);assert.ok(m.x>0&&m.y<155);
  }
});

test('rush and pursuit respect walls even on a long frame',()=>{
  const m=createEnemy('huyet-nga',1,0,[0,0]),p={x:110,y:0,hp:500};
  const tick=dt=>updateEnemy(m,dt,[p],()=>assert.fail('hit through rail'),false,x=>x<55);
  tick(0);assert.ok(m.zones[0].r<55);
  tick(1);tick(.6);assert.ok(m.x>50&&m.x<55);
});

test('both front diagonals alternate stride and recovery without a long idle hold',()=>{
  for(const kind of Object.keys(roster)){
    for(const angle of [Math.PI/4,3*Math.PI/4]){
      const m=createEnemy(kind,1,1);m.angle=angle;
      let last=-1,held=0;
      for(m.stride=0;m.stride<96;m.stride++){
        const {col}=animationFrame(m);
        held=col===last?held+1:1;
        assert.ok(held<=24);
        last=col;
      }
    }
  }
});

test('Ma Quân locks its cast, switches on death or range loss, then resumes its route',()=>{
  const m=createEnemy('ma-quan',1,1),a={x:m.x+20,y:m.y,hp:200},b={x:m.x-200,y:m.y,hp:200};
  const tick=dt=>updateEnemy(m,dt,[b,a],()=>{});
  tick(0);assert.equal(m.zones[0].x,a.x);
  a.hp=0;tick(.3);assert.equal(m.zones[0].x,a.x);
  tick(1);tick(2);assert.equal(m.zones[0].x,b.x);
  a.hp=200;b.y+=500;tick(2);tick(2);assert.equal(m.zones[0].x,a.x);
  a.x+=500;tick(2);tick(1);assert.equal(m.state,'move');
});

test('850 quân từ 30 người, quân số giảm khi vắng, cổng chờ khi đủ 25',()=>{
  const totals=n=>Array.from({length:10},(_,i)=>wavePlan(i+1,n).flat().length);
  assert.deepEqual(totals(30),[30,45,60,75,93,90,105,120,141,91]);
  assert.deepEqual(totals(50),totals(30));
  assert.ok(totals(5).every((n,i)=>n<totals(30)[i]));
  const t=createTide();
  for(let i=0;i<1000&&t.wave<9;i++){
    t.tick(.1,[],()=>{});
    for(const m of t.mobs)strike(m,m.hp);
  }
  for(let i=0;i<200;i++)t.tick(.1,[],()=>{});
  assert.equal(t.waiting,66);
  for(const lane of [0,1,2])assert.equal(t.mobs.filter(m=>m.lane===lane).length,laneLimit);
  strike(t.mobs[0],1e6);
  t.tick(.1,[],()=>{});
  assert.equal(t.waiting,65);
  assert.equal(t.mobs.filter(m=>m.hp).length,75);
});

test('Ba đội hình qua cổng và cầu, không kẹt quân chậm khi tuyến đầy',()=>{
  const {canWalk}=createIsland(),t=createTide(canWalk);
  let passed=0;
  for(let i=0;i<18000&&t.status==='running';i++){
    t.tick(.066,[],()=>{});
    for(const m of t.mobs){
      if(!m.hp)continue;
      assert.ok(canWalk(m.x,m.y));
      if(m.y>=5050){passed++;strike(m,m.hp);}
    }
  }
  assert.equal(passed,850);
  assert.equal(t.status,'won');
});
