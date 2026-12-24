import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createServer} from 'node:http';
import {test} from 'node:test';
import WebSocket from 'ws';
import {attachPresence} from '../scripts/presence.mjs';
import {createRemoteRenderer,presence} from '../src/net/presence.js';
import {swordVisuals,costumeSwordVisuals} from '../src/characters/sword-visuals.js';
import {drawArtifactOrbit} from '../src/effects/artifact-orbit.js';
import {createArtifactEffects} from '../src/effects/artifact-casts.js';
import {artifacts,activeArtifact} from '../src/characters/artifact-catalog.js';

test('Pháp bảo hiển thị theo hồ sơ máy chủ, không theo gói di chuyển',async t=>{
  const stats={maxHp:150,maxQi:50,maxStamina:50,attack:12,defense:4};
  const server=createServer();
  const service=attachPresence(server,async req=>({
    stats,name:req.headers['x-test-name'],artifact:['thanh-lien',2]
  }));
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const client=name=>new WebSocket('ws://127.0.0.1:'+server.address().port+'/ws',{
    headers:{'X-Test-Name':name}
  });
  const owner=client('owner'), peer=client('peer');
  t.after(async()=>{
    owner.terminate(); peer.terminate();
    await service.close();
    await new Promise(resolve=>server.close(resolve));
  });
  await Promise.all([once(owner,'open'),once(peer,'open')]);
  async function waitForArtifact(id) {
    const signal=AbortSignal.timeout(5000);
    while(true) {
      const [raw]=await once(peer,'message',{signal});
      const snapshot=JSON.parse(raw);
      const actor=snapshot.t==='w' && snapshot.p.find(p=>p.n==='owner');
      if (actor && actor.artifact?.[0]===id) return actor.artifact;
    }
  }
  peer.send(JSON.stringify({t:'s',m:'sa-mac',x:400,y:500,d:1}));
  owner.send(JSON.stringify({t:'s',m:'sa-mac',x:500,y:500,d:1,artifact:['nhat-nguyet',5]}));
  assert.deepEqual(await waitForArtifact('thanh-lien'),['thanh-lien',2]);
  service.updateStats('owner',{stats,artifact:['loi-an',3]});
  assert.deepEqual(await waitForArtifact('loi-an'),['loi-an',3]);
  service.updateStats('owner',{stats,artifact:null});
  assert.equal(await waitForArtifact(undefined),undefined);
});

test('Người xem nhận đổi cấp và gỡ pháp bảo, bỏ qua mã hoặc cấp lạ',t=>{
  const images=Object.fromEntries(Object.keys({...swordVisuals,...costumeSwordVisuals}).map(id=>[id,{dataset:{}}]));
  const renderer=createRemoteRenderer({},images,{reducedEffects:{matches:true}},.225);
  const state={x:10,y:15,d:2};
  const timeline={sample:()=>({x:10,y:15,age:0,state})};
  presence.remotes().set('other',{state,timeline,shown:{x:10,y:15}});
  t.after(()=>presence.remotes().delete('other'));
  function sync(artifact) {
    state.artifact=artifact;
    renderer.update(.016,1);
    return activeArtifact(renderer.actor('other').player.equipment);
  }
  assert.equal(sync(['thanh-lien',1]).level,1);
  assert.equal(sync(['thanh-lien',4]).level,4);
  assert.equal(sync(['thanh-lien',999]),null);
  assert.equal(sync(['invalid',2]),null);
  assert.equal(sync(['nhat-nguyet',5]).level,5);
  assert.equal(sync(undefined),null);
});

test('Hiệu ứng pháp bảo nằm ngoài đầu nhân vật, dừng khi giảm chuyển động và ẩn khi cưỡi hoặc gục',t=>{
  const image=globalThis.Image;
  globalThis.Image=class {naturalWidth=64};
  t.after(()=>{if(image) globalThis.Image=image;else delete globalThis.Image;});
  const hero={hp:1,player:{equipment:{}}};
  function frame(time,reduced,crowded=false) {
    const calls=[];
    const ctx=new Proxy({globalAlpha:1,createRadialGradient:()=>({addColorStop(){}})},
      {get:(target,key)=>target[key]??((...args)=>calls.push([key,...args]))});
    drawArtifactOrbit(ctx,hero,time,reduced,crowded);
    return calls;
  }
  for(const {id} of artifacts) {
    hero.player.equipment.artifacts={active:id,levels:{[id]:5}};
    const still=frame(0,true);
    assert.deepEqual(still,frame(10,true));
    assert.notDeepEqual(frame(0,false),frame(1,false));
    const [,x,y]=still.find(([op])=>op==='translate');
    const [,sprite,dx,dy,width]=still.find(([op])=>op==='drawImage');
    assert.ok(sprite.src.endsWith('/'+id+'.png'));
    assert.ok(x+dx>10 && y+dy>-41 && width<=20);
    assert.equal(frame(1,false,true).filter(([op])=>op==='drawImage').length,1);
  }
  // Chỉ ẩn ấn cạnh vai của người đang đóng ấn, rồi trả lại sau cú sét.
  hero.player.equipment.artifacts={active:'loi-an',levels:{'loi-an':5}};
  const fx=createArtifactEffects({},()=>true);
  t.mock.method(performance,'now',()=>1000);
  fx.add({id:'loi-an',level:5,x:0,y:0,tx:15,ty:30,a:'other'},false);
  const ctx={globalAlpha:1,save(){},restore(){},translate(){},scale(){}};
  fx.draw(ctx,(x,y)=>[x,y],1250,false,()=>hero,'ground');
  assert.deepEqual(frame(1.25,false),[]);
  assert.ok(frame(1.25,true).length>0);
  assert.ok(frame(2.1,false).length>0);
  hero.mounted='crane';
  assert.deepEqual(frame(0,false),[]);
  hero.mounted=undefined;
  hero.ko=true;
  assert.deepEqual(frame(0,false),[]);
});
