import test from 'node:test';
import assert from 'node:assert/strict';
import {foundationGather, releaseTime, riteFrame, drawBreakthrough} from '../src/effects/breakthrough.js';

test('Trúc Cơ đợi kết quả máy chủ trước khi triệu kiếm và hạ nhân vật về mặt hồ',()=>{
  const rite={stage:11,start:1000,phase:'gather'};
  assert.equal(riteFrame(rite,1,false).power,0);
  const waiting=riteFrame(rite,15,false);
  assert.equal(waiting.gather,true);
  assert.equal(waiting.power,1);
  const atlas={};
  const stamps=[];
  const ctx={
    globalAlpha:1,save(){},restore(){},translate(){},rotate(){},fillRect(){},
    createRadialGradient(){return {addColorStop(){}};},
    createLinearGradient(){return {addColorStop(){}};},
    drawImage(image,sx){if (image===atlas) stamps.push(sx);}
  };
  drawBreakthrough(ctx,waiting,atlas,false);
  assert.ok(!stamps.includes(104));
  const release={...rite,phase:'release',start:15000};
  assert.equal(riteFrame(release,15,false).lift,waiting.lift);
  drawBreakthrough(ctx,riteFrame(release,16.5,false),atlas,false);
  assert.equal(stamps.filter(x=>x===104).length,6);
  assert.ok(riteFrame(release,18.49,false).lift<.01);
  assert.equal(riteFrame(release,18.5,false),undefined);
  assert.equal(foundationGather+releaseTime(11),5600);
});

test('Hiệu ứng không dịch chuyển nhân vật khi giảm chuyển động và tự kết thúc ở mọi mốc',()=>{
  for(const stage of [0,4,7,10,11]) {
    const rite={stage,start:0,phase:'release'};
    const end=releaseTime(stage)/1000;
    assert.equal(riteFrame(rite,end/2,true).lift,0);
    assert.equal(riteFrame(rite,end,false),undefined);
    assert.equal(riteFrame(rite,end/2,false).power,1);
  }
  assert.equal(riteFrame(undefined,0,false),undefined);
});
