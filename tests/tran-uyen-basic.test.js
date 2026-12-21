import test from 'node:test';
import assert from 'node:assert/strict';
import {createEnemy,updateEnemy,strike} from '../src/maps/tran-uyen/tide.js';
import {basics,roster} from '../src/maps/tran-uyen/enemies.js';

function setup(kind,phase=1){
  const m=createEnemy(kind,1,1,[0,0]);
  m.hp*=phase===1?1:phase===2?.6:.25;
  const a={x:60,y:0,hp:5000},b={x:0,y:62,hp:5000};
  const hits=[],players=[a,b];
  const tick=dt=>updateEnemy(m,dt,players,(player,n,source,type)=>{
    hits.push({player,n,source,type});
    player.hp-=n;
  });
  return {m,a,b,tick,hits,players};
}

for(const kind of Object.keys(roster)){
  for(const phase of (kind==='ma-quan'?[1,2,3]:[1])){
    test(kind+' phase '+phase+' fits normal swings between skills',()=>{
      for(const dt of [.016,1/30,.08]){
        const {m,tick,hits}=setup(kind,phase);
        tick(0);tick(m.duration);
        if(kind==='do-hon'){
          tick(.45);assert.equal(m.skill,'Hồi Phong Trảm');
          tick(m.duration);
        }
        const delay=m.cooldown;
        let elapsed=0;
        while(m.state!=='cast'&&elapsed<3){
          tick(dt);elapsed+=dt;
        }
        assert.equal(m.state,'cast');
        assert.ok(elapsed>=delay-1e-6&&elapsed<=delay+dt+1e-6);
        assert.ok(hits.some(h=>h.type==='basic'));
        assert.equal(m.basic,null);
      }
    });
  }
  test(kind+' deals one normal hit to one defender without skill effects',()=>{
    const {m,a,b,tick,hits}=setup(kind);
    m.cooldown=.55;tick(0);
    assert.equal(m.state,'basic');
    tick(.29);assert.equal(hits.length,0);
    tick(.1);tick(.1);
    assert.deepEqual(hits,[{player:a,n:basics[kind].damage,source:m,type:'basic'}]);
    assert.equal(b.hp,5000);
    assert.equal(m.attack,0);assert.equal(m.call,undefined);
    for(const status of ['burn','mark','stun','slow','bleed'])assert.equal(a[status],undefined);
  });
  test(kind+' cancels or misses without transferring damage',()=>{
    for(const reason of ['dodge','death','interrupt','disconnect']){
      const {m,a,tick,hits,players}=setup(kind);
      m.cooldown=.6;tick(0);tick(.2);
      if(reason==='dodge')a.x=600;
      if(reason==='death')a.hp=0;
      if(reason==='interrupt')strike(m,m.hp);
      if(reason==='disconnect')players.shift();
      tick(.25);
      assert.equal(hits.length,0);
    }
  });
}

test('Melee cannot reach through rails',()=>{
  const {m,a}=setup('thiet-giap');
  m.cooldown=.6;
  const step=dt=>updateEnemy(m,dt,[a],()=>assert.fail('wall penetration'),false,x=>x<25);
  step(0);step(.45);
});

test('Ma Châm respects an existing mark but does not refresh it',()=>{
  const {m,a,tick,hits}=setup('ma-quan');
  m.cooldown=.6;a.mark=.42;
  tick(0);tick(.44);
  assert.equal(hits[0].n,135);assert.equal(a.mark,.42);
});
