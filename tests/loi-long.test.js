import test from 'node:test';
import assert from 'node:assert/strict';
import {createTrialRoom} from '../scripts/trial-room.mjs';
import {trialById,trialSpawns} from '../src/maps/trials.js';
import {huntSpecies,huntAttackContains} from '../src/maps/regional-hunts.js';
import {dragonFrame} from '../src/maps/thien-loi/dragon.js';

const plan=trialById.get('thien-loi');
const home=trialSpawns(plan).at(-1);
const player=(accountId,x,y=0)=>({accountId,health:{},state:{x:home.x+x,y:home.y+y}});
const moves=huntSpecies.get('thien-loi-boss-0').attacks;

test('Lôi Long · ngưỡng nửa máu, khe né giữa sáu tia, dấu sét khóa theo từng người và tâm an toàn',()=>{
  const hits=[];
  const room=createTrialRoom(plan,{preview:true,mode:0,expiresAt:900000},1,
    (p,s,power)=>hits.push([p.accountId,power]),()=>1,()=>{});
  const a=player(1,100),b=player(2,150,87),party=[a,b];
  let now=1000;
  const step=ms=>{
    room.tick(.05,now+=ms,party);
    return room.snapshot(now).mobs[0];
  };
  const [dragon]=room.nearby(home);
  assert.equal(dragon.snapshot(now).maxHp,80000);
  dragon.hit(a,1,now,{reflected:plan.hp/2});
  const star=step(50);
  assert.equal(star.attack.index,3);
  assert.equal(star.attack.zones.length,6);
  assert.equal(hits.length,0);
  const end=step(star.attack.remaining);
  assert.deepEqual(hits.map(h=>h[0]),[1]);
  assert.ok(hits[0][1]>1.5);
  hits.length=0;
  function afterClaw(previous){
    // Sau mỗi chiêu là vài đòn đánh thường rồi mới tới chiêu kế.
    let next=step(previous.attack.remaining),claws=0;
    while(moves[next.attack.index].basic){
      claws++;
      const rest=step(next.attack.remaining);
      next=step(rest.attack.remaining);
    }
    assert.ok(claws>=2);
    return next;
  }
  const marks=afterClaw(end);
  assert.equal(marks.attack.index,2);
  assert.equal(marks.attack.zones.length,2);
  const locked=marks.attack.zones[1].x;
  b.state.x=home.x-145;
  assert.equal(marks.attack.zones[1].x,locked);
  hits.length=0;
  const impact=step(marks.attack.remaining);
  assert.deepEqual(hits.map(h=>h[0]),[1]);
  const dash=afterClaw(impact);
  assert.equal(dash.attack.index,0);
  const dashEnd=step(dash.attack.remaining);
  const ring=afterClaw(dashEnd);
  assert.equal(ring.attack.index,4);
  hits.length=0;
  step(ring.attack.remaining);
  assert.deepEqual(hits.map(h=>h[0]),[2]);
});

test('Thiên Kiếp Hoàn · biên trong và ngoài trùng với cảnh báo',()=>{
  const ring=moves[4];
  for(const [x,hit] of [[0,false],[103,false],[104,true],[325,true],[326,false]]){
    assert.equal(huntAttackContains(ring,{x:0,y:0},{},{x,y:0}),hit);
  }
});

test('Lôi Long · sáu dáng bay và các khung thi triển theo thời gian của cả ba độ khó',()=>{
  const flight=new Set(),all=new Set();
  for(let i=0;i<10;i++)flight.add(dragonFrame({phase:'chase',hp:10,maxHp:10},i*92,false));
  assert.equal(flight.size,6);
  for(const speed of [1,1.15,1.3])for(const [index,skill] of moves.entries()){
    for(const phase of ['windup','recovery']){
      const duration=Math.round(skill[phase]/speed);
      for(let remaining=duration;remaining>=0;remaining-=25){
        const frame=dragonFrame({phase,attack:{duration,index,remaining}},0,false);
        assert.ok(Number.isInteger(frame) && frame>=0 && frame<14);
        all.add(frame);
      }
    }
  }
  assert.equal(new Set([...all,...flight]).size,14);
});

for(const mode of [0,1,2])test('Lôi Long · đánh thường và hồi chiêu độc lập ở mức '+mode,()=>{
  const room=createTrialRoom(plan,{preview:true,mode},1,()=>true,()=>1,()=>{});
  const [boss]=room.nearby(home),hero=player(1,80);
  assert.equal(boss.snapshot(0).attackPower,[600,780,1020][mode]);
  assert.equal(boss.snapshot(0).defense,[60,72,90][mode]);
  const last=new Map(),repeated=new Set();
  let phase,needBasic=false,count=0;
  for(let now=1000;now<=91000;now+=50){
    if(now===31000){
      boss.hit(hero,1,now,{reflected:Math.ceil(boss.snapshot(now).maxHp/2)});
      needBasic=false;
    }
    room.tick(.05,now,[hero]);
    const m=boss.snapshot(now);
    if(m.phase==='windup' && phase!=='windup'){
      const a=moves[m.attack.index];
      if(a.basic){
        count++;
        needBasic=false;
      }else{
        assert.ok(!needBasic);
        if(last.has(a)){
          assert.ok(now-last.get(a)>=a.cooldown,a.name);
          repeated.add(a);
        }
        last.set(a,now);
        needBasic=true;
      }
    }
    phase=m.phase;
  }
  assert.equal(repeated.size,5);
  assert.ok(count>=15);
});
