import assert from 'node:assert/strict';
import test from 'node:test';
import {restorePlayer} from '../src/characters/player-save.js';
import {createTowerDuel} from '../src/tower/duel.js';

function duel(id,{tier='luyen-khi-8',send}={}) {
  const slots=['kiem-khi','kiem-vuc'];
  const equipment=id?{artifacts:{active:id,levels:{[id]:5}}}:{};
  const {player}=restorePlayer({tier,equipment,skills:{learned:slots,slots}});
  const match=createTowerDuel(player,{floor:1,send});
  const wolf=match.focus();
  Object.assign(match.hero,{x:wolf.x+36,y:wolf.y});
  return match;
}

const arm=match=>match.receive({x:0,y:0,act:'artifact'});

function strike(match) {
  assert.ok(match.receive({x:0,y:0,act:'basic-attack'}));
  match.advance(.31);
  return match.snapshot();
}

test('Tháp chỉ tính chiêu ở máy chủ, hiệu ứng giữ nguyên mốc khi nhận lại cùng khung',()=>{
  const authority=duel('loi-an');
  const client=duel('loi-an',{send:()=>{}});
  const opening=authority.snapshot();
  client.accept(opening);
  assert.ok(client.buttons.attack());
  assert.ok(client.buttons.castArtifact());
  client.advance(.31);
  assert.equal(client.hero.artifactCast,undefined);
  assert.equal(client.focus().hp,opening.enemies[0].hp);
  // Không bấm ô 9 thì đòn đánh không kèm chiêu pháp bảo.
  assert.equal(strike(duel('loi-an')).hero.artifactCast,undefined);
  assert.ok(arm(authority));
  const frame=strike(authority);
  const cast=frame.hero.artifactCast;
  assert.equal(cast.id,'loi-an');
  assert.equal(cast.level,5);
  assert.ok(cast.extra>0 && cast.at<=frame.elapsed);
  assert.equal(cast.tx,opening.enemies[0].x);
  assert.equal(cast.ty,opening.enemies[0].y);
  assert.ok(opening.enemies[0].hp-frame.enemies[0].hp>cast.extra);
  for(let i=0;i<2;i++) {
    client.accept(structuredClone(frame));
    client.advance(.06);
    assert.deepEqual(client.hero.artifactCast,cast);
    assert.deepEqual(client.hero.artifactStatus,frame.hero.artifactStatus);
    assert.ok(client.hero.artifactStatus[0]>0);
    assert.equal(client.focus().hp,frame.enemies[0].hp);
  }
  authority.advance(1.85);
  client.accept(authority.snapshot());
  assert.equal(client.hero.artifactCast,undefined);
});

test('Thanh Liên hồi máu chủ động đúng một lần rồi nội tại ở lần trúng thứ tư',()=>{
  const match=duel('thanh-lien');
  match.hero.hp=100;
  assert.ok(arm(match));
  const cast=match.hero.artifactCast;
  assert.ok(cast.heal>0);
  assert.equal(match.hero.hp,100+cast.heal);
  assert.equal(arm(match),false);
  assert.ok(match.receive({x:0,y:0,act:'sword-domain'}));
  match.advance(1.7);
  const recovery=match.snapshot().events.find(e=>e.type==='heal' && e.skill==='artifact' && e.amount<cast.heal);
  assert.ok(recovery.amount>0);
  assert.equal(match.hero.hp,100+cast.heal+recovery.amount);
  assert.equal(strike(duel('thanh-lien')).hero.artifactCast,undefined);
});

test('Khiên Huyền Kim Chung hấp thụ đòn đầu, pháp bảo chưa mở hoặc mục tiêu bất tử không kích hoạt',()=>{
  const protectedHero=duel('huyen-chung');
  const control=duel();
  assert.ok(arm(protectedHero));
  assert.equal(arm(control),false);
  const {artifactCast,artifactStatus}=strike(protectedHero).hero;
  assert.ok(artifactCast.shield>0);
  assert.equal(artifactStatus[1],artifactCast.shield);
  assert.equal(strike(control).hero.artifactCast,undefined);
  for(const match of [protectedHero,control]) match.advance(1.85);
  assert.equal(protectedHero.hero.hp,protectedHero.hero.player.stats.maxHp);
  assert.ok(protectedHero.hero.artifactStatus[1]<artifactCast.shield);
  assert.ok(protectedHero.hero.artifactStatus[0]<artifactStatus[0]);
  assert.ok(control.hero.hp<control.hero.player.stats.maxHp);
  const early=duel('nhat-nguyet');
  assert.equal(arm(early),false);
  assert.equal(strike(early).hero.artifactCast,undefined);
  const blocked=duel('bang-kinh');
  assert.ok(arm(blocked));
  blocked.focus().shield=true;
  assert.equal(strike(blocked).hero.artifactCast,undefined);
});

test('Nhật Nguyệt Luân giữ hiệu ứng kết liễu sau khi sói đã gục',()=>{
  const match=duel('nhat-nguyet',{tier:'truc-co-1'});
  match.hero.hp-=50;
  assert.ok(arm(match));
  const result=strike(match);
  assert.equal(result.won,true);
  assert.equal(result.hero.artifactCast.id,'nhat-nguyet');
  assert.equal(result.hero.artifactCast.heal,50);
  assert.equal(result.hero.hp,match.hero.player.stats.maxHp);
  match.advanceVictory(.6);
  const after=match.snapshot();
  assert.equal(after.hero.hp,result.hero.hp);
  assert.deepEqual(after.hero.artifactCast,result.hero.artifactCast);
  assert.equal(after.elapsed,result.elapsed);
  assert.deepEqual(after.enemies,result.enemies);
});
