import assert from 'node:assert/strict';
import test from 'node:test';

// Kết nối giả, đủ để chạy đúng phần đồng bộ vị trí của màn hình mà không cần máy chủ.
class FakeSocket {
  static OPEN=1;
  readyState=1; listeners={}; sent=[];
  constructor() { FakeSocket.last=this; }
  addEventListener(name,listener) { (this.listeners[name]??=[]).push(listener); }
  send(text) { this.sent.push(JSON.parse(text)); }
  close() {}
  emit(name,event={}) { for (const listener of this.listeners[name]??[]) listener(event); }
}

test('Tự đi bị vướng trong bí cảnh thì về đúng chỗ máy chủ đang giữ, còn bình thường thì không giật',async t=>{
  const saved=['document','location','WebSocket'].map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]);
  const define=(key,value)=>Object.defineProperty(globalThis,key,{value,configurable:true,writable:true});
  t.after(()=>{ for (const [key,old] of saved) if (old) Object.defineProperty(globalThis,key,old); else delete globalThis[key]; });
  define('document',{querySelector:()=>({}),baseURI:'http://127.0.0.1/',addEventListener(){}});
  define('location',{protocol:'http:'});
  define('WebSocket',FakeSocket);
  const {presence}=await import('../src/net/presence.js');
  presence.setMap('van-moc');
  const socket=FakeSocket.last;
  socket.emit('open');
  const world=motion=>socket.emit('message',{data:JSON.stringify({t:'w',m:'van-moc',p:[],me:{h:100,mh:100,caveMotion:motion}})});
  const canWalk=()=>true,hero={x:500,y:500,destination:{x:900,y:500}};
  world([1,460,470]);
  presence.reconcileArena(hero,canWalk,1/60);
  assert.deepEqual([hero.x,hero.y],[500,500]);
  hero.runStalled=true;
  presence.reconcileArena(hero,()=>false,1/60);
  assert.deepEqual([hero.x,hero.y],[500,500]);
  presence.reconcileArena(hero,canWalk,1/60);
  assert.deepEqual([hero.x,hero.y],[460,470]);
});
