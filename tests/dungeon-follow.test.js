import assert from 'node:assert/strict';
import test from 'node:test';
import {bindDungeonFollow} from '../src/ui/dungeon-follow.js';

function harness({failures=0}={}) {
  const listeners=[],calls=[],notes=[];
  let map='tong-mon',left=failures;
  const follow=bindDungeonFollow({
    presence:{onSocial:fn=>listeners.push(fn)},
    known:id=>id==='van-moc',
    inside:id=>map===id,
    async enter(id,mode){calls.push([id,mode]);if(left-->0)throw new Error('Chưa thể vào bí cảnh lúc này.');map=id;},
    showStatus:text=>notes.push(text),
    attempts:3,sleep:async()=>{}
  });
  return {listeners,calls,notes,follow,map:()=>map};
}

test('Tự chuyển bản đồ khi phòng đã mở', async () => {
  const h=harness();
  assert.equal(await h.follow.follow({dungeon:'van-moc',mode:2,leader:'Lan'}),true);
  assert.deepEqual(h.calls,[['van-moc',2]]);
  assert.equal(h.map(),'van-moc');
  assert.match(h.notes[0],/Lan đã mở bí cảnh/);
  assert.equal(await h.follow.follow({dungeon:'van-moc',mode:2}),false);
  assert.equal(await h.follow.follow({dungeon:'khong-co',mode:0}),false);
  assert.equal(h.calls.length,1);
});

test('Đang bận thì thử lại, vẫn không được thì nhắc bấm vào phòng đội', async () => {
  const busy=harness({failures:2});
  assert.equal(await busy.follow.follow({dungeon:'van-moc',mode:0}),true);
  assert.equal(busy.calls.length,3);
  const stuck=harness({failures:5});
  assert.equal(await stuck.follow.follow({dungeon:'van-moc',mode:0}),false);
  assert.equal(stuck.calls.length,3);
  assert.match(stuck.notes.at(-1),/Vào phòng đội/);
});

test('Tin báo từ máy chủ kích hoạt việc vào theo', async () => {
  const h=harness();
  h.listeners[0]({dungeonStart:{dungeon:'van-moc',mode:1,leader:'Lan'}});
  h.listeners[0]({team:{}});
  await new Promise(resolve=>setTimeout(resolve,0));
  assert.deepEqual(h.calls,[['van-moc',1]]);
});

test('Không tải bản đồ khi chờ hoặc từ chối, chỉ vào khi máy chủ báo đủ đội', async () => {
  const h=harness();
  const check={dungeon:'van-moc',mode:1};
  h.listeners[0]({dungeonCheck:check});
  h.listeners[0]({dungeonCheck:{...check,cancelled:'Đã từ chối'}});
  assert.deepEqual(h.calls,[]);
  h.listeners[0]({dungeonCheck:{...check,started:true}});
  await new Promise(resolve=>setTimeout(resolve,0));
  assert.deepEqual(h.calls,[['van-moc',1]]);
});
