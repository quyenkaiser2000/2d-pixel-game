import {test} from 'node:test';
import assert from 'node:assert/strict';
import {arenaTurn,newArena,warning} from '../src/characters/spirit-arena.js';
import {growth} from '../src/characters/spirit-growth.js';
import {spiritAction} from '../scripts/spirit-trials.mjs';
import {linkedStrike} from '../scripts/spirit-links.mjs';
import {absorbCraneShield} from '../src/characters/mount-combat.js';
import {drawSpirit} from '../src/characters/spirit-sprites.js';

test('Đấu trường giới hạn làn, tích lực, đỡ quét và lưu lượt',()=>{
  const q={answer:1,arena:newArena(3)};
  q.arena=arenaTurn(q,'left');
  assert.equal(q.arena.charge,1);
  assert.equal(arenaTurn(q,'left'),undefined);
  q.arena=arenaTurn(q,'strike');
  assert.equal(q.arena.boss,9);
  q.arena=arenaTurn(q,'guard');
  assert.ok(warning(q).sweep);
  q.arena=arenaTurn(q,'guard');
  assert.equal(q.arena.boss,8);
  assert.deepEqual(growth({spirit:{quest:{...q,deadline:100}}}).quest.arena,q.arena);
});

test('Không thể trộn chế độ hoặc nhận thưởng sớm, chiến thắng mở đột phá',()=>{
  const a={tier:5,xp:6000,bond:100,spirit:{heart:900}};
  const player={equipment:{materials:{'long-hac-rung':4}}};
  const run=id=>spiritAction(player,a,'crane',null,id,100);
  assert.ok(run('strike').error);
  run('arena');
  assert.ok(run('move0').error);
  assert.ok(run('trial').error);
  for (let i=0;i<3;i++) {
    a.spirit.quest.answer=0;
    run('strike');
  }
  run('guard');
  a.spirit.quest.answer=0;
  run('strike');
  assert.ok(run('trial').message);
  assert.equal(a.spirit.trial,1);
  assert.ok(run('trial').error);
});

test('Khiên Côn không kéo dài theo combo và không chuyển cho thú khác',()=>{
  const p={spiritLink:{id:'a',enabled:true,kind:'kun',rank:0,insight:0},stats:{maxHp:1000}};
  const hit=(id,at)=>linkedStrike(p,{swordId:id},{x:1,y:2},at,1,true);
  hit('test',0);
  assert.equal(absorbCraneShield(p,3,10),3);
  hit('kiem-khi',4000);
  assert.equal(absorbCraneShield(p,10,4500),0);
  hit('test',5000);
  p.spiritLink.id='b';
  hit('kiem-khi',7000);
  assert.equal(absorbCraneShield(p,5,7100),0);
  assert.equal(p.daoProcs[0].linkPulse.kind,'kun');
});

test('Hổ PvP nhận nửa thưởng và không nhân đôi theo số mục tiêu',()=>{
  const cast={swordId:'kiem-khi',index:2};
  const p={spiritLink:{enabled:true,id:1,kind:'tiger',rank:9,insight:149}};
  const damage=linkedStrike(p,cast,{},0,100,true);
  assert.ok(damage>104 && damage<105);
  assert.equal(linkedStrike(p,cast,{},3000,100,true),100);
  assert.ok(Math.abs(linkedStrike(p,{...cast},{},4000,100)-100-2*(damage-100))<1e-8);
});

test('Cả tám linh ảnh có đường nét riêng',()=>{
  const forms=new Set();
  for (const kind of ['deer','tiger','crane','kun']) for(const path of [1,2]) {
    const frames=[];
    const ctx={save(){},restore(){},drawImage(_,x,y,w,h){frames.push([x,y,w,h]);}};
    const lunar=kind==='deer' && path===2;
    const count=lunar?8:14;
    for(let i=0;i<=count;i++) drawSpirit(ctx,kind,path,0,0,1,i,{naturalWidth:1792});
    assert.deepEqual(frames.pop(),frames[0]);
    assert.equal(new Set(frames.map(f=>f[0])).size,count);
    if (lunar) assert.deepEqual(frames[0],[1536,312,192,156]);
    forms.add(frames[0][1]);
  }
  assert.equal(forms.size,8);
});

test('Máy chủ phát linh ảnh một lần cho đòn PvP đã trúng',async()=>{
  const {swordOffense,createServerDao}=await import('../scripts/sword-dao.mjs');
  const messages=[];
  const dao=createServerDao({send:(_,event)=>messages.push(event)});
  const p={state:{x:10,y:20},health:{hp:30},spiritLink:{id:'a',enabled:true,kind:'tiger',rank:0,path:2,insight:50}};
  const cast={swordId:'kiem-khi',index:2};
  const target={x:20,y:35,id:'enemy'};
  swordOffense(p,cast,target,1,1000);
  swordOffense(p,cast,target,1,1001);
  dao.tick(p,1010);
  dao.tick(p,1020);
  assert.deepEqual(messages.filter(m=>m.linkPulse).map(m=>m.linkPulse),[{kind:'tiger',path:2,x:20,y:35}]);
});
