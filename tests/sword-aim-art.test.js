import test from 'node:test';
import assert from 'node:assert/strict';
import {drawSwordAim} from '../src/effects/sword-aim.js';
import {createSwordAim,swordAimProfile} from '../src/skills/sword-aim.js';
import {swordSweepEffect} from '../src/skills/sword-sweep.js';
import {getHeavenSwordProfile} from '../src/skills/heaven-sword.js';
import {heavenBladeEffect} from '../src/skills/heaven-blade.js';
import {swordArts} from '../src/skills/sword-arts.js';

const hero={x:200,y:250};
const world={mapWidth:1000,mapHeight:1000,canWalk:(x,y)=>x<245};
const project=(x,y)=>[x,y-(x>220 ? 7 : 0)];
function preview(action,point,targets=[]) {
  const {previewSwordAim}=createSwordAim(hero,world,()=>targets,()=>undefined);
  const aim=point ? previewSwordAim(action,point) : swordAimProfile(action);
  let depth=0,path=[];
  const fills=[],strokes=[],marks=[];
  const ctx={
    save(){ depth++; },restore(){ depth--; },
    beginPath(){ path=[]; }, closePath(){}, setLineDash(){},
    moveTo(x,y){ path.push([x,y]); }, lineTo(x,y){ path.push([x,y]); },
    fill(){ fills.push(path); },stroke(){ strokes.push({path,color:this.strokeStyle}); },
    fillRect(x,y){ marks.push([x,y]); }
  };
  drawSwordAim(ctx,project,hero,aim);
  assert.equal(depth,0);
  for (const [x,y] of [...fills.flat(),...marks]) assert.ok(Number.isFinite(x+y));
  return {aim,fills,strokes,marks};
}

test('Giữ ô chiêu khi chưa chọn điểm chỉ hiện tầm, không vẽ đích giả',()=>{
  for (const action of ['heaven-sword','flying-sword','myriad-swords','star-vortex']) {
    const {aim,fills,marks,strokes}=preview(action);
    assert.equal(fills.length,0);
    assert.equal(marks.length,0);
    assert.equal(strokes.length,2);
    assert.deepEqual(strokes[0].path[0],project(hero.x,hero.y-aim.range));
  }
});

test('Vòng ngắm Kiếm Tu lấy đúng bán kính sát thương và cao độ mặt đất',()=>{
  const center={x:270,y:250};
  const {radius,innerRadius,tilt}=getHeavenSwordProfile();
  for (const [action,radii] of [['heaven-sword',[radius*tilt,innerRadius*tilt]],
      ['myriad-swords',[swordArts['myriad-swords'].effect.radius]],['star-vortex',[swordArts['star-vortex'].effect.radius]]]) {
    const {fills,aim,strokes}=preview(action,center);
    assert.ok(aim.valid);
    assert.deepEqual(fills.map(points=>points[0]),radii.map(r=>project(center.x,center.y-r)));
    const invalid=preview(action,{x:400,y:250});
    assert.equal(invalid.aim.valid,false);
    assert.notEqual(invalid.strokes.at(-1).color,strokes.at(-1).color);
  }
});

test('Vùng ngắm Hoành Tảo là hình quạt đúng bằng vùng trúng đòn',()=>{
  const {radius,halfAngle}=swordSweepEffect;
  const {fills,aim}=preview('sword-sweep',{x:300,y:250});
  assert.ok(aim.valid);
  assert.deepEqual(fills[0][0],project(hero.x,hero.y));
  const middle=fills[0][13], tip=project(hero.x+radius,hero.y);
  assert.ok(Math.hypot(middle[0]-tip[0],middle[1]-tip[1])<1e-6);
  assert.ok(Math.abs(fills[0][1][0]-project(hero.x+radius*Math.cos(halfAngle),hero.y)[0])<1e-6);
});

test('Vệt ngắm Nhất Kiếm có đủ bề rộng sát thương và không vượt tường',()=>{
  assert.equal(preview('rift-slash').fills.length,0);
  const {fills,aim}=preview('rift-slash',{x:300,y:250});
  const {lane}=swordArts['rift-slash'].effect;
  assert.ok(aim.end.blocked);
  assert.equal(fills.length,1);
  assert.equal(Math.max(...fills[0].map(([x])=>x)),aim.end.x);
  for (const sign of [-1,1]) {
    const tip=project(aim.end.x,aim.end.y+lane*sign);
    assert.ok(fills[0].some(([x,y])=>x===tip[0] && y===tip[1]));
  }
});

test('Phá Phong dừng ở vật cản, Thiên Kiếm Trảm hiện cả vùng thưởng sát thương',()=>{
  const cursor={x:300,y:250};
  const rush=preview('sword-lunge',cursor);
  assert.ok(rush.aim.end.blocked);
  assert.equal(Math.max(...rush.fills[0].map(([x])=>x)),rush.aim.end.x);
  const {fills}=preview('heaven-blade',cursor);
  const {length,halfWidth}=heavenBladeEffect;
  for (const [index,path] of fills.entries()) {
    const reach=index===0 ? length : length/2;
    assert.deepEqual(path.at(-1),project(hero.x-6,hero.y+halfWidth));
    assert.ok(path.some(([x,y])=>x===hero.x+reach && y===hero.y-halfWidth-7));
  }
  assert.equal(fills.length,2);
  assert.equal(preview('sword-lunge',hero).fills.length,0);
});

test('Ngự Kiếm đánh dấu đúng mục tiêu và giữ dấu ngắm trong màn hình khi nhắm Côn',()=>{
  const point={x:232,y:246};
  const mob={key:'mob',x:228,y:250,radius:16};
  const boss={...mob,aimX:588,aimY:250,radius:360};
  for (const [target,origin] of [[mob,mob],[boss,point]]) {
    const {aim,marks}=preview('flying-sword',point,[target]);
    assert.ok(aim.valid);
    assert.deepEqual(marks.at(-1),project(origin.x,origin.y));
  }
});
