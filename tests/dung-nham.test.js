import assert from 'node:assert/strict';
import test from 'node:test';
import {createSwordsman} from '../src/characters/swordsman.js';
import {createSwordEffects} from '../src/effects/sword-environment.js';
import {traceWalk} from '../src/engine/walk-collision.js';
import {findWalkingRoute} from '../src/engine/walking-route.js';
import {canWalk,combatSiteProps,combatSites,isMagma,mapHeight,mapWidth,spawn} from '../src/maps/dung-nham/expedition-layout.js';
import {dashLanding} from '../src/net/pvp-rules.js';
import {techniques} from '../src/skills/sword-combo.js';

test('Dung Nham có đường đi trên cầu đá qua cả hai đầu cầu',async()=>{
  const world={canWalk,mapWidth,mapHeight};
  const westBank={x:752,y:520}, eastBank={x:1470,y:464};
  for (const [origin,destination] of [[westBank,eastBank],[eastBank,westBank]]) {
    assert.ok(canWalk(origin.x,origin.y));
    const route=await findWalkingRoute(world,origin,destination);
    assert.deepEqual(route?.at(-1),destination);
    let from=origin;
    for (const to of route) {
      assert.equal(traceWalk(canWalk,from.x,from.y,to.x-from.x,to.y-from.y,1).blocked,false);
      from=to;
    }
  }
});

test('Đi bộ, lướt và lao dài đều dừng trên mặt cầu ở hai mép giáp dung nham',()=>{
  const x=1043, y=523;
  for (const [direction,edge] of [[-1,489],[1,557]]) {
    const axis={x:0,y:direction};
    assert.ok(isMagma(x,y+direction*49));
    const character=createSwordsman([x,y],canWalk,()=>false,{axes:()=>axis});
    for (let i=0;i<60;i++) character.move(1/60);

    const dash=dashLanding(x,y,axis,0,canWalk);
    const lunge=traceWalk(canWalk,x,y,0,direction*110);
    assert.ok(dash.blocked && lunge.blocked);
    for (const point of [character.hero,dash,lunge]) {
      assert.ok(canWalk(point.x,point.y));
      assert.equal(isMagma(point.x,point.y),false);
      assert.ok(Math.abs(point.y-edge)<3, `vị trí dừng ${point.y} gần mép ${edge}`);
    }
  }
});

test('Lối vào Dung Nham nối tới cả ba bãi và chừa đủ chỗ cho các điểm sinh quái',async()=>{
  const world={canWalk,mapWidth,mapHeight};
  const [x,y]=spawn;
  for (const {name,center:[cx,cy],spawnPoints} of combatSites) {
    const route=await findWalkingRoute(world,{x,y},{x:cx,y:cy});
    assert.deepEqual(route?.at(-1),{x:cx,y:cy},name);
    for (const point of spawnPoints) assert.ok(canWalk(...point),name);
  }
});

test('Cả ba mốc đá chặn bước và cú lướt tại chân đế',()=>{
  const axis={x:0,y:-1};
  for (const prop of combatSiteProps) assert.equal(canWalk(prop.x,prop.y-2),false);
  for (const {kind,x,y,ry} of combatSiteProps.filter(prop=>prop.feature)) {
    const start=y+28;
    assert.ok(canWalk(x,start),kind);
    const character=createSwordsman([x,start],canWalk,()=>false,{axes:()=>axis});
    for (let i=0;i<60;i++) character.move(1/60);
    const landing=dashLanding(x,start,axis,0,canWalk);
    assert.ok(landing.blocked,kind);
    for (const point of [character.hero,landing]) {
      assert.ok(canWalk(point.x,point.y),kind);
      assert.ok(point.y>=y-2+ry && point.y<y-2+ry+3,kind);
    }
  }
});

test('Kiếm Khí hoàn tất từng thức trên bản đồ không khai báo điểm tạo gợn nước',t=>{
  const noop=()=>{};
  const ctx={beginPath:noop,lineTo:noop,closePath:noop,fill:noop};
  const previousDocument=globalThis.document;
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  t.after(()=>{
    if (previousDocument===undefined) delete globalThis.document;
    else globalThis.document=previousDocument;
  });
  const effects=createSwordEffects(ctx,{
    mapWidth,mapHeight,objects:[],
    environment:{palette:{cloudLight:['#92716a','#b69280']},showsGroundTrace:()=>false,emitsWindDust:()=>false}
  },{x:1130,y:1130},{matches:false});

  for (const [i,technique] of techniques.entries()) {
    effects.beginSwordWind(technique,4,i);
    effects.update(technique.wind.travel);
    const wave=effects.windWaves.find(wave=>wave.shape===technique.wind);
    assert.equal(wave.tick,technique.wind.points);
    effects.update(technique.wind.lifetime);
  }
});
