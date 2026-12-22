import test from 'node:test';
import assert from 'node:assert/strict';
import {createPveMotion} from '../scripts/pve-motion.mjs';
import {createSwordsman} from '../src/characters/swordsman.js';
import {createArenaPrediction} from '../src/net/arena-motion.js';
import {bridgeOffset} from '../src/maps/tong-mon/bridges.js';
import {canWalk,landscape,railOffset,resolveStep} from '../src/maps/thien-loi/layout.js';
import {locate} from '../src/maps/thien-loi/bridge-contact.js';
import {courtLift,surfaceHeightAt,terrainHeightAt} from '../src/maps/thien-loi/elevation.js';
import {sillPoint} from '../src/maps/thien-loi/road-plan.js';

const {bridges}=landscape();
const mouths=bridges.flatMap(b=>[{b,d:b.start,dir:-1},{b,d:b.end,dir:1}]);

test('Thiên Lôi · hai lan can cùng cao độ, thềm hạ đúng mặt đường kể cả ở cầu chéo',()=>{
  for(const b of bridges){
    for(let j=0;j<=100;j++){
      const p=b.along(b.start+(b.end-b.start)*j/100);
      for(const s of [-1,1]){
        const z=surfaceHeightAt(...bridgeOffset(p,s*railOffset(b)));
        assert.ok(Math.abs(z-surfaceHeightAt(p.x,p.y))<.001);
      }
    }
  }
  for(const {b,d,dir} of mouths)for(const f of [-1,-.5,0,.5,1]){
    const [x,y]=sillPoint(b,d,dir,1,f);
    assert.ok(Math.abs(surfaceHeightAt(x,y)-terrainHeightAt(x,y)-courtLift(x,y))<.001);
  }
});

test('Thiên Lôi · đi sượt trụ cả hai chiều ở 32 thềm, không mắc góc hoặc lọt qua lan can',()=>{
  assert.equal(mouths.length,32);
  for(const {b,d,dir} of mouths)for(const s of [-1,1]){
    const p=b.along(d-dir*20);
    const start=bridgeOffset(p,s*(railOffset(b)-15));
    assert.ok(canWalk(...start));
    for(const travel of [dir,-dir])for(const angle of [0,.2,.35]){
      const q=b.along(d-travel*20);
      let [x,y]=bridgeOffset(q,s*(railOffset(b)-15));
      assert.ok(canWalk(x,y));
      const dx=2.5*(travel*q.tx-s*q.ty*angle),dy=2.5*(travel*q.ty+s*q.tx*angle);
      for(let j=0;j<12;j++){
        const [u,v]=resolveStep(x,y,dx,dy,canWalk)??[x+dx,y+dy];
        assert.ok((u-x)*dx+(v-y)*dy>0);
        x=u;y=v;
        assert.ok(canWalk(x,y));
      }
      assert.ok(travel*(locate(b,x,y).d-d)>5);
    }
    // The same contacts must stop a large move directly into the side
    // or straight into the round tip from the island.
    const side=resolveStep(...start,-p.ty*s*37,p.tx*s*37,canWalk);
    assert.ok(canWalk(...side)&&s*locate(b,...side).side<railOffset(b)-12);
    const tip=b.along(d),outside=bridgeOffset(tip,s*railOffset(b),dir*20);
    assert.ok(canWalk(...outside));
    const stop=resolveStep(...outside,-tip.tx*dir*38,-tip.ty*dir*38,canWalk);
    assert.ok(canWalk(...stop)&&dir*(locate(b,...stop).d-d)>14);
  }
});

test('Thiên Lôi · giữ A + S sát trụ Tây Lôi Điện và Thạch Lâm ở 30, 60, 120 FPS',()=>{
  const player=()=>({map:'thien-loi',stats:{maxHp:100,maxQi:60,maxStamina:100},health:{deadUntil:0}});
  for(const origin of [{x:1743,y:1805},{x:1319,y:3644}])for(const fps of [30,60,120]){
    const server=createPveMotion(player(),{canWalk,origin,now:0});
    const client=createSwordsman([origin.x,origin.y],{canWalk,resolveStep},()=>false,
      {axes:()=>({x:-1,y:1})},undefined,player());
    const pred=createArenaPrediction(),{hero}=client;
    let last=0,tick=66;
    for(let i=0;i<=fps*2;i++){
      const now=1000*i/fps;
      while(tick<=now){server.advance(tick);tick+=66;}
      if(i)client.move(1/fps);
      if(!i||now-last>=66){
        last=now;
        server.input({q:pred.sent(hero.x,hero.y),move:[-1,1]},now);
        pred.acknowledge(server.ack());
      }
      const {x,y}=hero;
      pred.correct(hero,canWalk,1/fps);
      assert.ok(canWalk(hero.x,hero.y));
      assert.ok(Math.hypot(hero.x-x,hero.y-y)<1);
    }
    assert.ok(Math.hypot(hero.x-origin.x,hero.y-origin.y)>50);
  }
});
