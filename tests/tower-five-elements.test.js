import assert from 'node:assert/strict';
import test from 'node:test';
import {createTowerRooms} from '../scripts/tower-room.mjs';
import {restorePlayer} from '../src/characters/player-save.js';
import {calculateHitDamage} from '../src/skills/combat-stats.js';
import {convergence,fiveElements} from '../src/skills/five-elements.js';
import {createTowerDuel} from '../src/tower/duel.js';
import {towerKeeper} from '../src/tower/site.js';

const slots=['kiem-khi','kiem-vuc','thien-kiem-tram','thien-kiem-liet-dia','tang-phong-bo','luong-nghi-hoi-kiem'];
const profile=(convergenceAwakened=true)=>({
  tier:'luyen-khi-4',skills:{learned:slots,slots},
  spiritRoots:{awakened:true,rootIds:fiveElements.map(e=>e.id),convergenceAwakened}
});
function challenge({awakened=true,now=5000,elementCooldowns=new Map()}={}) {
  const {player}=restorePlayer(profile(awakened));
  return createTowerDuel(player,{floor:1,now,accountId:7,elementCooldowns});
}

function cast(duel,act,seconds) {
  assert.equal(duel.receive({x:0,y:0,act}),true,act);
  duel.advance(seconds);
  return duel.snapshot().hero;
}

test('Trong tháp, chém thường và nhân vật chưa thức tỉnh không tích Ngũ Hành',()=>{
  for(const awakened of [true,false]) {
    const duel=challenge({awakened});
    duel.hero.x=duel.focus().x+40;
    const hp=duel.focus().hp;
    const state=cast(duel,awakened?'basic-attack':'sword-domain',1);
    assert.ok(duel.focus().hp<hp);
    assert.equal(state.ng??0,0);
    assert.equal(state.ngEffects,undefined);
  }
});

test('Kiếm Vực chỉ tích một hành khi trúng, đủ năm chiêu thì nổ sen và giữ hồi chiêu qua lượt tháp',()=>{
  const elementCooldowns=new Map();
  const duel=challenge({elementCooldowns});
  assert.equal(cast(duel,'sword-domain',.5).ng??0,0);
  duel.advance(.5);
  const first=duel.snapshot().hero;
  assert.equal(first.ng,1);
  assert.ok(first.ngEffects[0]>0);
  duel.advance(3); // Include the final explosion of the same Kiếm Vực.
  assert.equal(duel.snapshot().hero.ng,1);
  assert.equal(cast(duel,'heaven-blade',2.5).ng,2);
  assert.equal(cast(duel,'heaven-sword',2.5).ng,3);
  assert.equal(cast(duel,'sword-lunge',3.5).ng,4);
  const fifth=cast(duel,'moon-sword',1.75);
  assert.equal(fifth.ng,5);
  assert.deepEqual(fifth.ngBurst.slice(0,2),[fifth.x,fifth.y]);
  const replica=challenge();
  replica.accept(duel.snapshot());
  assert.equal(replica.hero.ngCount,5);
  assert.equal(replica.hero.ngBurst.x,fifth.x);
  const wolf=duel.focus(),hp=wolf.hp;
  duel.advance(convergence.windupMs/1000);
  assert.equal(hp-wolf.hp,calculateHitDamage(convergence.damage,duel.hero.player.stats.attack,wolf.defense));
  assert.ok(!wolf.stun);
  duel.advance(.5);
  const after=duel.snapshot().hero;
  assert.equal(after.qi,fifth.qi+convergence.qi);
  assert.equal(after.ng??0,0);
  assert.ok(after.ngCooldown>29000 && after.ngCooldown<=convergence.cooldownMs);
  const next=challenge({elementCooldowns,now:5000+duel.elapsed()*1000+1000});
  const locked=cast(next,'sword-domain',1);
  assert.equal(locked.ng??0,0);
  assert.ok(locked.ngCooldown>27000 && locked.ngCooldown<=28000);
});

test('Vào phòng tháp chỉ mang theo hồi chiêu của đúng tài khoản, không mang các hành tích ngoài map',async()=>{
  const ws={},now=Date.now(),out=[];
  const player={accountId:7,map:'tong-mon',state:towerKeeper,health:{hp:100},elementCycle:{count:3},
    elementCooldowns:new Map([[7,now+8500],[8,now+14000]])};
  const rooms=createTowerRooms({
    players:new Map([[ws,player]]),send:(_,message)=>out.push(message),
    store:async()=>({ok:true,tower:{},progress:profile()})
  });
  await rooms.request(ws,player,{request:1,command:{type:'start',floor:1}},now);
  const {hero}=out[0].result.snapshot;
  assert.equal(hero.ngCooldown,8500);
  assert.equal(hero.ng??0,0);
  assert.equal(player.elementCycle,undefined);
});
