import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createTrialRoom} from '../scripts/trial-room.mjs';
import {trials,trialSpawns,sealY,geography} from '../src/maps/trials.js';
import {huntSpecies} from '../src/maps/regional-hunts.js';

for(const plan of trials)test(plan.name+' · phòng thử chỉ có boss và mở lối vào',()=>{
  const trial=createTrialRoom(plan,{preview:true,mode:0},1,()=>true,()=>1,()=>{});
  const boss=trialSpawns(plan).at(-1);
  const {progress,mobs}=trial.snapshot(Date.now());
  assert.equal(progress.open,true);
  assert.deepEqual(mobs.map(m=>m.species),[boss.species]);
  assert.ok(trial.canWalk(boss.x,boss.y+170));
});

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
      player.state=geography(plan.id).waterAt?.(slot.x,slot.y)?geography(plan.id).shorePoint(slot.x,slot.y):{x:slot.x,y:slot.y};
      assert.ok(trial.canWalk(player.state.x,player.state.y));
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

import {shorePoint,waterAt} from '../src/maps/van-moc/layout.js';
import {techniques} from '../src/skills/sword-combo.js';

for(const [id,skin,move] of [['van-moc','dang-ngu','Phun nước'],['thien-loi','loi-ngu','Lôi Quang Thủy Tiễn']])
test(skin+' · bơi, tấn công bờ, không bị kéo lên cạn, đánh kiếm từ bờ',()=>{
  const plan=trials.find(t=>t.id===id);
  const {shorePoint,waterAt}=geography(id);
  const hits=[];
  const trial=createTrialRoom(plan,{mode:0},1,(p,s,power,key)=>hits.push(key),()=>1,()=>{});
  const fish=trial.snapshot(0).mobs.filter(m=>huntSpecies.get(m.species).skin===skin);
  assert.equal(fish.length,8);
  let now=1000;
  for(let n=0;n<100;n++){
    trial.tick(.05,now+=50,[]);
    for(const m of trial.snapshot(now).mobs.filter(m=>fish.some(f=>f.id===m.id)))assert.ok(waterAt(m.x,m.y)&&m.swimming);
  }
  for(const m of fish){
    const foe=[...trial.nearby(m)].find(u=>u.key===m.id);
    const bank=shorePoint(m.x,m.y);
    const player={accountId:1,state:bank,stats:{attack:99999},health:{}};
    assert.ok(trial.canWalk(bank.x,bank.y));
    assert.ok(!trial.canWalk(m.x,m.y));
    assert.equal(huntSpecies.get(m.species).attacks[0].name,move);
    for(let i=0;i<100&&!hits.includes(m.id);i++)trial.tick(.05,now+=50,[player]);
    assert.ok(hits.includes(m.id),m.id);
    foe.pull(bank);
    const pos=foe.target();
    assert.ok(waterAt(pos.x,pos.y));
    const d=Math.hypot(pos.x-bank.x,pos.y-bank.y),x=(pos.x-bank.x)/d,y=(pos.y-bank.y)/d;
    assert.ok(foe.melee(player,bank,{x,y,lx:-y,ly:x},techniques[0],now));
    assert.equal(foe.target(),undefined);
  }
  assert.equal(trial.snapshot(now).progress.counts[0],8);
});

test('Linh Oa · có thể vượt mép nước, người chơi vẫn đứng trên bờ',()=>{
  const trial=createTrialRoom(trials.find(t=>t.id==='van-moc'),{mode:0},1,()=>true,()=>1,()=>{});
  const frog=trial.snapshot(0).mobs.find(m=>m.swimming&&huntSpecies.get(m.species).skin==='linh-oa');
  const unit=[...trial.nearby(frog)].find(u=>u.key===frog.id);
  const bank=shorePoint(frog.x,frog.y);
  assert.ok(!trial.canWalk(frog.x,frog.y));
  unit.pull(bank);
  assert.ok(!unit.snapshot(0).swimming);
  unit.pull(frog);
  assert.ok(unit.snapshot(0).swimming);
});

test('Thiên Lôi · nhân năm máu và công của quái thường, tinh anh, boss phụ, giữ nguyên Lôi Long',()=>{
  const plan=trials.find(t=>t.id==='thien-loi');
  const baseline={...plan,packStats:{hp:12300,attack:68,defense:16}};
  for(const mode of [0,1,2])for(const size of [1,2,3])for(const preview of [false,true]){
    const spawn=t=>createTrialRoom(t,{mode,preview},size,()=>true,()=>1,()=>{}).snapshot(0).mobs;
    const before=spawn(baseline),after=spawn(plan);
    assert.equal(after.length,preview?1:72);
    for(const [i,mob] of after.entries()){
      for(const stat of ['maxHp','hp','attackPower','defense']){
        assert.equal(mob[stat],before[i][stat]*(preview?1:5),mob.species+' '+stat);
      }
    }
  }
});

// Dựng một phòng, trả về quái cần thử và hàm chạy từng nhịp.
function arena(plan,rank,hitPlayer=()=>true) {
  const room=createTrialRoom(plan,{mode:0,preview:rank==='boss',expiresAt:9e9},1,hitPlayer,()=>1,()=>{});
  const slot=trialSpawns(plan).find(s=>s.rank===rank);
  const foe=[...room.nearby(slot)].find(u=>u.home.x===slot.x && u.home.y===slot.y);
  let now=1000;
  return {room,slot,foe,hp:()=>foe.snapshot(now).hp,hit:player=>foe.hit(player,1,now),
    run(ms,players) { for (const end=now+ms;now<end;) foe.tick(players,now+=66,.066); }};
}
const fighter=(x,y)=>({accountId:1,health:{},state:{x,y},stats:{attack:60,defense:20}});

for(const plan of trials)test(plan.name+' · boss mất mục tiêu thì chờ hơn 6 giây mới hồi máu',()=>{
  const {slot,foe,hp,hit,run}=arena(plan,'boss');
  const full=hp();
  assert.ok(hit(fighter(slot.x,slot.y+60)));
  const left=hp();
  assert.ok(left<full);
  run(6000,[]);
  assert.equal(hp(),left);
  run(6000,[]);
  assert.equal(hp(),full);
  assert.equal(foe.target().x,slot.x);
});

for(const plan of trials)for(const rank of ['elite','mini'])test(plan.name+' · '+rank+' bị đánh từ xa thì đuổi theo, không hồi máu',()=>{
  const {room,slot,foe,hp,hit,run}=arena(plan,rank);
  const far=rank==='mini'?260:200;
  let player;
  for(let i=0;i<24 && !player;i++) {
    const spot=fighter(Math.round(slot.x+far*Math.cos(i*Math.PI/12)),Math.round(slot.y+far*Math.sin(i*Math.PI/12)));
    if(room.canWalk(spot.state.x,spot.state.y) && hit(spot)) player=spot;
  }
  assert.ok(player);
  const left=hp(), gap=()=>Math.hypot(foe.target().x-player.state.x,foe.target().y-player.state.y);
  const before=gap();
  run(1000,[player]);
  assert.equal(hp(),left);
  assert.ok(gap()<before-20,`${before} -> ${gap()}`);
});

test('Mỗi lần ra đòn của quái bí cảnh có số riêng để Hộ Thể đỡ trọn một lần',()=>{
  const seen=[], plan=trials.find(t=>t.id==='xich-diem');
  const {slot,run}=arena(plan,'boss',(_p,_s,_power,_key,_aim,cast)=>{seen.push(cast);return true;});
  run(12000,[fighter(slot.x,slot.y+60)]);
  assert.ok(seen.length>2 && seen.every(Number.isInteger));
  assert.ok(new Set(seen).size>1);
});
