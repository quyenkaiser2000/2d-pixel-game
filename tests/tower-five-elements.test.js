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
  journeys:{'tuyet-hoc':{'kiem-vuc':3}},
  spiritRoots:{awakened:true,rootIds:fiveElements.map(e=>e.id),convergenceAwakened}
});
function challenge({awakened=true,now=5000,floor=1,weekly=false}={}) {
  const {player}=restorePlayer(profile(awakened));
  return createTowerDuel(player,{floor,weekly,now,accountId:7});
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

test('Ngũ Hành chỉ hồi trong lượt hiện tại, bắt đầu lại khi đánh lại, đổi tầng và vào tháp tuần',t=>{
  t.mock.method(Math,'random',()=>.99); // Không bạo kích, để sát thương mỗi lần chạy như nhau.
  const duel=challenge();
  assert.equal(cast(duel,'sword-domain',.5).ng??0,0);
  duel.advance(.5);
  const first=duel.snapshot().hero;
  assert.equal(first.ng,1);
  assert.ok(first.ngEffects[0]>0);
  duel.advance(3); // Include the final explosion of the same Kiếm Vực.
  assert.equal(duel.snapshot().hero.ng,1);
  // Hồi đầy máu sói trước mỗi chiêu, để nó sống tới vụ nổ Ngũ Hành.
  const wolf=duel.focus();
  for (const [action,seconds,count] of [['heaven-blade',2.5,2],['heaven-sword',2.5,3],['sword-lunge',3.5,4]]) {
    wolf.hp=wolf.maxHp;
    assert.equal(cast(duel,action,seconds).ng,count);
  }
  wolf.hp=wolf.maxHp;
  const fifth=cast(duel,'moon-sword',1.75);
  assert.equal(fifth.ng,5);
  assert.deepEqual(fifth.ngBurst.slice(0,2),[fifth.x,fifth.y]);
  const replica=challenge();
  replica.accept(duel.snapshot());
  assert.equal(replica.hero.ngCount,5);
  assert.equal(replica.hero.ngBurst.x,fifth.x);
  wolf.hp=wolf.maxHp;
  const {hp}=wolf;
  duel.advance(convergence.windupMs/1000);
  assert.equal(hp-wolf.hp,calculateHitDamage(convergence.damage,duel.hero.player.stats.attack,wolf.defense));
  assert.ok(!wolf.stun);
  duel.advance(.5);
  const after=duel.snapshot().hero;
  assert.equal(after.qi,fifth.qi+convergence.qi);
  assert.equal(after.ng??0,0);
  assert.ok(after.ngCooldown>29000 && after.ngCooldown<=convergence.cooldownMs);
  duel.advance(1);
  assert.ok(duel.snapshot().hero.ngCooldown>28000);
  for(const options of [{floor:1},{floor:2},{floor:1,weekly:true}]) {
    const next=challenge({...options,now:5000+duel.elapsed()*1000});
    assert.equal(next.snapshot().hero.ngCooldown??0,0);
    next.hero.x=next.focus().x+60;
    assert.equal(cast(next,'sword-domain',1).ng,1);
  }
});

test('Chỉ vào và rời phòng hợp lệ mới xóa hồi chiêu của đúng người chơi',async()=>{
  const ws={},now=Date.now(),out=[],resets=[];
  const player={accountId:7,map:'tong-mon',state:towerKeeper,health:{hp:100},elementCycle:{count:3},
    elementCooldowns:new Map([[7,now+8500],[8,now+14000]])};
  const rooms=createTowerRooms({
    players:new Map([[ws,player]]),send:(_,message)=>out.push(message),
    store:async(_,command)=>command.floor===3?{ok:false}:{ok:true,tower:{},progress:profile()},
    resetWorldSkills:p=>resets.push(p.accountId)
  });
  await rooms.request(ws,player,{request:1,command:{type:'view'}},now);
  await rooms.request(ws,player,{request:2,command:{type:'start',floor:3}},now);
  assert.deepEqual(resets,[]);
  assert.equal(player.elementCycle.count,3);
  assert.equal(player.elementCooldowns.get(7),now+8500);
  await rooms.request(ws,player,{request:3,command:{type:'start',floor:1}},now);
  const {runId,snapshot:{hero}}=out.at(-1).result;
  assert.equal(hero.ngCooldown??0,0);
  assert.equal(hero.ng??0,0);
  assert.equal(player.elementCycle,undefined);
  assert.equal(player.elementCooldowns.has(7),false);
  assert.deepEqual(resets,[7]);
  player.elementCooldowns.set(7,now+8500);
  rooms.input(ws,{runId:'stale',leave:true},now);
  assert.equal(player.elementCooldowns.get(7),now+8500);
  rooms.input(ws,{runId,leave:true},now);
  assert.equal(rooms.active(ws),false);
  assert.deepEqual(resets,[7,7]);
  assert.deepEqual([...player.elementCooldowns],[[8,now+14000]]);
});
