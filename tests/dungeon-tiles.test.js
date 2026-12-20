import test from 'node:test';
import assert from 'node:assert/strict';
import {createDungeonTiles} from '../src/maps/dungeon-tiles.js';

function setup(t,courts=[]){
  const sent=[],painted=[],drawn=[];
  let worker;
  const previous={Worker:globalThis.Worker,OffscreenCanvas:globalThis.OffscreenCanvas};
  t.after(()=>{for(const [key,value] of Object.entries(previous)){
    if(value===undefined)delete globalThis[key];else globalThis[key]=value;
  }});
  globalThis.OffscreenCanvas=class {};
  globalThis.Worker=class {
    constructor(){worker=this;}
    postMessage(data){sent.push(data);}
    terminate(){this.stopped=true;}
  };
  const tiles=createDungeonTiles('van-moc',320,(x,y)=>{
    painted.push([x,y]);
    return {x,y};
  },42,courts);
  const view=x=>tiles({drawImage:image=>drawn.push(image)},x,120,64,64);
  return {tiles,worker,sent,painted,drawn,view};
}

test('The next strip is ready before it enters view and is released on exit',t=>{
  const {tiles,worker,sent,painted,drawn,view}=setup(t);
  view(140);
  assert.deepEqual(sent,[{id:'van-moc',x:320,y:0}]);
  const bitmap={close(){this.closed=true;}};
  worker.onmessage({data:{...sent[0],bitmap}});
  view(270);
  assert.equal(drawn.at(-1),bitmap);
  assert.deepEqual(painted,[[0,0]]);
  tiles.dispose();
  assert.ok(worker.stopped && bitmap.closed);
});

test('A late tile never replaces a visible tile, and worker failure leaves synchronous drawing intact',t=>{
  const {tiles,worker,sent,drawn,view}=setup(t);
  view(140);
  view(270);
  const shown=drawn.at(-1),bitmap={close(){this.closed=true;}};
  worker.onmessage({data:{...sent[0],bitmap}});
  assert.ok(bitmap.closed);
  worker.onerror();
  view(270);
  assert.equal(drawn.at(-1),shown);
  view(700);
  assert.deepEqual(drawn.at(-1),{x:640,y:0});
  tiles.dispose();
});

test('A prefetched court has a separate cache and survives until disposal',t=>{
  const court=[400,150,100,100];
  const {tiles,worker,sent,view}=setup(t,[court]);
  view(140);
  assert.deepEqual(sent[0].court,court);
  const bitmap={close(){this.closed=true;}};
  worker.onmessage({data:{court:[...court],bitmap}});
  assert.equal(tiles.court(...court,()=>assert.fail('redrew court')),bitmap);
  tiles.dispose();
  assert.ok(bitmap.closed);
});
