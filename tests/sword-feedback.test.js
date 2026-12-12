import assert from 'node:assert/strict';
import test from 'node:test';
import {directions} from '../src/characters/directions.js';
import {randomFrom} from '../src/engine/pixels.js';
import {createSwordMotes} from '../src/effects/sword-motes.js';
import {drawDashTrail} from '../src/effects/sword-wake.js';
import {drawSwordQiTrail} from '../src/effects/sword-qi-fx.js';
import {techniques} from '../src/skills/sword-combo.js';
import {createFlyingSwordCast,flyingSwordEffect} from '../src/skills/flying-sword.js';
import {createFlyingSwordFx,seedEvents} from '../src/effects/flying-sword-fx.js';

function pixelLog() {
  return {globalAlpha:.6, pixels:[], fillRect(x,y,w,h) {
    assert.ok([x,y,w,h].every(Number.isInteger));
    this.pixels.push({x,y,w,h,alpha:this.globalAlpha});
  }};
}

test('Vệt lướt nằm sau hướng di chuyển, kể cả lúc Phá Phong nhắm lệch hướng sprite',()=>{
  for (const [direction,axis] of Object.entries(directions)) {
    const ctx=pixelLog();
    const ghost={direction,age:0,life:.19,progress:.25};
    drawDashTrail(ctx,ghost);
    assert.ok(ctx.pixels.some(({x,y})=>x*axis.x+(y+9)*axis.y < -9));
    assert.equal(ctx.globalAlpha,.6);
  }
  const ctx=pixelLog();
  const ghost={direction:1,swordLunge:true,swordAim:{x:0,y:-1},age:0,life:.22,progress:.15};
  drawDashTrail(ctx,ghost);
  assert.ok(ctx.pixels.some(({y})=>y>1));
  const count=ctx.pixels.length;
  drawDashTrail(ctx,{...ghost,age:ghost.life});
  assert.equal(ctx.pixels.length,count);
});

test('Chỉ trúng đòn mới lóe sáng, giảm hiệu ứng vẫn thấy điểm trúng đúng cao độ',()=>{
  const ctx=pixelLog(), reduced={matches:true};
  const fx=createSwordMotes(ctx,randomFrom(1234),reduced,()=>7);
  fx.burst(80,100,0,1,10,true);
  fx.drawCombatMotes();
  assert.equal(ctx.pixels.length,2);
  fx.updateMotes(.6);
  ctx.pixels.length=0;
  fx.burst(80,100,25,1,20,false,true);
  fx.drawCombatMotes();
  assert.equal(ctx.pixels.length,4);
  assert.ok(ctx.pixels.some(p=>p.x===78 && p.y===67 && p.w===5));
  assert.equal(ctx.globalAlpha,.6);
  fx.updateMotes(.6);
  ctx.pixels.length=0;
  fx.drawCombatMotes();
  assert.equal(ctx.pixels.length,0);
});

test('Vệt Kiếm Khí dùng lại khung hình, tách màu vũ khí và lớp sáng khi giảm hiệu ứng',t=>{
  const previous={OffscreenCanvas:globalThis.OffscreenCanvas,ImageData:globalThis.ImageData};
  t.after(()=>{
    for (const [key,value] of Object.entries(previous)) {
      if (value===undefined) delete globalThis[key];
      else globalThis[key]=value;
    }
  });
  let sheets=0, uploads=0, draws=0;
  globalThis.OffscreenCanvas=class {
    constructor(){sheets++;}
    getContext(){return {canvas:this,putImageData(){uploads++;}};}
  };
  globalThis.ImageData=class {
    constructor(data,h){this.data=typeof data==='number' ? new Uint8ClampedArray(data*h*4):data;}
  };
  const ctx={save(){},restore(){},drawImage(){draws++;}};
  for (const technique of techniques) {
    const before=uploads;
    drawSwordQiTrail(ctx,technique,technique.strike-.001,false);
    assert.equal(uploads,before);
    drawSwordQiTrail(ctx,technique,technique.strike,false);
    assert.equal(uploads,before+2);
    drawSwordQiTrail(ctx,technique,technique.strike,false);
    assert.equal(uploads,before+2);
    drawSwordQiTrail(ctx,technique,technique.strike,false,{id:'kiem-quang-bang-vu'});
    assert.equal(uploads,before+4);
    drawSwordQiTrail(ctx,technique,technique.strike,true);
    assert.equal(uploads,before+5);
  }
  assert.equal(sheets,2);
  assert.equal(draws,21);
  // Many different appearances still share one bounded ring of six strips.
  for (let i=0;i<6;i++) for (const technique of techniques) {
    for (let frame=0;frame<12;frame++) drawSwordQiTrail(ctx,technique,
      technique.strike+(technique.release+.075-technique.strike)*frame/12,Boolean(i%2));
  }
  assert.equal(sheets,6);
});

test('Ngự Kiếm chỉ vẽ lớp trước từ khi có kiếm bay, kể cả khi nhiều người vận chiêu',()=>{
  const create=()=>createFlyingSwordCast({x:200,y:200,axis:directions[1],direction:1});
  const fx=createFlyingSwordFx();
  const early=create(), launched=create();
  let samples=0;
  const project=(x,y,z=0)=>{ samples++; return [x,y-z]; };
  early.update(flyingSwordEffect.summon-.02);
  fx.draw({},project,'front',[early]);
  assert.equal(samples,0);
  launched.update(flyingSwordEffect.summon);
  seedEvents(launched);
  fx.draw({},project,'front',[early,launched]);
  assert.ok(samples>0);
});
