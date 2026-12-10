import assert from 'node:assert/strict';
import test from 'node:test';
import {absorbElementShield,clearElements,duringElementCast,elementHit,elementSnapshot,tickElements} from '../scripts/five-elements.mjs';
import {syncFiveElements} from '../src/effects/five-elements-fx.js';
import {convergence,fiveElements} from '../src/skills/five-elements.js';

function playerWithRoots(rootIds=fiveElements.map(({id})=>id)) {
  return {accountId:7,spiritRoots:{awakened:true,rootIds},health:{hp:60},
    stats:{maxHp:100,maxQi:100},state:{x:100,y:150}};
}

function hit(player,now,cast={},burn=()=>{}) {
  return duringElementCast(player,cast,now,()=>elementHit(player,burn,pierce=>100+100*pierce));
}

test('Quy Nguyên chỉ lấy một đòn trúng mỗi hành động và cần đủ cả năm linh căn',()=>{
  const player=playerWithRoots();
  const incomplete=playerWithRoots(['moc','hoa','tho','thuy']);
  assert.equal(hit(incomplete,1000),100);
  assert.equal(elementSnapshot(incomplete,1000).ng,undefined);
  const cast={};
  hit(player,1000,cast);
  hit(player,2800,cast);
  assert.equal(elementSnapshot(player,2800).ng,1);
  hit(player,2800);
  hit(player,3000);
  assert.equal(elementSnapshot(player,3000).ng,2);
  clearElements(player);
  assert.deepEqual(elementSnapshot(player,3700),{ng:undefined,ngBurst:undefined});
});

test('Quy Nguyên áp dụng đủ năm hành, chốt tâm theo đòn trúng thứ năm rồi nổ một lần',()=>{
  const player=playerWithRoots();
  let qi=0,burn=0;
  player.bossSkills={restoreQi:amount=>qi+=amount};
  const bursts=[];
  const tick=now=>tickElements(player,now,burst=>bursts.push(burst));
  let now=1000;
  for (const [index,{id}] of fiveElements.entries()) {
    const damage=hit(player,now,{},amount=>burn+=amount);
    assert.equal(damage,id==='kim'?110:100);
    assert.equal(elementSnapshot(player,now).ng,index+1);
    if (id==='tho') assert.equal(absorbElementShield(player,10,now+500),6);
    if (id!=='thuy') {
      tick(now+1000);
      if (index===0) assert.equal(player.health.hp,60.5);
      tick(now+2000);
      tick(now+3000);
      now+=3000;
    }
  }
  assert.equal(burn,12);
  assert.equal(qi,3);
  assert.deepEqual(elementSnapshot(player,now).ngBurst,[100,150,now,0]);
  player.state={x:210,y:255};
  tick(now+convergence.windupMs-1);
  assert.equal(bursts.length,0);
  tick(now+convergence.windupMs);
  tick(now+convergence.windupMs+10);
  assert.equal(bursts.length,1);
  assert.equal(bursts[0].x,100);
  assert.equal(bursts[0].y,150);
  assert.equal(elementSnapshot(player,now+convergence.windupMs).ng,undefined);
});

test('Snapshot cũ không phát lại hoa sen sau khi đã vẽ xong',()=>{
  const actor={};
  const snapshot={ngBurst:[10,25,1000,30]};
  syncFiveElements(actor,snapshot,1230);
  assert.equal(actor.ngBurst.at,1200);
  delete actor.ngBurst;
  syncFiveElements(actor,snapshot,3000);
  assert.equal(actor.ngBurst,undefined);
});
