import assert from 'node:assert/strict';
import {test} from 'node:test';
import {advanceGuardianSword, createGuardianSwordCast, getGuardianSwordProfile, getGuardianSwordProfileForTier} from '../src/skills/guardian-sword.js';
import {cultivationTiers, foundationTier} from '../src/characters/cultivation-tiers.js';
import {directions} from '../src/characters/directions.js';

function step(cast,until,targets,onHit,onLaunch) {
  while (cast.age<until) advanceGuardianSword(cast,Math.min(.025,until-cast.age),()=>targets,onHit,onLaunch);
}

test('Linh kiếm theo người chơi, đổi hướng bám mục tiêu đang chạy rồi quay về',()=>{
  const owner = {x:100,y:100,direction:1,hp:100};
  const cast = createGuardianSwordCast(owner);
  const [blade] = cast.blades;
  const target = {key:'wolf',x:188,y:100};
  const hits = [];
  const hit = entry=>hits.push(entry.key);
  owner.x = 144;
  step(cast,.5,[target],hit);
  assert.equal(blade.phase,'hover');
  assert.ok(blade.x>119 && blade.x<owner.x);
  step(cast,.86,[target],hit);
  assert.equal(blade.phase,'out');
  assert.equal(blade.goal.x,188);
  const other = {key:'new-lock',x:175,y:105,preferred:true};
  target.y+=29;
  step(cast,.97,[target,other],hit);
  assert.equal(blade.goal.key,target.key);
  assert.equal(blade.goal.y,target.y);
  assert.ok(blade.y>109 && blade.y<target.y);
  target.x+=21;
  target.y+=19;
  step(cast,1.12,[target,other],hit);
  assert.deepEqual(hits,['wolf']);
  assert.deepEqual([blade.impact.x,blade.impact.y],[target.x,target.y]);
  owner.x+=31;
  step(cast,1.71,[target,other],hit);
  assert.equal(blade.phase,'hover');
  assert.ok(Math.abs(blade.x-createGuardianSwordCast(owner).blades[0].x)<2);
  step(cast,1.89,[target,other],hit);
  assert.equal(blade.phase,'out');
  step(cast,2.15,[target,other],hit);
  assert.deepEqual(hits,['wolf','new-lock']);
});

test('Linh kiếm quay về nếu mất mục tiêu đang bám',()=>{
  const owner = {x:100,y:100,direction:1,hp:100};
  const cast = createGuardianSwordCast(owner);
  const [blade] = cast.blades;
  const target = {key:'departed',x:169,y:100};
  const hits = [];
  step(cast,.94,[target],entry=>hits.push(entry.key));
  assert.equal(blade.phase,'out');
  step(cast,1.12,[{key:'nearby',x:169,y:100}],entry=>hits.push(entry.key));
  assert.equal(blade.phase,'return');
  assert.equal(blade.impact,undefined);
  assert.deepEqual(hits,[]);
});

test('Chỉ đại cảnh giới tăng số Linh Kiếm',()=>{
  for (const tier of cultivationTiers.filter(tier=>tier.realmId==='luyen-khi')) {
    assert.equal(getGuardianSwordProfileForTier(tier).bladeCount,1);
  }
  assert.equal(getGuardianSwordProfileForTier(foundationTier).bladeCount,2);
  assert.equal(getGuardianSwordProfileForTier(foundationTier),getGuardianSwordProfile(2));
  assert.equal(getGuardianSwordProfileForTier(undefined),getGuardianSwordProfile(1));
});

test('Hai kiếm đứng đối xứng phía sau ở cả tám hướng',()=>{
  for (const [direction,axis] of Object.entries(directions)) {
    const owner = {x:100,y:100,direction,hp:100};
    const cast = createGuardianSwordCast(owner,getGuardianSwordProfileForTier(foundationTier));
    const across = cast.blades.map(blade=>{
      const dx = blade.x-owner.x, dy = blade.y-owner.y;
      assert.ok(dx*axis.x+dy*axis.y < -30);
      return -dx*axis.y+dy*axis.x;
    });
    assert.ok(across[0]<-15 && across[1]>15);
    assert.ok(Math.abs(across[0]+across[1])<2);
  }
});

test('Nhiều kiếm phóng luân phiên, mỗi thanh một lượt mỗi giây',()=>{
  const owner = {x:100,y:100,direction:2,hp:100};
  const profile = {...getGuardianSwordProfile(),bladeCount:3};
  const cast = createGuardianSwordCast(owner,profile);
  assert.equal(new Set(cast.blades.map(blade=>blade.x)).size,3);
  const targets = [{key:'near',x:111,y:100},{key:'locked',x:160,y:100,preferred:true}];
  const launches=[];
  const launch = blade=>launches.push([blade.index,blade.goal.key,cast.age]);
  step(cast,2.62,targets,undefined,launch);
  assert.equal(profile.interval,1);
  assert.deepEqual(launches.map(([index,key])=>[index,key]),
    [0,1,2,0,1,2].map(index=>[index,'locked']));
  assert.ok(launches.every(([, ,at],i)=>Math.abs(at-(profile.firstShot+i/3))<.026));
  owner.hp = 0;
  assert.equal(advanceGuardianSword(cast,.025,()=>targets),true);
  const expired = createGuardianSwordCast({...owner,hp:100},profile);
  assert.equal(advanceGuardianSword(expired,profile.duration,()=>targets),true);
});

test('Linh kiếm đợi khi chưa có mục tiêu trong tầm',()=>{
  const owner={x:0,y:0,direction:1,hp:100};
  const cast=createGuardianSwordCast(owner);
  const target={key:'outside',x:136,y:0,preferred:true};
  step(cast,1.6,[target]);
  assert.equal(cast.blades[0].phase,'hover');
  target.x=134;
  step(cast,1.89,[target]);
  assert.equal(cast.blades[0].phase,'out');
});

test('Kiếm giữ nhịp luân phiên sau khi chờ mục tiêu ngoài tầm',()=>{
  const cast=createGuardianSwordCast({x:0,y:0,direction:1,hp:100},getGuardianSwordProfile(2));
  step(cast,3.10,[]);
  const launches=[];
  step(cast,4.42,[{key:'target',x:80,y:0}],undefined,blade=>launches.push([blade.index,cast.age]));
  assert.deepEqual(launches.map(([index])=>index),[1,0,1]);
  assert.ok(Math.abs(launches[1][1]-launches[0][1]-.5)<.026);
  assert.ok(Math.abs(launches[2][1]-launches[0][1]-1)<.026);
});
