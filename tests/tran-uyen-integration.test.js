import test from 'node:test';
import assert from 'node:assert/strict';
import {createInvasion} from '../scripts/tran-uyen.mjs';
import {tideId,resetMs,battleMs,gatheringMs} from '../src/maps/tran-uyen/event.js';
import {spawn} from '../src/maps/tran-uyen/layout.js';

const player=accountId=>({map:tideId,accountId,health:{hp:300},stats:{attack:100},state:{x:spawn[0],y:spawn[1]}});

test('Thú Triều tập kết chung, tiếp viện, hết giờ và mở lại',()=>{
  const a=player(1),b=player(2);
  const match=createInvasion({hurt:()=>0,reward:assert.fail});
  match.tick(.05,0,[a]);
  assert.equal(match.summary(0).status,'gather');
  match.tick(.05,gatheringMs,[a,b]);
  const view=match.snapshot(b,gatheringMs);
  assert.equal(view.count,2);
  assert.deepEqual(view.lanes,[1,1,1]);
  assert.deepEqual(view.markers,match.snapshot(a,gatheringMs).markers);
  assert.equal(view.mobs.length,0);
  const end=gatheringMs+battleMs;
  match.tick(.05,end,[a]);
  assert.equal(match.summary(end).status,'lost');
  assert.ok(match.expired(end+resetMs));
  match.tick(.05,end+resetMs,[]);
  assert.equal(match.summary(end+resetMs).status,'ready');
});

test('Thú Triều tính sát thương PvE qua 10 đợt, chỉ thưởng người góp sức một lần',()=>{
  const a=player(1),b=player(2),paid=[],bonuses=[];
  const match=createInvasion({hurt:()=>0,reward:(_,ids)=>paid.push(ids),bonus:(source,event,ids)=>bonuses.push([source,ids]),wait:0});
  let now=0;
  for(;now<100000;now+=100){
    match.tick(.1,now,[a,b]);
    if(!match.running)break;
    for(const point of match.snapshot(a,now).markers){
      a.state=point;
      for(const unit of match.nearby(point)){
        const t=unit.target();
        if(Math.hypot(t.x-point.x,t.y-point.y)>2)continue;
        assert.equal(unit.hit(b,100,now),false);
        unit.hit(a,1,now);
        if(unit.target())unit.hit(a,0,now,{reflected:1e6});
      }
    }
  }
  match.tick(.1,now+100,[a,b]);
  const view=match.snapshot(a,now);
  assert.equal(view.wave,10);
  assert.equal(view.status,'won');
  assert.ok(view.score>0);
  assert.deepEqual(paid,[[1]]);
  assert.deepEqual(bonuses,[...Array.from({length:10},(_,i)=>['tide-wave-'+(i+1),[1]]),['tide-top',[1]]]);
});

test('Đánh thường trúng đúng hướng, Ma Khuyển trả đòn và gây chảy máu',()=>{
  const a=player(1),hits=[];
  const match=createInvasion({wait:0,reward:assert.fail,hurt:(_,damage,key,kind,type)=>{
    hits.push([kind,type]);return damage;
  }});
  for(let i=0;i<60;i++)match.tick(.05,i*50,[a]);
  const point=match.snapshot(a,3000).markers[1];
  a.state={x:point.x,y:point.y+60};
  const [enemy]=match.nearby(a.state);
  const technique={reach:95,lane:24,damageMultiplier:1};
  assert.equal(enemy.melee(a,a.state,{x:0,y:1,lx:1,ly:0},technique,3000),false);
  assert.equal(enemy.melee(a,a.state,{x:0,y:-1,lx:1,ly:0},technique,3000),true);
  assert.ok(match.snapshot(a,3000).score>0);
  for(let i=60;i<100;i++)match.tick(.05,i*50,[a]);
  assert.ok(hits.some(([kind,type])=>kind==='huyet-nga'&&type==='hit'));
  assert.ok(hits.some(([,type])=>type==='bleed'));
});

test('Đồng hạng theo đòn hạ, hỗ trợ vẫn có thưởng đợt, không cộng hai lần',()=>{
  const [a,b,c,idle]=[1,2,3,4].map(player),team=[a,b,c,idle],paid=[];
  const match=createInvasion({hurt:()=>0,reward:assert.fail,bonus:(source,event,ids)=>paid.push([source,ids.sort()]),wait:0});
  let index=0;
  for(let now=0;now<10000;now+=100){
    match.tick(.1,now,team);
    const view=match.snapshot(a,now);
    if(view.wave>1)break;
    for(const m of view.markers){
      a.state=b.state=c.state=m;
      const e=[...match.nearby(m)].find(u=>Math.hypot(u.target().x-m.x,u.target().y-m.y)<2);
      if(!e)continue;
      e.hit(c,0,now,{reflected:400});
      const killer=index++%2?a:b;
      e.hit(killer,0,now,{reflected:1e4});
      assert.equal(e.hit(killer,0,now,{reflected:1e4}),false);
    }
  }
  assert.deepEqual(paid,[['tide-wave-1',[1,2,3]]]);
  const board=match.snapshot(c,10000);
  assert.equal(board.kills,0);
  assert.equal(board.rank,undefined);
  assert.equal(board.top.length,2);
  assert.equal(board.top[0].kills+board.top[1].kills,index);
  assert.equal(board.top[1].rank,index%2?2:1);
});
