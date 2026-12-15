import assert from 'node:assert/strict';
import test from 'node:test';
import {createTowerRooms} from '../scripts/tower-room.mjs';
import {towerKeeper} from '../src/tower/site.js';
import {restorePlayer} from '../src/characters/player-save.js';
import {createTowerDuel} from '../src/tower/duel.js';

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
      // Step into range so the scripted win does not depend on a critical hit.
      if(outcome==='win') rooms.input(ws,{runId,x:i<=2?-1:0,y:0,act:attacks[i%attacks.length]},now);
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

test('Chiêu đang đánh chạy hết sau đòn quyết định, giữ nguyên kết quả và khóa lệnh mới ở cả mười tầng',()=>{
  for(const floor of [1,2,3,4,5,6,7,8,9,10]) {
    const {player}=restorePlayer({tier:'truc-co-1',skills:{learned:slots,slots}});
    const packets=[];
    const duel=createTowerDuel(player,{floor,send:p=>packets.push(p)});
    if(floor===10) {
      const authority=createTowerDuel(player,{floor});
      authority.advance(authority.introLeft());
      duel.accept(authority.snapshot());
    }
    duel.hero.x=duel.focus().x+50;
    const action=['','attack','castHeavenSword','castFlyingSword','castSwordDomain','castMoonSword','castHeavenSword','castSwordDomain','castHeavenSword','castMoonSword','castHeavenSword'][floor];
    assert.ok(duel.buttons[action](),action);
    duel.advance(.15);
    assert.ok(duel.combat.hasAttackAnimation());
    const end=duel.snapshot();
    end.won=true;
    for(const enemy of end.enemies) enemy.hp=0;
    end.hero.hp=130;
    end.hero.stamina=50;
    end.hero.qi=20;
    duel.accept(end);
    const count=packets.length;
    const frozen=structuredClone(end);
    assert.equal(duel.buttons.attack(),false);
    duel.advance(.25);
    duel.advanceVictory(.05);
    assert.ok(duel.combat.hasAttackAnimation());
    for(let i=0;i<300;i++) duel.advanceVictory(1/60);
    assert.equal(duel.combat.hasAttackAnimation(),false,action);
    assert.equal(packets.length,count);
    assert.deepEqual(duel.state(),frozen);
    assert.deepEqual([duel.hero.hp,duel.hero.qi,duel.hero.stamina],[130,20,50]);
  }
});

test('Vạn Kiếm Quy Tông tiếp tục biến đổi tư thế trên không và tiếp đất sau khi Hùng hết máu',()=>{
  const {player}=restorePlayer({tier:'truc-co-1'});
  const duel=createTowerDuel(player,{floor:3});
  const bear=duel.focus();
  duel.hero.x=bear.x+42;
  assert.ok(duel.buttons.castSwordArt('myriad-swords'));
  duel.advance(1.2);
  duel.state().hit(bear.id,bear.hp);
  const start=duel.combat.spiritCasterPose(),elapsed=duel.elapsed();
  assert.ok(start.height>0 && duel.state().won);
  duel.advanceVictory(.5);
  assert.ok(duel.combat.spiritCasterPose().progress>start.progress);
  duel.advanceVictory(1.75);
  assert.equal(duel.combat.spiritCasterPose(),undefined);
  assert.equal(duel.combat.hasAttackAnimation(),false);
  assert.equal(duel.elapsed(),elapsed);
  assert.equal(bear.hp,0);
});
