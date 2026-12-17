import assert from 'node:assert/strict';
import test from 'node:test';
import {applyPlayAction, protectCultivation} from '../scripts/play-session.mjs';
import {restorePlayer,snapshotPlayer} from '../src/characters/player-save.js';
import {featureUnlocked} from '../src/quests/chapter-one.js';
import {featureLevels} from '../src/characters/realm.js';
import {calculateHitDamage} from '../src/skills/combat-stats.js';
import {spiritRootModifiers} from '../src/characters/spirit-root-passives.js';
import {awardWolf} from '../scripts/wolf-reward.mjs';
import {createSharedWolf} from '../scripts/pve-wolf.mjs';
import {questRows,readQuests} from '../scripts/account-store.mjs';

const pool={map:'tieu-vu',x:640,y:450};
function profile(level=1) {
  return {tier:level===11?'truc-co-1':'luyen-khi-'+level,location:pool,
    spiritRoots:{awakened:true,rootIds:['kim']},
    cultivation:{progress:0,initiation:{learned:true,element:'kim',stoneTime:10}},
    journeys:{realm:{kept:[]},'chuong-1':{flags:['guided-start']}}};
}
function session(progress) {
  let state;
  return (action,now)=>{
    const res=applyPlayAction(state,{progress},{action,now,tab:'abc',hash:'hash'});
    assert.equal(res.status,200);
    state=res.state;
    progress=res.progress??progress;
    return res;
  };
}

test('Từ LK1 đến Trúc Cơ 1 không phải làm chính tuyến để mở tính năng',()=>{
  for (const level of [1,2,3,4,5,6,7,8,9,11]) {
    const {player}=restorePlayer(profile(level));
    for (const [feature,minimum] of Object.entries(featureLevels)) assert.equal(featureUnlocked(player,feature),level>=minimum,level+feature);
  }
  const old=profile();
  delete old.journeys.realm;
  const migrated=restorePlayer(old).player;
  assert.ok(featureUnlocked(migrated,'artifacts'));
  assert.ok(!featureUnlocked(migrated,'dungeons'));
  assert.ok(featureUnlocked(restorePlayer(snapshotPlayer(migrated)).player,'artifacts'));
});

test('Nhập định Linh Trì, chỉ nhận một lần, không tiêu đá hay tự tiến tầng',()=>{
  const play=session(profile());
  play('claim',1000);
  play('start',1000);
  const exit=play('release',1000);
  const rows=questRows(exit.progress.journeys).map(([map,objective])=>({map,objective}));
  assert.deepEqual(readQuests(rows).realm,exit.progress.journeys.realm);
  const fake=profile();
  fake.journeys.realm.kept=['dungeons'];
  assert.deepEqual(protectCultivation(exit.progress,fake).journeys.realm,exit.progress.journeys.realm);
  const back=play('claim',121000);
  assert.equal(back.view.progress,.12);
  assert.equal(back.view.stoneTime,10);
  assert.equal(back.view.offlineRemaining,3480000);
  assert.equal(play('sync',130000).view.progress,.12);
  play('start',130000);
  play('disconnect',130000);
  const full=play('claim',4130000);
  assert.equal(full.view.progress,1);
  assert.equal(full.view.tierId,'luyen-khi-1');
  assert.equal(full.view.offlineRemaining,2600000);
});

test('Hết hạn mức trước 0h Việt Nam và chỉ tính đúng phần sau nửa đêm',()=>{
  const midnight=Date.UTC(2026,3,1,17);
  const save=profile();
  save.journeys.realm.retreat={used:3590000,day:Math.floor((midnight-1+25200000)/86400000)};
  const play=session(save);
  play('claim',midnight-60000);
  play('start',midnight-60000);
  play('release',midnight-60000);
  const back=play('claim',midnight+20000);
  assert.equal(back.view.offlineMs,30000);
  assert.equal(back.view.offlineRemaining,3580000);
});

test('Ngoài Linh Trì hoặc dừng vận công trước khi thoát không nhận tu vi',()=>{
  for (const location of [pool,{map:'tong-mon',x:1760,y:1039}]) {
    const play=session({...profile(),location});
    play('claim',1000);
    play('start',1000);
    if (location===pool) play('stop',1000);
    play('release',1000);
    assert.equal(play('claim',301000).view.progress,0);
  }
});

test('Kinh mạch, hộ thể và uy áp có hiệu lực thật',()=>{
  const roots=n=>restorePlayer(profile(n)).player.spiritRoots;
  assert.equal(spiritRootModifiers(roots(4)).qiRecoveryBonus,.2);
  assert.equal(calculateHitDamage(1,100,0,{defenderRoots:roots(7)}),92);
  assert.equal(calculateHitDamage(1,100,0,{attackerRoots:roots(11),defenderRoots:roots(4)}),110);
  assert.equal(calculateHitDamage(1,100,0,{attackerRoots:roots(11),defenderRoots:roots(11)}),92);
});

test('Thưởng Lang Vương x5 một lần, không cộng tu vi',()=>{
  const result=awardWolf({progress:profile()},'king',3);
  assert.equal(result.receipt.stones,60);
  assert.equal(result.progress.cultivation.progress,0);
  assert.equal(result.progress.cultivation.initiation.rootFragments,5);
  assert.equal(awardWolf(result,'king',3).progress,undefined);
});

test('Lang Vương trao cho người gây ít nhất 10% máu, không thưởng riêng đòn cuối',()=>{
  const wins=[];
  const wolf=createSharedWolf({hurt(){},onCombat(){},defeated:(p,now,rank,winners)=>wins.push(winners.map(w=>w.accountId))},()=>true);
  const now=Date.now();
  const actor=id=>({accountId:id,stats:{attack:100,defense:12,maxHp:240,maxQi:20,maxStamina:100},
    map:'rung-tuyet',state:{x:855,y:172,d:1},stateAt:now,trail:[],health:{hp:240,deadUntil:0,lastCombatAt:0}});
  const a=actor(1),b=actor(2);
  for (let i=0;i<3;i++) {
    wolf.forPlayer(a).target().hitDirect(10);
    wolf.tick([a,b],.05,now+40000+i*1000);
  }
  assert.equal(wolf.snapshot(now).rank,3);
  wolf.forPlayer(a).target().hitDirect(1);
  wolf.forPlayer(b).target().hitDirect(8);
  assert.deepEqual(wins,[[1],[1],[1],[1,2]]);
});
