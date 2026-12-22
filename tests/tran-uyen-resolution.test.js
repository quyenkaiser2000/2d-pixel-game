import assert from 'node:assert/strict';
import test from 'node:test';
import {maps} from '../src/maps/index.js';
import {tideId} from '../src/maps/tran-uyen/event.js';
import {masonryTiles} from '../src/maps/tran-uyen/surface.js';

test('Thú Triều uses the Vạn Mộc pixel and resolution budget',()=>{
  const tide=maps.get(tideId);
  assert.ok(tide.highRes && tide.renderResolution.pixelated);
  assert.deepEqual(tide.renderResolution,maps.get('van-moc').renderResolution);
});

test('Masonry tiles keep native detail when zooming and release distant areas',t=>{
  const original=globalThis.document;
  t.after(()=>{
    if(original===undefined)delete globalThis.document;
    else globalThis.document=original;
  });
  const tiles=masonryTiles(),images=[];
  let paints=0,density=4;
  const g={getTransform:()=>({a:density}),save(){},restore(){},beginPath(){},rect(){},clip(){},
    setTransform(a,b,c,d){assert.equal(a,4);assert.equal(d,4);},
    drawImage(image){images.push(image);}};
  globalThis.document={createElement:()=>({getContext:()=>g})};
  tiles.layer(0,-256,3456,1024,()=>paints++);
  const view={x:0,y:-1,width:240,height:40};
  tiles.draw(g,view);
  assert.equal(paints,2);
  assert.equal(images[0].width,1024);
  density=3.4;
  tiles.draw(g,view);
  assert.equal(images[0],images[2]);
  assert.equal(paints,2);
  density=.5;
  tiles.draw(g,{x:0,y:-256,width:3456,height:1024});
  assert.equal(paints,3);
  assert.equal(images.length,4);
  density=4;
  for(let x=256;x<=3072;x+=256)tiles.draw(g,{...view,x});
  assert.equal(images[0].width,0);
  assert.equal(images.at(-1).width,1024);
  tiles.dispose();
  assert.ok(images.every(image=>image.width===0));
});
