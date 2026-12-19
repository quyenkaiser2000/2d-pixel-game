import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {craneFeather} from '../src/characters/crane.js';
import {applyLoot} from '../scripts/loot-store.mjs';
import {publicProfile} from '../scripts/accounts.mjs';
import {guardProgress} from '../scripts/progress-guard.mjs';
import {linkedStrike} from '../scripts/spirit-links.mjs';

function fixture(){
 const a={id:randomUUID(),tier:5,trait:1,xp:5000},b={...a,id:randomUUID()};
 const progress={tier:'truc-co-1',equipment:{materials:{[craneFeather]:500,'linh-thiet':500,'linh-thu-10':4}},
  journeys:{hac:{activeId:a.id,slots:[a,b],selected:'hac'}}};
 const save={progress,revision:1};
 const run=(cmd,ok=true,opts={})=>{
  const r=applyLoot(1,save,{action:'crane',revision:1,birdId:save.progress.journeys.hac.activeId,id:'spirit-kit:'+cmd,...opts},100).next().value;
  assert.equal(r.status===200,ok,cmd+' '+JSON.stringify(r.error));
  if(ok){
   save.progress=r.progress;
   assert.deepEqual(r.progress.journeys.armory,r.result.armory);
   return r.result.armory.items.at(-1);
  }
 };
 return {run,save};
}
test('Kho V5 bảo vệ giao dịch, chuyển thú, khóa, khảm và kế thừa',()=>{
 const {run,save}=fixture();
 run('craft:0:0',false,{revision:0});
 run('craft:0:0',false,{birdId:'wrong'});
 run('craft:6:0',false);
 const {id,sub}=run('craft:0:0');
 assert.equal(save.progress.equipment.materials['linh-thiet'],498);
 assert.notEqual(run('roll:'+id).sub,sub);
 for(let i=1;i<=15;i++) assert.equal(run('level:'+id).level,i);
 run('level:'+id,false);
 for(let i=1;i<=4;i++) assert.equal(run('grade:'+id).grade,i);
 run('grade:'+id,false);
 assert.equal(run('gem:'+id+':3').gem,3);
 run('gem:'+id+':3',false);
 run('equip:'+id);
 run('salvage:'+id,false);
 run('lock:'+id);
 run('remove:'+id,false);
 run('lock:'+id);
 const hac=save.progress.journeys.hac;
 hac.activeId=hac.slots[1].id;
 assert.equal(run('equip:'+id).owner,hac.activeId);
 const spare=run('craft:0:1');
 assert.equal(run('inherit:'+spare.id+':'+id).level,15);
 assert.equal(save.progress.journeys.armory.items[0].level,0);
 run('equip:'+spare.id);
 run('salvage:'+id);
 run('remove:'+spare.id);
 const forged=structuredClone(save.progress);
 forged.journeys.armory.items[0].grade=4;
 assert.equal(guardProgress(save.progress,forged,1).progress.journeys.armory.items[0].grade,0);
});
test('Mỗi bộ sáu món tăng lực chiến và kích hoạt đúng phản ứng',()=>{
 for(let i=0;i<4;i++){
  const {run,save}=fixture();
  const before=publicProfile(save.progress);
  for(let slot=0;slot<6;slot++){
   const g=run('craft:'+slot+':'+i);
   run('equip:'+g.id);
   if(slot<5) assert.equal(publicProfile(save.progress).spiritLink.suit,-1);
  }
  const p=publicProfile(save.progress);
  assert.ok(p.power>before.power);
  assert.equal(p.spiritLink.suit,i);
  p.health={hp:1};
  const cast={swordId:'kiem-khi',index:2};
  const damage=linkedStrike(p,cast,{x:0,y:0},100,1);
  if(i===0) assert.ok(damage>1.11&&p.spiritLink.poise===before.spiritLink.poise+5);
  if(i===1) assert.ok(p.linkState.shield>0);
  if(i===2) assert.equal(p.linkState.ready,1060);
  if(i===3) assert.ok(p.health.hp>1);
  assert.equal(linkedStrike(p,cast,{},3000,1),1);
 }
});
test('Kho qua bảng tài khoản, giữ đồ khi thú rời chuồng và không nhân đôi ô',async()=>{
 const {questRows,readQuests}=await import('../scripts/account-store.mjs');
 const {restorePlayer}=await import('../src/characters/player-save.js');
 const {run,save}=fixture();
 const g=run('craft:1:2');
 run('equip:'+g.id);
 run('lock:'+g.id);
 const rows=questRows(save.progress.journeys);
 const journeys=readQuests(rows.map(([map,objective])=>({map,objective})));
 assert.deepEqual(journeys.armory,save.progress.journeys.armory);
 const item=journeys.armory.items[0];
 journeys.armory.items.push({...item},{...item,id:'ffffffffffffffff'});
 const restored=restorePlayer({journeys}).player.journeys.armory;
 assert.equal(restored.items.length,2);
 assert.equal(restored.items[1].owner,null);
 delete journeys.hac;
 const orphan=restorePlayer({journeys}).player.journeys.armory.items[0];
 assert.equal(orphan.owner,null);
 assert.equal(orphan.locked,true);
});
test('Kho đầy hoặc thiếu vật liệu không cho rèn',()=>{
 const {run,save}=fixture();
 for(let i=0;i<48;i++) run('craft:0:2');
 run('craft:1:2',false);
 const id=save.progress.journeys.armory.items[0].id;
 save.progress.equipment.materials['linh-thiet']=0;
 run('level:'+id,false);
 run('salvage:'+id);
 assert.equal(save.progress.equipment.materials['linh-thiet'],1);
 run('craft:1:2',false);
});
