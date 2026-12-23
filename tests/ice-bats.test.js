import assert from 'node:assert/strict';
import test from 'node:test';
import {advanceIceBatBleed,applyIceBatBleed,createIceBatCamp,iceBatBleedSnapshot} from '../scripts/pve-ice-bats.mjs';
import {iceBatIds,inIceBatCamp} from '../src/maps/dong-bang-mach/bat-rules.js';
import {canWalk} from '../src/maps/dong-bang-mach/layout.js';
import {traceWalk} from '../src/engine/walk-collision.js';
import {directions} from '../src/characters/directions.js';
import {techniques} from '../src/skills/sword-combo.js';

const fighter=(x,y,attack=64)=>({state:{x,y},health:{hp:300,deadUntil:0},stats:{attack,defense:24}});

test('Dơi khổng lồ báo hướng trước khi lao, trúng một lần và tránh được bằng di chuyển hoặc lướt',()=>{
  const hits=[];
  const bats=createIceBatCamp((player,damage,now,id,attack)=>hits.push({player,damage,now,id,attack}));
  assert.deepEqual(bats.map(bat=>bat.id),iceBatIds);
  assert.ok(bats.every(bat=>{
    const {x,y}=bat.snapshot(0);
    return inIceBatCamp(x,y) && canWalk(x,y);
  }));

  const [bat]=bats, {x,y}=bat.snapshot(0);
  const staying=fighter(x-53,y), evading=fighter(x-58,y), dashing=fighter(x-61,y);
  const players=[staying,evading,dashing];
  bat.tick(.066,1000,players);
  const {phase,windupMs,attack}=bat.snapshot(1000);
  assert.equal(phase,'windup');
  assert.equal(windupMs,750);
  assert.equal(attack.kind,'dive');
  assert.ok(attack.dx<0 && attack.length>53 && attack.landing.x<x);
  evading.state.y+=attack.halfWidth+7;
  dashing.state.da=[1,.1];
  for(let now=1066;now<=2400;now+=66) bat.tick(.066,now,players);
  assert.equal(hits.length,1);
  assert.equal(hits[0].player,staying);
  assert.ok(hits[0].damage>0);
  assert.equal(hits[0].attack.dx,attack.dx);
});

test('Dơi cắn ở cự ly gần, báo hướng rồi cắn lặp lại và người chơi né được ra ngoài hình quạt',()=>{
  const hits=[];
  const [bat]=createIceBatCamp((player,damage,now,_id,attack)=>hits.push({player,damage,now,attack}));
  const {x,y}=bat.snapshot(0);
  const staying=fighter(x-35,y), evading=fighter(x-37,y), dashing=fighter(x-39,y);
  const players=[staying,evading,dashing];
  bat.tick(.066,1000,players);
  const {phase,windupMs,attack}=bat.snapshot(1000);
  assert.equal(phase,'bite-windup');
  assert.equal(windupMs,340);
  assert.equal(attack.kind,'bite');
  assert.ok(attack.dx<0 && attack.length>35 && attack.halfAngle>0);
  assert.equal(hits.length,0);
  evading.state.y+=40;
  dashing.state.da=[1,.1];
  assert.ok(canWalk(evading.state.x,evading.state.y));
  bat.tick(.066,1340,players);
  assert.equal(bat.snapshot(1340).phase,'bite');
  assert.deepEqual(hits.map(hit=>hit.player),[staying]);
  assert.ok(hits[0].damage>0);
  for(let now=1406;now<=3100;now+=66) bat.tick(.066,now,players);
  assert.ok(hits.length>=2);
  assert.ok(hits.every(hit=>hit.player===staying && hit.attack.kind==='bite'));
  assert.ok(hits[1].now-hits[0].now>=1100);
});

test('Dơi khép khoảng cách và dùng đòn cắn khi cú lao còn hồi',()=>{
  const [bat]=createIceBatCamp(()=>{});
  const {x,y}=bat.snapshot(0);
  const hero=fighter(x-53,y);
  bat.tick(.066,1000,[hero]);
  assert.equal(bat.snapshot(1000).attack.kind,'dive');
  for(let now=1066;now<=2254;now+=66) bat.tick(.066,now,[hero]);
  const endOfDive=bat.snapshot(2254);
  hero.state.x=endOfDive.x+50;
  let nextAttack;
  for(let now=2320;now<=4000;now+=66) {
    bat.tick(.066,now,[hero]);
    const state=bat.snapshot(now);
    if(state.phase==='bite-windup') { nextAttack=state; break; }
  }
  assert.ok(nextAttack?.x>endOfDive.x);
  assert.equal(nextAttack.attack.kind,'bite');
});

test('Dơi phát hiện từ xa, giữ một mục tiêu khi có người chạy ngang và bỏ đuổi ngoài tầm',()=>{
  const [bat]=createIceBatCamp(()=>{});
  const {x,y}=bat.snapshot(0);
  const runner=fighter(x-246,y+58), passing=fighter(x+18,y);
  bat.tick(.04,1000,[runner]);
  const start=bat.snapshot(1000);
  assert.equal(start.phase,'chase');
  assert.ok(start.x<x);

  Object.assign(runner.state,{x:x-335,y:y+18});
  assert.ok(inIceBatCamp(runner.state.x,runner.state.y));
  assert.ok(Math.hypot(runner.state.x-start.x,runner.state.y-start.y)>325);
  bat.tick(.066,1066,[passing,runner]);
  assert.ok(bat.snapshot(1066).x<start.x);

  runner.state.x=x-416;
  bat.tick(.066,1132,[passing,runner]);
  const switched=bat.snapshot(1132);
  assert.equal(switched.phase,'bite-windup');
  assert.ok(switched.attack.dx>0);
});

test('Dơi vòng qua mỏm đá để đuổi người chơi thay vì mắc kẹt sau vật cản',async()=>{
  const struck=[];
  const [bat]=createIceBatCamp(player=>struck.push(player));
  let previous=bat.snapshot(0);
  const hero=fighter(previous.x+34,previous.y+167);
  assert.equal(traceWalk(canWalk,previous.x,previous.y,hero.state.x-previous.x,hero.state.y-previous.y).blocked,true);
  let signaled=false;
  for(let step=0;step<105 && !struck.length;step++) {
    const now=1000+step*66;
    bat.tick(.066,now,[hero]);
    const current=bat.snapshot(now);
    assert.ok(canWalk(current.x,current.y));
    assert.equal(traceWalk(canWalk,previous.x,previous.y,current.x-previous.x,current.y-previous.y).blocked,false);
    if(current.phase==='windup' || current.phase==='bite-windup') signaled=true;
    previous=current;
    if(step%4===0) await new Promise(resolve=>setTimeout(resolve,1));
  }
  assert.ok(signaled && struck.includes(hero),'Dơi phải đến được tầm đánh sau khi vòng qua vật cản');
});

test('Đòn chém hạ dơi của phòng hiện tại, dơi hồi sinh tại ổ sau 28 giây',()=>{
  const [bat]=createIceBatCamp(()=>assert.fail('Dơi đang gục'));
  const home=bat.snapshot(5000);
  const hero=fighter(home.x-65,home.y,5000);
  assert.equal(bat.melee(hero,hero.state,directions[-1],techniques[0],5000),false);
  assert.equal(bat.melee(hero,hero.state,directions[1],techniques[0],5000),true);
  assert.equal(bat.snapshot(5000).phase,'defeated');
  assert.equal(bat.target(),undefined);
  bat.tick(.066,32_999,[]);
  assert.equal(bat.snapshot(32_999).hp,0);
  bat.tick(.066,33_000,[]);
  assert.equal(bat.snapshot(33_000).hp,home.maxHp);
  assert.equal(bat.snapshot(33_000).generation,home.generation+1);
});

test('Chảy máu trừ ba nhịp, làm mới vết thương mà không nhân số nhịp và dừng khi gục',()=>{
  const wounds=[];
  const damage=amount=>{ wounds.push(amount); return true; };
  let bleed=applyIceBatBleed(undefined,30,1000);
  assert.deepEqual(iceBatBleedSnapshot(bleed,1000),{remainingMs:2700,ageMs:0});
  assert.equal(advanceIceBatBleed(bleed,1899,damage),bleed);
  bleed=advanceIceBatBleed(bleed,1900,damage);
  assert.deepEqual(wounds,[6]);
  bleed=applyIceBatBleed(bleed,20,2100);
  assert.equal(bleed.nextAt,2800);
  const end=advanceIceBatBleed(bleed,4600,damage);
  assert.deepEqual(wounds,[6,6,6,6]);
  assert.equal(iceBatBleedSnapshot(end,4600),undefined);
  const fatal=[];
  assert.equal(advanceIceBatBleed(bleed,4600,amount=>{ fatal.push(amount); return false; }),undefined);
  assert.deepEqual(fatal,[6]);
});
