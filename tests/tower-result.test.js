import assert from 'node:assert/strict';
import test from 'node:test';
import {createTowerRooms} from '../scripts/tower-room.mjs';
import {towerKeeper} from '../src/tower/site.js';

const slots=['kiem-khi','kiem-vuc','thien-kiem-tram','thien-kiem-liet-dia','tang-phong-bo','luong-nghi-hoi-kiem'];
const attacks=['sword-domain','heaven-blade','heaven-sword','moon-sword','basic-attack'];

for(const outcome of ['win','defeat','timeout']) {
  test('The final tower frame precedes the result even when intermediate frames are skipped: '+outcome,async()=>{
    const ws={bufferedAmount:70000},messages=[];
    const player={accountId:9,map:'tong-mon',state:towerKeeper,health:{hp:100}};
    const progress={tier:outcome==='defeat'?'luyen-khi-4':'truc-co-1',skills:{learned:slots,slots}};
    const rooms=createTowerRooms({
      players:new Map([[ws,player]]),send:(_,message)=>messages.push(message),
      store:async()=>({ok:true,tower:{},progress})
    });
    await rooms.request(ws,player,{request:1,command:{type:'start',floor:3}},Date.now());
    const {runId}=messages[0].result;
    const start=Date.now();
    for(let i=1;i<=1801 && rooms.active(ws);i++){
      const now=start+i*100;
      if(outcome==='win') rooms.input(ws,{runId,x:0,y:0,act:attacks[i%attacks.length]},now);
      rooms.tick(now);
      await Promise.resolve();
    }
    assert.deepEqual(messages.map(m=>m.t),['tower-reply','tower-frame','tower-result']);
    const {hero,enemies}=messages[1].snapshot;
    assert.equal(messages[1].runId,runId);
    assert.equal(messages[2].runId,runId);
    assert.equal(messages[2].won,outcome==='win');
    assert.equal(hero.hp===0,outcome==='defeat');
    assert.equal(enemies[0].hp===0,outcome==='win');
    if(outcome==='timeout') assert.equal(messages[2].ms,180000);
  });
}
