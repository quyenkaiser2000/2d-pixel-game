import assert from 'node:assert/strict';
import test from 'node:test';
import {absorbElementShield,clearElements,duringElementCast,elementHit,elementSnapshot,tickElements} from '../scripts/five-elements.mjs';
import {drawFiveElementsAura,syncFiveElements} from '../src/effects/five-elements-fx.js';
import {convergence,fiveElements} from '../src/skills/five-elements.js';

function playerWithRoots(rootIds=fiveElements.map(({id})=>id)) {
  return {accountId:7,spiritRoots:{awakened:true,convergenceAwakened:true,rootIds},health:{hp:60},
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
  const dormant=playerWithRoots();
  delete dormant.spiritRoots.convergenceAwakened;
  hit(dormant,1000);
  assert.equal(elementSnapshot(dormant,1000).ng,undefined);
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

test('Quy Nguyên áp dụng đúng thời lượng từng hành và chốt tâm khi đòn thứ năm trúng',()=>{
  const player=playerWithRoots();
  let qi=0,burn=0;
  player.bossSkills={restoreQi:amount=>qi+=amount};
  const bursts=[];
  const tick=now=>tickElements(player,now,burst=>bursts.push(burst));
  const effects=now=>elementSnapshot(player,now,{self:true}).ngEffects;
  hit(player,1000);
  assert.equal(effects(1000)[0],10_000);
  tick(2000);
  assert.equal(player.health.hp,61.5);
  hit(player,2500,{},amount=>burn+=amount);
  assert.equal(effects(2500)[1],5000);
  hit(player,4000);
  assert.equal(effects(4000)[2],5000);
  assert.equal(absorbElementShield(player,8,4100),0);
  assert.equal(absorbElementShield(player,5,4200),3);
  assert.equal(effects(4200)[2],0);
  assert.equal(hit(player,5500),110);
  assert.equal(effects(5500)[3],10_000);
  const normal=duringElementCast(player,{},6999,()=>elementHit(player,()=>{},pierce=>100+100*pierce),{accumulates:false});
  assert.equal(normal,110);
  assert.equal(elementSnapshot(player,6999).ng,4);
  assert.equal(hit(player,7000),110);
  assert.equal(effects(7000)[4],10_000);
  assert.equal(qi,0);
  assert.deepEqual(elementSnapshot(player,7000).ngBurst,[100,150,7000,0]);
  player.state={x:210,y:255};
  const impact=7000+convergence.windupMs;
  tick(impact-1);
  assert.equal(bursts.length,0);
  tick(impact);
  tick(impact+10);
  assert.equal(bursts.length,1);
  assert.deepEqual([bursts[0].x,bursts[0].y],[100,150]);
  assert.equal(elementSnapshot(player,impact).ng,undefined);
  assert.equal(elementSnapshot(player,impact,{self:true}).ngCooldown,30_000);
  assert.equal(hit(player,8000),110);
  assert.equal(elementSnapshot(player,8000).ng,undefined);
  tick(17_000);
  assert.equal(qi,50);
  assert.equal(player.health.hp,75);
  assert.ok(Math.abs(burn-12)<1e-9);
  assert.equal(hit(player,17_001),100);
  assert.equal(elementSnapshot(player,17_001,{self:true}).ngEffects,undefined);
});

test('Hồi chiêu Quy Nguyên giữ qua khi đổi map và nối lại cùng máy chủ',()=>{
  const player=playerWithRoots();
  player.elementCooldowns=new Map();
  for (let i=0;i<5;i++) hit(player,1000+i*1500);
  const impact=7000+convergence.windupMs;
  tickElements(player,impact,()=>{});
  clearElements(player);
  const later={...player,health:{hp:100}};
  const lockedCast={};
  hit(later,impact+29_999,lockedCast);
  assert.equal(elementSnapshot(later,impact+29_999,{self:true}).ngCooldown,1);
  hit(later,impact+30_000,lockedCast);
  assert.equal(elementSnapshot(later,impact+30_000).ng,undefined);
  hit(later,impact+30_000);
  assert.equal(elementSnapshot(later,impact+30_000).ng,1);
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

test('Chưa tích đủ năm hành thì không vẽ gì dưới chân',()=>{
  const touched=[];
  const ctx=new Proxy({},{get:(_,name)=>(...args)=>touched.push([name,args]),set:(_,name)=>touched.push([name])});
  const at=(x,y)=>[x,y];
  for (let ngCount=0;ngCount<=5;ngCount++) for (const front of [false,true]) {
    drawFiveElementsAura(ctx,{x:10,y:20,hp:50,ngCount,player:{}},at,3,false,front);
  }
  assert.deepEqual(touched,[]);
});
