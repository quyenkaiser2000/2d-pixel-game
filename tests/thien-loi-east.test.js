import test from 'node:test';
import assert from 'node:assert/strict';
import {bell,remnants,ruin,pool} from '../src/maps/thien-loi/eastern-plan.js';
import {canWalk,cell,encounters,landscape,markers,shorePoint,waterAt,zoneAt} from '../src/maps/thien-loi/layout.js';
import {groundPointAt,project,surfaceHeightAt} from '../src/maps/thien-loi/elevation.js';
import {lotusPhase} from '../src/maps/thien-loi/storm-lotus.js';
import {bellEcho} from '../src/maps/thien-loi/bell-ruins.js';

test('Lôi Chung · đế chuông và bốn chân trụ khớp phần sân bị chặn',()=>{
  const {props}=landscape();
  const pieces=props.filter(p=>p.kind==='bell'||p.kind==='remnant');
  assert.equal(pieces.length,5);
  assert.ok(!props.some(p=>p.kind==='hall'));
  const floor=surfaceHeightAt(ruin.x,ruin.y);
  for(const p of pieces){
    assert.equal(surfaceHeightAt(p.x,p.y),floor);
    assert.ok(!canWalk(p.x,p.y));
  }
  for(let dx=-312;dx<=312;dx+=cell)for(let dy=-168;dy<=168;dy+=cell){
    const x=ruin.x+dx,y=ruin.y+dy;
    const blocked=Math.hypot((x-bell.x)/bell.rx,(y-bell.y)/bell.ry)<=1||
      remnants.some(([u,v])=>Math.hypot((dx-u)/32,(dy-v)/15)<=1);
    assert.equal(canWalk(x,y),!blocked,[x,y].join());
  }
  for(const place of [ruin,pool]){
    assert.equal(zoneAt(place.x,place.y),place.name);
    const marker=markers.find(m=>m.name===place.name);
    assert.ok(canWalk(marker.x,marker.y));
  }
});

test('Lôi Trì · tám Lôi Ngư vẫn tiếp cận được từ bờ, thác nối liên tục ở phía Nam',()=>{
  const fish=encounters().filter(p=>waterAt(p.x,p.y));
  assert.equal(fish.length,8);
  const height=surfaceHeightAt(pool.x,pool.y);
  for(const {x,y} of fish){
    assert.equal(surfaceHeightAt(x,y),height);
    assert.ok(!canWalk(x,y));
    const foot=shorePoint(x,y);
    assert.ok(foot&&canWalk(foot.x,foot.y));
    const back=groundPointAt(...project(foot.x,foot.y));
    assert.ok(Math.abs(back.y-foot.y)<.001);
  }
  for(let y=pool.y;y<=3616;y+=cell){
    assert.ok(waterAt(7384,y));
    assert.equal(surfaceHeightAt(7384,y),height);
  }
});

test('Lôi Trì · vệt sét mới dẫn xuống trước khi nước bắn, trụ chuông tắt khi giảm hiệu ứng',()=>{
  const lead=lotusPhase(7.25),impact=lotusPhase(7.35),after=lotusPhase(7.9);
  assert.ok(lead.age<0&&after.age>0);
  assert.equal(lead.id,impact.id);
  assert.equal(after.id,impact.id);
  assert.equal(impact.age,0);
  assert.ok(impact.power>lead.power&&impact.power>after.power);
  assert.equal(bellEcho(8,true),0);
});
