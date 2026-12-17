import {createCanopySnow,releaseSnow,snowPosition} from '../src/effects/canopy-snow.js';
import {createMap} from '../src/maps/snow-forest.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createSnowEffects} from '../src/effects/snow-effects.js';
import {techniques} from '../src/skills/sword-combo.js';
import {createSnowBridge} from '../src/maps/snow-bridge.js';

// The fake canvas deliberately has no getImageData: opening the map or
// clearing snow on a sword swing should never read back the whole terrain.
function canvasFixture(t) {
  const original=globalThis.document;
  t.after(()=>{
    if(original===undefined) delete globalThis.document;
    else globalThis.document=original;
  });
  const created=[],drawn=[];
  const noop=()=>{};
  const ctx={
    rotate:noop,setTransform:noop,scale:noop,translate:noop,beginPath:noop,closePath:noop,ellipse:noop,
    lineTo:noop,fill:noop,stroke:noop,fillRect:noop,save:noop,restore:noop,
    createRadialGradient:()=>({addColorStop:noop}),
    createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:noop,
    drawImage(image,...args){drawn.push({image,args});}
  };
  globalThis.document={createElement(){
    const image={getContext:()=>({...ctx})};
    created.push(image);
    return image;
  }};
  return {created,drawn,ctx};
}

test('Snow clears only in visible cells, reuses soil patches at a fractional scale, then fills back in',t=>{
  const {created,drawn,ctx}=canvasFixture(t);
  const ground={width:3900,height:2910};
  const world={mapWidth:2600,mapHeight:1940,sceneryScale:1.5,ground,
    objects:[],terrainNoise:()=>0,surfaceHeightAt:()=>0,atOpenRiver:()=>false,leavesFootprint:()=>true};
  const fx=createSnowEffects(ctx,world,{x:2420,y:1900},{matches:false});
  fx.beginSwordWind(techniques[2],1,2);
  for(let i=0;i<20;i++) fx.update(1/60);
  fx.drawExposedGround(0,0,640,360);
  assert.equal(drawn.length,0);
  fx.drawExposedGround(1960,1580,640,360);
  const patches=drawn.filter(({image})=>image===ground);
  assert.ok(patches.length>1);
  for(const {args:[x,y,w,h]} of patches) {
    assert.ok(x>=(2420-64)*1.5 && y>=1800*1.5 && w<=96 && h<=96);
    assert.ok(x+w<=ground.width && y+h<=ground.height);
  }
  for(const {image,args} of drawn) if(image!==ground) {
    const [sx,sy,w,h,x,y]=args;
    assert.ok(sx+w<=image.width && sy+h<=image.height);
    assert.ok(x+w<=2600 && y+h<=1940);
  }
  assert.ok(created.every(image=>image.width<=100 && image.height<=100));
  drawn.length=0;
  fx.drawExposedGround(1960,1580,640,360);
  assert.ok(drawn.length>0 && drawn.every(({image})=>image!==ground));
  fx.update(7);
  drawn.length=0;
  fx.drawExposedGround(1960,1580,640,360);
  assert.equal(drawn.length,0);
});

test('Patrol bridge deck and both rails use the same foot heights and retain their cached art',t=>{
  const {created,ctx}=canvasFixture(t);
  const samples=new Set();
  const bridge=createSnowBridge(42,9,x=>{
    assert.ok(x>=-42 && x<=42);
    samples.add(x);
    return Math.min(7,(42-Math.abs(x))*7/12);
  });
  function frame(time) {
    bridge.deck(ctx,230,292);
    bridge.drawRail(ctx,230,283,true,time);
    bridge.drawRail(ctx,230,301,false,time);
  }
  frame(0);
  for(const x of [-42,-38,-30,0,30,38,42]) assert.ok(samples.has(x));
  const count=created.length;
  samples.clear();
  frame(1.25);
  assert.equal(samples.size,0);
  assert.equal(created.length,count);
});

test('Shed snow detaches from a reflected, bent limb and lands on the projected surface',()=>{
  const world=createMap();
  const tree={x:Math.round(world.riverX(world.bridgeY))+12,y:world.bridgeY-2,size:1,mirror:-1};
  const shelf={x:12,h:60,r:4};
  const release=()=>releaseSnow(world,tree,shelf,.05,0,()=>0);
  const deck=release();
  assert.equal(deck.surface,'solid');
  assert.equal(deck.endY,world.bridgeY-7);
  const start={x:tree.x-12+3,y:tree.y-60};
  assert.deepEqual(snowPosition(deck,0),start);
  const mid=snowPosition(deck,deck.duration/2);
  assert.ok(mid.y>start.y && mid.y<(deck.endY+start.y)*.5);
  assert.ok(mid.x<start.x && mid.x>deck.endX);
  tree.x=2020;
  tree.y=1158;
  const water=release();
  assert.equal(water.surface,'water');
  assert.ok(water.duration>deck.duration);
  assert.deepEqual(snowPosition(deck,0),start);
  assert.deepEqual(snowPosition(deck,deck.duration+1),{x:deck.endX,y:deck.endY});
  tree.x=0;
  assert.equal(release(),undefined);
});

test('A grove sheds one visible tuft at a time, regrows it, and honors reduced motion',t=>{
  const {ctx,drawn}=canvasFixture(t);
  ctx.globalAlpha=1;
  const world={atOpenRiver:()=>false,canWalk:()=>true,surfaceHeightAt:()=>0,leavesFootprint:()=>true};
  const canopy=createCanopySnow(ctx,world);
  const trees=[60,125,193].map(x=>({x,y:100,type:'frostTree',size:1}));
  const view={x:0,y:0,width:250,height:150};
  const art={snowShelves:[{x:21,y:63,w:5},{x:-18,y:39,w:4}]};
  function frame(dt,reduced=false) {
    const layers=[];
    canopy.beginFrame(dt,view,reduced,layers);
    drawn.length=0;
    for(const tree of trees) canopy.drawCaps(ctx,tree,art);
    canopy.endFrame();
    return [layers.length,drawn.length];
  }
  assert.deepEqual(frame(1),[0,6]);
  assert.deepEqual(frame(.9),[0,6]);
  assert.deepEqual(frame(.08),[1,5]);
  assert.equal(trees.filter(t=>canopy.rebound(t)!==0).length,1);
  assert.deepEqual(frame(1.7),[0,5]);
  assert.deepEqual(frame(23),[0,6]);
  assert.deepEqual(frame(.08,true),[0,6]);
  view.x=300;
  assert.deepEqual(frame(2),[0,6]);
  assert.deepEqual(frame(.08),[0,6]);
});

test('Sword wind shakes a snow grove before ambient shedding is due',t=>{
  const {ctx}=canvasFixture(t);
  ctx.globalAlpha=1;
  const tree={type:'frostTree',x:135,y:110,size:1};
  const world={mapWidth:450,mapHeight:300,terrainNoise:()=>0,objects:[tree],atOpenRiver:()=>false,
    canWalk:()=>true,leavesFootprint:()=>true,surfaceHeightAt:()=>0};
  const wind=createSnowEffects(ctx,world,{x:100,y:110},{matches:false});
  const canopy=createCanopySnow(ctx,world);
  wind.beginSwordWind(techniques[2],1,2);
  wind.update(.15);
  assert.equal(tree.windStamp,1);
  const view={x:0,y:0,width:280,height:180};
  const layers=[];
  canopy.beginFrame(.15,view,false,layers);
  canopy.drawCaps(ctx,tree,{snowShelves:[{x:22,y:42,w:6}]},wind.plantBend(tree)*.095);
  canopy.endFrame();
  canopy.beginFrame(.04,view,false,layers);
  assert.equal(layers.length,1);
});
