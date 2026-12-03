import assert from 'node:assert/strict';
import test from 'node:test';
import {createPresenceHealth} from '../scripts/presence-health.mjs';

test('F5 giữ HP mới nhất trong lúc bản ghi trước còn đang lưu', async () => {
  const writes=[];
  let unblock;
  const firstWrite=new Promise(resolve=>{unblock=resolve;});
  let saved=null;
  const storage={
    readHealth:()=>saved,
    async saveHealth(id,health) {
      writes.push([id,health.hp]);
      if (writes.length===1) await firstWrite;
      saved=health;
    }
  };

  const presence=createPresenceHealth(storage);
  const before=await presence.acquire(7,100);
  before.hp=34;
  const first=presence.flush(before);
  await Promise.resolve();

  before.hp=60.25;
  const disconnected=presence.release(before);
  const refreshed=await presence.acquire('7',100);
  assert.equal(refreshed.hp,60.25);
  assert.deepEqual(writes,[[7,34]]);

  unblock();
  await Promise.all([first,disconnected]);
  assert.deepEqual(writes,[[7,34],[7,60.25]]);
  assert.equal((await createPresenceHealth(storage).acquire(7,100)).hp,60.25);
});

test('HP đang đổi được ghi theo nhịp một giây và lúc dừng thiền', async () => {
  const writes=[];
  const presence=createPresenceHealth({
    readHealth:()=>null,
    saveHealth:(id,health)=>writes.push(health.hp)
  });
  const start=Date.now();
  const health=await presence.acquire(7,100);
  health.hp=40;
  presence.tick(start+900);
  await Promise.resolve();
  assert.deepEqual(writes,[]);

  presence.tick(start+1010);
  await Promise.resolve();
  assert.deepEqual(writes,[40]);

  health.hp=45;
  await presence.flush(health);
  assert.deepEqual(writes,[40,45]);
});
