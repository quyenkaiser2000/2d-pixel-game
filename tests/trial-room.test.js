import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createTrialRoom} from '../scripts/trial-room.mjs';
import {trials,trialSpawns,sealY} from '../src/maps/trials.js';
import {huntSpecies} from '../src/maps/regional-hunts.js';

for(const plan of trials)for(const mode of [0,1,2]){
  test(plan.name+' · mức '+mode+': dọn đủ quái, không hồi sinh, đội khác độc lập',()=>{
    const room={mode,expiresAt:900000},news=[];
    const trial=createTrialRoom(plan,room,mode+1,()=>true,()=>1,m=>news.push(m));
    const other=createTrialRoom(plan,{mode},1,()=>true,()=>1,()=>{});
    const heroes=Array.from({length:mode+1},(_,i)=>({accountId:i+1,health:{},state:{},stats:{defense:20}}));
    const roster=trialSpawns(plan);
    const boss=roster.pop();
    assert.equal(trial.snapshot(0).mobs.length,plan.counts.reduce((n,a)=>n+a,0));
    assert.ok(!trial.canWalk(1440,sealY-1));
    assert.equal(trial.snapshot(0).mobs.some(m=>m.species===boss.species),false);
    let now=1000;
    function kill(slot,i){
      const player=heroes[i%heroes.length];
      player.state={x:slot.x,y:slot.y};
      assert.ok(trial.canWalk(slot.x,slot.y));
      const enemy=[...trial.nearby(slot)].find(e=>e.home.x===slot.x && e.home.y===slot.y);
      assert.ok(enemy);
      assert.ok(huntSpecies.get(enemy.snapshot(now).species).attacks.length);
      assert.equal(enemy.hit(player,1,now++,{reflected:1000000}),true);
      assert.equal(enemy.hit(player,1,now++,{reflected:1000000}),false);
    }
    const last=roster.pop();
    roster.forEach(kill);
    now+=90000;
    trial.tick(.05,now,[]);
    assert.equal(trial.snapshot(now).mobs.length,1);
    assert.equal(trial.canWalk(boss.x,boss.y),false);
    kill(last,0);
    assert.equal(trial.canWalk(boss.x,boss.y),true);
    assert.deepEqual(trial.snapshot(now).progress.counts,plan.counts);
    assert.equal(trial.snapshot(now).mobs[0].species,boss.species);
    assert.equal(other.canWalk(boss.x,boss.y),false);
    assert.equal(news.length,1);
    kill(boss,0);
    assert.equal(trial.snapshot(now).progress.cleared,true);
    assert.deepEqual([...room.attackers],heroes.map(h=>h.accountId));
    assert.equal(news.length,2);
  });
}
