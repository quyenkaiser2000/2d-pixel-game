import {test} from 'node:test';
import assert from 'node:assert/strict';
import {landscape,canWalk,mapWidth,mapHeight,cell,spawn,rivers,bridges,LAVA,DECK} from '../src/maps/xich-diem/layout.js';
import {terraces,onPavement} from '../src/maps/xich-diem/court-plan.js';
import {clearance,flowAt,heatPulse} from '../src/maps/xich-diem/lava-flow.js';
import {reflectedHeat} from '../src/maps/xich-diem/lava-light.js';

const {at}=landscape();

test('Xích Diễm · dòng chảy bám sông tới biên bản đồ và tách quanh đảo giữa hồ',()=>{
  for(const river of rivers)for(const [y,x] of river){
    const {dx,dy}=flowAt(x,y);
    assert.ok(dy>0&&Math.abs(Math.hypot(dx,dy)-1)<1e-6);
  }
  for(const side of [-1,1]){
    const x=6216+side*300;
    const upper=flowAt(x,3000),lower=flowAt(x,3440);
    assert.ok(upper.dx*side>0&&lower.dx*side<0);
    assert.ok(upper.dy>0&&lower.dy>0);
  }
  assert.notEqual(flowAt(5916,3000).v,flowAt(6516,3000).v);
});

test('Xích Diễm · lớp dung nham chuyển động nằm trong lòng hồ và không tràn lên cầu',()=>{
  let active=0;
  for(let y=0;y<mapHeight;y+=cell*2)for(let x=0;x<mapWidth;x+=cell*2){
    const weight=clearance(at,x,y);
    if(!weight)continue;
    assert.equal(at(x,y),LAVA);
    assert.ok(weight>0&&weight<=1);
    active++;
  }
  assert.ok(active>0);
  for(const [x,y,w,h] of bridges){
    assert.equal(at(x,y),DECK);
    for(let u=x-w/2;u<=x+w/2;u+=cell)for(let v=y-h/2;v<=y+h/2;v+=cell){
      assert.equal(clearance(at,u,v),0);
    }
  }
});

test('Xích Diễm · sân lát đá không bị chặn bởi hồ dưới móng Ma Viên Điện',()=>{
  for(const p of terraces){
    for(let y=Math.ceil((p.y-p.h)/cell)*cell;y<=p.y+p.h;y+=cell){
      for(let x=Math.ceil((p.x-p.w)/cell)*cell;x<=p.x+p.w;x+=cell){
        if(onPavement(p,x,y))assert.notEqual(at(x,y),LAVA);
      }
    }
  }
  for(const side of [-1,1]){
    for(let d=360;d<=404;d+=4)assert.ok(canWalk(3900+side*d,800));
    assert.equal(canWalk(3900+side*428,800),false);
  }
});

test('Xích Diễm · ánh phản chiếu theo mặt dung nham gần nhất và tắt ở điểm vào',()=>{
  assert.equal(reflectedHeat(at,...spawn),null);
  for(const side of [-1,1])assert.ok(reflectedHeat(at,3900+side*404,800).dx*side>0);
  const middle=reflectedHeat(at,5752,3240),edge=reflectedHeat(at,5752,3200);
  assert.ok(edge.dy<0&&edge.power>middle.power&&middle.power>0);
  let prev=heatPulse(5752,3200,0);
  for(let i=1;i<=3600;i++){
    const level=heatPulse(5752,3200,i/60);
    assert.ok(level>=0&&level<=1&&Math.abs(level-prev)<.026);
    prev=level;
  }
});
