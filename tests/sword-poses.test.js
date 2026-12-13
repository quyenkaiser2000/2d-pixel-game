import test from 'node:test';
import assert from 'node:assert/strict';
import {techniques} from '../src/skills/sword-combo.js';
import {castPoseDuration,swordCastPose,swordStrikePose} from '../src/skills/sword-poses.js';
import {directions} from '../src/characters/directions.js';
import {swordArm,footPlant} from '../src/characters/sword-footwork.js';
import {createDrapery} from '../src/characters/sword-drapery.js';

function collect(duration,sample) {
  const keys=new Set(), poses=new Set();
  for (let step=0;step<1000;step++) {
    const pose=sample(step*duration/1000);
    assert.ok(pose.row>=0 && pose.row<3 && pose.frame>=0 && pose.frame<4);
    for (const field of ['lean','bend','arm','silk']) assert.ok(Number.isFinite(pose[field]));
    assert.ok(pose.silk>=0 && pose.silk<=11);
    if (!keys.has(pose.key)) {
      poses.add([pose.row,pose.frame,pose.lean,pose.bend,pose.arm,pose.silk].join('/'));
      keys.add(pose.key);
    }
  }
  assert.equal(keys.size,poses.size);
  return keys.size;
}

test('Mỗi thức có 12 tư thế, trùng thời điểm chạm kiếm kể cả khi giữ khung trúng',()=>{
  for (const t of techniques) {
    assert.equal(collect(t.end,age=>swordStrikePose(t,age)),12);
    const impact=swordStrikePose(t,t.strike);
    assert.equal(impact.frame,2);
    assert.equal(impact.arm,0);
    assert.equal(impact.impact,1);
    assert.equal(impact.row,t.spriteRow);
    const paused=swordStrikePose(t,t.strike+.01,.01);
    assert.deepEqual([paused.lean,paused.bend,paused.arm],[impact.lean,impact.bend,impact.arm]);
    assert.equal(swordStrikePose(t,t.release).recovery,0);
    assert.equal(swordStrikePose(t,t.end).recovery,1);
  }
});

test('Mười một kiếm kỹ có từ 8 đến 16 mốc riêng, kết thúc đúng hạn ở cả tám hướng',()=>{
  assert.equal(Object.keys(castPoseDuration).length,11);
  for (const [name,duration] of Object.entries(castPoseDuration)) {
    const keys=collect(duration,age=>swordCastPose(name,age,1));
    assert.ok(keys>=8 && keys<=16,name);
    for (const direction of Object.keys(directions).map(Number)) {
      assert.equal(swordCastPose(name,duration/2,direction).direction,direction);
      assert.equal(swordCastPose(name,-.001,direction),undefined);
      assert.equal(swordCastPose(name,duration,direction),undefined);
    }
  }
});

test('Tay chém đối xứng theo hướng, giữ nguyên điểm nối trong tay áo và ngoài vành nón',()=>{
  for (const arm of [-30,10,35]) {
    for (const row of [0,1,2]) {
      const sample=d=>swordArm({direction:d,frame:2,row,arm},[24*d,row===1?-40:-12],true);
      const right=sample(1),left=sample(-1);
      assert.deepEqual(left.tip,[-right.tip[0],right.tip[1]]);
      assert.ok(right.pivot>=(row===1?17:14));
      assert.equal(right.pivot*right.scale+right.pivot*(1-right.scale),right.pivot);
    }
  }
  for (const side of [-1,1]) {
    assert.deepEqual(footPlant(0,side),footPlant(14,side));
    assert.equal(footPlant(0,side).lift,0);
  }
});

test('Tóc và tà áo chuyển động trễ khác nhau, đổi hướng đặt lại quán tính',()=>{
  const draws=[];
  const ctx={save(){},scale(){},restore(){},drawImage(sheet,x,y){
    assert.equal(this.imageSmoothingEnabled,false);
    draws.push([x/96,y/80]);
  }};
  const draw=createDrapery(ctx,{}, {player:{appearance:'female',skin:'truc-anh'},stride:0});
  draw(0,1,0,-27,-15);
  draw(.03,1,11,-27,-15);
  assert.ok(draws[2][0]>draws[3][0]);
  draw(.04,-1,11,-27,-15);
  assert.deepEqual(draws.slice(-2),[[11,6],[11,7]]);
  draw(.09,-1,undefined,-27,-15);
  assert.ok(draws[6][0]<draws[7][0]);
  draw(.21,-1,undefined,-27,-15);
  assert.equal(draws.length,8);
});
