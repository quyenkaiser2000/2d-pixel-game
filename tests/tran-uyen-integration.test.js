import test from 'node:test';
import assert from 'node:assert/strict';
import {createInvasion as openInvasion} from '../scripts/tran-uyen.mjs';
import {tideId,resetMs,battleMs,gatheringMs,tideSchedule,tideWindows} from '../src/maps/tran-uyen/event.js';
import {lootSources,tideTurns} from '../src/characters/loot-catalog.js';
import {scrollRules} from '../src/skills/tuyet-hoc.js';
import {spawn} from '../src/maps/tran-uyen/layout.js';

// Một khung giờ mở từ mốc 0, dài hơn mọi trận trong các test dưới đây.
const oneSlot=()=>({open:true,windowStart:0,closesAt:1e9,nextStart:1e9});
const createInvasion=options=>openInvasion({schedule:oneSlot,...options});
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
  assert.equal(match.snapshot(a,end,true).result.reason,'timeout');
  assert.equal(match.snapshot(a,end,true).result,undefined);
  assert.equal(match.snapshot(b,end,true).result.elapsed,battleMs);
  assert.ok(match.expired(end+resetMs));
  match.tick(.05,end+resetMs,[]);
  const closed=match.summary(end+resetMs);
  assert.equal(closed.status,'closed');
  assert.equal(closed.opensAt,1e9);
  // Khung giờ này đã đánh xong: có người chờ cũng không mở thêm trận.
  match.tick(.05,end+resetMs+100,[a]);
  assert.equal(match.summary(end+resetMs+100).status,'closed');
  assert.match(match.refusal(end+resetMs+100),/^Trấn Uyên chưa mở/);
});

test('Thú Triều tính sát thương PvE qua 10 đợt, chỉ thưởng người góp sức một lần',async()=>{
  const a=player(1),b=player(2),paid=[],bonuses=[];
  const match=createInvasion({hurt:()=>0,wait:0,
    reward:async(_,ids)=>{paid.push(ids);return [{accountId:1,gifts:[{id:'linh-thach',count:30}]}];},
    bonus:async(source,event,ids)=>{bonuses.push([source,ids]);return [{accountId:1}];}});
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
  await Promise.resolve();
  const view=match.snapshot(a,now);
  assert.equal(view.receipts[tideId][0].count,30);
  assert.equal(view.receipts['tide-top'],'limited');
  assert.equal(match.snapshot(b,now).receipts,undefined);
  assert.equal(view.wave,10);
  assert.equal(view.status,'won');
  assert.equal(view.result.reason,'victory');
  assert.equal(view.result.completed,10);
  assert.equal(view.result.ranked[0].rank,1);
  assert.equal(view.result.ranked[1].kills,0);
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

const vietnam=time=>Date.parse('2026-12-24T'+time+'+07:00');

test('Trấn Uyên mở 12:00 và 19:30 giờ Việt Nam, mỗi khung giờ một lượt thưởng',()=>{
  const starts=['12:00:00','19:30:00'].map(vietnam);
  assert.equal(tideSchedule(starts[0]-1).open,false);
  assert.equal(tideSchedule(starts[0]-1).nextStart,starts[0]);
  for(const start of starts){
    assert.equal(tideSchedule(start).windowStart,start);
    assert.equal(tideSchedule(start).closesAt,start+gatheringMs+battleMs);
  }
  assert.equal(tideSchedule(starts[0]+gatheringMs+battleMs).nextStart,starts[1]);
  assert.equal(tideSchedule(starts[1]+gatheringMs+battleMs).nextStart,starts[0]+24*3600_000);
  assert.equal(tideTurns,tideWindows.length);
  assert.equal(scrollRules.daily,tideTurns);
  for(const id of [tideId,'tide-top','tide-scroll','tide-wave-1','tide-wave-10'])assert.equal(lootSources[id].limit,tideTurns);
});

test('Đúng giờ là tập kết dù chưa có ai, đủ 5 phút thì khai chiến',()=>{
  const news=[],a=player(1),start=vietnam('19:30:00');
  const match=openInvasion({hurt:()=>0,reward:assert.fail,announce:m=>news.push(m)});
  match.tick(.05,start-60_000,[]);
  const before=match.summary(start-60_000);
  assert.deepEqual([before.status,before.remaining,before.event],['closed',60_000,undefined]);
  assert.equal(match.refusal(start-60_000),'Trấn Uyên chưa mở. Trận kế tiếp lúc 19:30.');
  assert.ok(match.expired(start-60_000));
  // Vào đúng lúc mở cửa, trước nhịp máy chủ kế tiếp, vẫn không bị từ chối hay mời ra.
  assert.equal(match.refusal(start),undefined);
  assert.equal(match.expired(start),false);
  match.tick(.05,start+50,[]);
  const first=match.summary(start+50);
  assert.equal(first.status,'gather');
  assert.equal(first.deadline,start+gatheringMs);
  assert.deepEqual(news,['Ma Uyên dị động! Thú Triều sẽ bắt đầu sau 5 phút. Mở Thú Triều để tập kết tại Trấn Uyên.']);
  // Vào rồi ra trong lúc tập kết không đặt lại giờ.
  match.tick(.05,start+60_000,[a]);
  match.tick(.05,start+90_000,[]);
  assert.equal(match.summary(start+90_000).deadline,first.deadline);
  match.tick(.05,start+gatheringMs-1,[a]);
  assert.equal(match.summary(start+gatheringMs-1).status,'gather');
  match.tick(.05,start+gatheringMs,[a]);
  assert.equal(match.summary(start+gatheringMs).status,'running');
  assert.equal(match.summary(start+gatheringMs).event,first.event);
});

test('Đến muộn vào là khai chiến ngay, không ai đến thì đóng khi hết khung giờ',()=>{
  const start=vietnam('12:00:00'),late=start+15*60_000,closes=start+gatheringMs+battleMs;
  const play=visitors=>{
    const match=openInvasion({hurt:()=>0,reward:assert.fail});
    match.tick(.05,start,[]);
    match.tick(.05,start+gatheringMs,[]);
    assert.equal(match.summary(start+gatheringMs).status,'ready');
    assert.equal(match.summary(start+gatheringMs).deadline,closes);
    match.tick(.05,late,visitors);
    return match;
  };
  const joined=play([player(1)]);
  assert.equal(joined.summary(late).status,'running');
  assert.equal(joined.summary(late).deadline,late+battleMs);
  // Trận bắt đầu muộn vẫn đánh đủ 20 phút, và vẫn nhận tiếp viện sau khi khung giờ khép.
  joined.tick(.05,closes+1000,[player(1)]);
  assert.equal(joined.summary(closes+1000).status,'running');
  assert.equal(joined.refusal(closes+1000),undefined);
  const empty=play([]);
  empty.tick(.05,closes,[]);
  assert.equal(empty.summary(closes).status,'closed');
  assert.equal(empty.refusal(closes),'Trấn Uyên chưa mở. Trận kế tiếp lúc 19:30.');
});

test('Bỏ trống giữa trận thì vào lại được trong khung giờ, cùng mã trận để không nhận thưởng hai lần',()=>{
  const start=vietnam('12:00:00'),news=[],a=player(1);
  const match=openInvasion({hurt:()=>0,reward:assert.fail,announce:m=>news.push(m)});
  match.tick(.05,start,[a]);
  const battle=start+gatheringMs,{event}=match.summary(start);
  match.tick(.05,battle,[a]);
  match.tick(.05,battle+1000,[]);
  match.tick(.05,battle+1000+resetMs,[]);
  assert.equal(match.summary(battle+1000+resetMs).status,'ready');
  assert.match(news.at(-1),/Có thể vào lại trước 12:25\.$/);
  match.tick(.05,battle+90_000,[a]);
  assert.equal(match.summary(battle+90_000).status,'running');
  assert.equal(match.summary(battle+90_000).event,event);
  // Máy chủ khởi động lại giữa khung giờ cũng ra đúng mã trận đó.
  const restarted=openInvasion({hurt:()=>0,reward:assert.fail});
  restarted.tick(.05,battle+120_000,[a]);
  assert.equal(restarted.summary(battle+120_000).event,event);
  const evening=openInvasion({hurt:()=>0,reward:assert.fail});
  evening.tick(.05,vietnam('19:30:00'),[a]);
  assert.notEqual(evening.summary(vietnam('19:30:00')).event,event);
});

test('Quái vượt tuyến và phá tế đàn trước khi hết giờ',()=>{
  const a=player(1),match=createInvasion({hurt:()=>0,reward:assert.fail,wait:0});
  for(let t=0;t<battleMs;t+=100){
    match.tick(.1,t,[a]);
    if(!match.running)break;
  }
  const s=match.snapshot(a,battleMs);
  assert.ok(s.breach.lanes.length);
  assert.equal(s.reason,'altar');
  assert.equal(s.hp,0);
});

test('Trấn Uyên giữ số hạ, sát thương và thứ hạng qua nhiều lần gục',()=>{
  const a=player(1),match=createInvasion({wait:0,hurt:()=>0,reward:assert.fail});
  match.tick(.05,0,[a]);
  const point=match.snapshot(a,0).markers[0];
  a.state=point;
  const [unit]=match.nearby(point);
  assert.ok(unit.hit(a,0,0,{reflected:1e6}));
  const earned=match.snapshot(a,0);
  assert.equal(earned.kills,1);
  for(let i=0;i<6;i++){
    a.health.hp=0;
    a.health.deadUntil=i*6000+5000;
    match.tick(.05,i*6000+100,[a]);
    a.health={hp:300,deadUntil:0};
    a.state={x:spawn[0],y:spawn[1]};
    match.tick(.05,i*6000+5000,[a]);
    const view=match.snapshot(a,i*6000+5000);
    assert.equal(view.kills,1);
    assert.equal(view.rank,1);
    assert.equal(view.score,earned.score);
  }
});
