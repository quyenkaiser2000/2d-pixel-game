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
  const a=player(1),b=player(2),paid=[];
  const match=createInvasion({hurt:()=>0,reward:(_,ids)=>paid.push(ids),wait:0});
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
