import test from 'node:test';
import assert from 'node:assert/strict';
import {createTrialRoom} from '../scripts/trial-room.mjs';
import {trials,trialSpawns} from '../src/maps/trials.js';
import {huntSpecies} from '../src/maps/regional-hunts.js';

const fight=(plan,offset=90)=>{
  const room=createTrialRoom(plan,{preview:true,mode:0,expiresAt:9e9},1,()=>true,()=>1,()=>{});
  const home=trialSpawns(plan).at(-1), [boss]=room.nearby(home);
  const hero={accountId:1,health:{},state:{x:home.x,y:home.y+offset},stats:{attack:1,defense:20}};
  const {attacks}=huntSpecies.get(plan.id+'-boss-0');
  // Ghi lại các lần bắt đầu ra đòn trong một khoảng thời gian.
  let last;
  const watch=(from,ms,each=()=>{})=>{
    const casts=[];
    for (let now=from;now<from+ms;now+=66) {
      boss.tick([hero],now,.066);
      const mob=boss.snapshot(now);
      each(mob,attacks[mob.attack?.index]);
      if (mob.phase==='windup' && last!=='windup') casts.push({at:now,move:attacks[mob.attack.index],mob});
      last=mob.phase;
    }
    return casts;
  };
  return {home,boss,hero,attacks,watch,plan};
};

for (const plan of trials) test(plan.boss+' · có đánh thường, chiêu hồi riêng, nửa máu thì thêm chiêu nổi giận',()=>{
  const {boss,hero,attacks,watch}=fight(plan);
  assert.ok(attacks.length>=6 && attacks.filter(a=>a.basic).length===1);
  const calm=watch(1000,60000);
  assert.ok(boss.hit(hero,1,61000,{reflected:Math.ceil(plan.hp*.52)}));
  const rage=watch(61000,60000);
  const extra=new Set(rage.map(c=>c.move)); for (const {move} of calm) extra.delete(move);
  assert.equal(extra.size,2,'Nổi giận có thêm hai chiêu');
  for (const casts of [calm,rage]) {
    const ready=new Map(); let basics=9;
    for (const {at,move} of casts) {
      if (move.basic) { basics++; continue; }
      assert.ok(basics>=2,move.name+' tới quá sớm');
      if (ready.has(move)) assert.ok(at-ready.get(move)>=move.cooldown,move.name);
      ready.set(move,at); basics=0;
    }
    assert.ok(ready.size>=3);
  }
});

test('Ma Viên Giáng: nhảy lên, đáp cạnh điểm đã báo',()=>{
  const {watch}=fight(trials.find(t=>t.id==='xich-diem'),200);
  let top=0, landing;
  watch(1000,30000,(mob,move)=>{
    if (!move?.leap) return;
    if (mob.phase==='windup') top=Math.max(top,mob.lift);
    else landing??={gap:Math.hypot(mob.x-mob.attack.x,mob.y-mob.attack.y),lift:mob.lift};
  });
  assert.ok(top>80);
  assert.ok(landing.gap<=36 && landing.lift===0);
});

test('Mộc Thích Trận: một vùng dưới chân mục tiêu và sáu vùng quanh đó, chừa khe né',()=>{
  const {watch,hero}=fight(trials.find(t=>t.id==='van-moc'));
  const cast=watch(1000,20000).find(c=>c.move.scatter);
  const {zones}=cast.mob.attack;
  assert.equal(zones.length,7);
  assert.deepEqual({x:zones[0].x,y:zones[0].y},hero.state);
  for (const [i,a] of zones.entries()) for (const b of zones.slice(i+1)) assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>=cast.move.reach*2);
});
