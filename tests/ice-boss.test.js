import assert from 'node:assert/strict';
import test from 'node:test';
import {createIceBoss} from '../scripts/pve-ice-boss.mjs';
import {breathFrame,fallPose,iceBossFallMs} from '../src/maps/dong-bang-mach/boss-renderer.js';
import {iceBoss,iceRitualCue} from '../src/maps/dong-bang-mach/boss-rules.js';
import {directions} from '../src/characters/directions.js';
import {techniques} from '../src/skills/sword-combo.js';

const fighter=(x,y,attack=64)=>({
  name:'Thanh Vân',state:{x,y},health:{hp:300,deadUntil:0},stats:{attack,defense:20}
});

function resolveThirdBite(boss, players) {
  for(let now=1000;now<8000;now+=66) {
    boss.tick(.066,now,players);
    const state=boss.snapshot(now);
    if (state.phase==='recovery' && state.attack?.kind==='bite' && state.attack.id===3) return now;
  }
  assert.fail('Boss chưa thực hiện ba đòn cắn thường');
}

test('Boss chạy đến người chơi, cắn thường rồi mới lao và hướng lao giữ nguyên',()=>{
  const verdicts=[];
  const boss=createIceBoss({onHitPlayer:()=> 'hit',onResult:(player,result)=>verdicts.push({player,...result})});
  const {x,y}=iceBoss.home;
  const front=fighter(x-175,y), escape=fighter(x-222,y+10);
  boss.tick(.066,934,[front,escape]);
  assert.equal(boss.snapshot(934).phase,'chase');
  assert.ok(boss.snapshot(934).x<x);
  const thirdBite=resolveThirdBite(boss,[front,escape]);
  assert.deepEqual(verdicts.map(({kind,player})=>[kind,player]),[['bite',front],['bite',front],['bite',front]]);
  const position=boss.snapshot(thirdBite);
  front.state.x=position.x-330;
  escape.state={x:position.x-340,y:y+10};
  let cast;
  let time=thirdBite+66;
  for (;time<thirdBite+2000;time+=66) {
    boss.tick(.066,time,[front,escape]);
    cast=boss.snapshot(time);
    if (cast.phase==='windup' && cast.attack.kind==='charge') break;
  }
  assert.equal(cast.attack.kind,'charge');
  assert.equal(cast.attack.dx,-1);
  escape.state.y+=211;
  for (let now=time+66;now<time+3700;now+=66) boss.tick(.066,now,[front,escape]);
  assert.deepEqual(verdicts.filter(({attackId})=>attackId===cast.attack.id).map(({player,result})=>[player,result]),
    [[front,'hit'],[escape,'dodge']]);
});

test('Boss gục và hồi sinh theo giờ server, đòn quay lưng hoặc ngoài tầm không trúng',()=>{
  const boss=createIceBoss({onHitPlayer:()=>{}});
  const {x,y}=iceBoss.home;
  const hero=fighter(x-106,y,100_000);
  assert.equal(boss.melee(hero,hero.state,directions[-1],techniques[0],1000),false);
  assert.equal(boss.melee(hero,{x:x-380,y},directions[1],techniques[0],1200),false);
  assert.equal(boss.melee(hero,hero.state,directions[1],techniques[0],1500),true);
  assert.equal(boss.snapshot(1500).phase,'defeated');
  assert.equal(boss.target(),undefined);
  boss.tick(.066,46_499,[]);
  assert.equal(boss.snapshot(46_499).hp,0);
  boss.tick(.066,46_500,[]);
  assert.equal(boss.snapshot(46_500).hp,iceBoss.maxHp);
  assert.equal(boss.snapshot(46_500).phase,'idle');
});

test('Boss giữ tên và hướng nhắm từ lúc báo vồ đến hết đòn',()=>{
  const verdicts=[];
  const boss=createIceBoss({onHitPlayer:()=> 'hit',onResult:(target,result)=>verdicts.push({target,...result})});
  const {x,y}=iceBoss.home;
  const original=fighter(x-78,y);
  original.name='Người đầu';
  const other=fighter(x+35,y);
  other.name='Người đến sau';
  const thirdBite=resolveThirdBite(boss,[original]);
  const start=thirdBite+iceBoss.bite.recovery;
  boss.tick(.066,start,[original]);
  const state=boss.snapshot(start);
  assert.equal(state.attack.kind,'swipe');
  assert.equal(state.target,original.name);
  boss.tick(.066,start+240,[original,other]);
  assert.equal(boss.snapshot(start+240).target,original.name);
  assert.equal(boss.snapshot(start+240).attack.dx,-1);
  boss.tick(.066,start+iceBoss.swipe.windup,[original,other]);
  assert.deepEqual(verdicts.filter(({attackId})=>attackId===state.attack.id).map(({target,result})=>[target.name,result]),[
    [original.name,'hit'],[other.name,'dodge']
  ]);
});

test('Trong tầm gần boss đổi từ vồ sang nhảy bổ, sát thương chỉ đến lúc chạm đất',()=>{
  const verdicts=[];
  const boss=createIceBoss({onHitPlayer:()=> 'hit',onResult:(target,result)=>verdicts.push({target,...result})});
  const {x,y}=iceBoss.home;
  const hero=fighter(x-75,y);
  const starts=[];
  let leap;
  for (let now=1000;now<25_000;now+=66) {
    boss.tick(.066,now,[hero]);
    const state=boss.snapshot(now);
    if (state.phase==='windup' && starts.at(-1)?.id!==state.attack.id) {
      starts.push({id:state.attack.id,kind:state.attack.kind,at:now});
    }
    if (state.phase==='pounce' && state.lift>80) {
      leap=state.attack;
      assert.equal(verdicts.some(({attackId})=>attackId===leap.id),false);
      if (state.lift>120) hero.state.y=y+215;
    }
    if (leap && state.phase==='recovery') {
      assert.deepEqual([state.x,state.y],[leap.landing.x,leap.landing.y]);
      break;
    }
  }
  assert.ok(leap);
  const specials=starts.filter(({kind})=>kind!=='bite');
  assert.deepEqual(specials.map(({kind})=>kind),['swipe','leap']);
  assert.ok(specials[1].at-specials[0].at>4400);
  assert.equal(verdicts.filter(({attackId})=>attackId===leap.id).length,1);
});

test('Hồ Lõi dùng tầm vồ và kích thước đường lao gấp đôi cùng vùng nhảy bổ đã thu nhỏ',()=>{
  assert.equal(iceBoss.swipe.range,146*2);
  assert.equal(iceBoss.charge.range,310*2);
  assert.equal(iceBoss.charge.halfWidth,55*2);
  assert.equal(iceBoss.leap.range,360);
  assert.equal(iceBoss.leap.radius,119);
});

test('Độ khó và quy mô đội đổi máu, nhịp tuyệt kỹ và ngưỡng cuồng nộ',()=>{
  const {x,y}=iceBoss.home;
  const hero=fighter(x-50,y);
  const normal=createIceBoss({onHitPlayer(){}});
  const hard=createIceBoss({mode:1,size:2,onHitPlayer(){}});
  const extreme=createIceBoss({mode:2,size:3,onHitPlayer(){}});
  assert.equal(hard.snapshot(0).maxHp,9072);
  assert.equal(extreme.snapshot(0).maxHp,17136);
  for(const boss of [normal,hard]){
    for(let now=100;now<=2380;now+=10)boss.tick(.01,now,[hero]);
  }
  assert.equal(hard.snapshot(2380).attack?.kind,'swipe');
  assert.notEqual(normal.snapshot(2380).attack?.kind,'swipe');
  assert.equal(extreme.snapshot(0).enraged,false);
  extreme.hit(hero,1,300,{reflected:8600});
  assert.equal(extreme.snapshot(300).enraged,true);
});

test('Tụ trận đúng mốc 70%, cả đội an toàn mở 2 giây phá thế rồi chuyển sang băng nhọn',()=>{
  const {x,y}=iceBoss.home;
  const a=fighter(x-60,y), b=fighter(x+300,y);
  b.name='Linh Chi';
  const team=[a,b], hits=[];
  const boss=createIceBoss({size:2,onHitPlayer:p=>hits.push(p)});
  const max=boss.snapshot(0).maxHp;
  boss.hit(a,1,100,{reflected:max*.3});
  boss.tick(.05,150,team);
  const cast=boss.snapshot(150);
  assert.equal(cast.stage,2);
  assert.equal(cast.attack.kind,'shelter');
  const end=150+cast.windupMs;
  boss.tick(.05,end-1,team);
  b.state.x=x+iceBoss.shelter.radius;
  boss.tick(.05,end,team);
  assert.equal(boss.snapshot(end).phase,'broken');
  assert.equal(boss.snapshot(end).poise,0);
  boss.hit(a,1,end+100,{reflected:max*.4});
  boss.tick(.05,end+1999,team);
  assert.equal(boss.snapshot(end+1999).phase,'broken');
  boss.tick(.05,end+2000,team);
  const next=boss.snapshot(end+2000);
  assert.equal(next.stage,3);
  assert.equal(next.attack.kind,'shards');
  assert.equal(next.poise,next.guard);
  a.state.y+=150;
  b.state.y-=150;
  boss.tick(.05,end+2000+next.windupMs,team);
  assert.equal(boss.snapshot(end+2000+next.windupMs).phase,'broken');
  assert.deepEqual(hits,[]);
});

test('Băng nhọn khóa vị trí, vùng chồng nhau chỉ trúng một lần, một người sai thì không phá thế',()=>{
  const {x,y}=iceBoss.home;
  const a=fighter(x-30,y), b=fighter(x+30,y);
  b.name='Linh Chi';
  const team=[a,b], hits=[];
  const boss=createIceBoss({size:2,onHitPlayer:(p,d,t,kind)=>hits.push([p.name,kind])});
  boss.hit(a,1,100,{reflected:4200});
  boss.tick(.05,150,team);
  b.state.x=x+200;
  const end=150+iceBoss.shelter.windup;
  boss.tick(.05,end,team);
  assert.equal(boss.snapshot(end).phase,'recovery');
  b.state.x=x+30;
  const start=end+iceBoss.shelter.recovery;
  boss.tick(.05,start,team);
  b.state.x=x+300;
  assert.equal(boss.snapshot(start).attack.marks[1].x,x+30);
  boss.tick(.05,start+iceBoss.shards.windup,team);
  assert.equal(boss.snapshot(start+iceBoss.shards.windup).phase,'recovery');
  assert.deepEqual(hits,[[b.name,'shelter'],[a.name,'shards']]);
});

test('Solo vượt tụ trận, chỉ mức Khó và Cực hạn lặp chiêu, mất mục tiêu trả về pha đầu',()=>{
  const {x,y}=iceBoss.home;
  for(const mode of [0,1,2]){
    const a=fighter(x-60,y);
    const boss=createIceBoss({mode,onHitPlayer(){}});
    boss.hit(a,1,100,{reflected:boss.snapshot(0).maxHp*.35});
    boss.tick(.05,150,[a]);
    const end=150+iceBoss.shelter.windup;
    boss.tick(.05,end,[a]);
    assert.equal(boss.snapshot(end).phase,'broken');
    const repeat=end+(mode===2?22000:28000);
    boss.tick(.05,repeat,[a]);
    assert.equal(boss.snapshot(repeat).attack?.kind,mode?'shelter':'bite');
    boss.tick(.05,repeat+6600,[]);
    assert.equal(boss.snapshot(repeat+6600).stage,1);
    assert.equal(boss.snapshot(repeat+6600).attack,undefined);
  }
});

test('Cảnh báo theo vị trí từng người và đúng ranh giới sát thương của máy chủ',()=>{
  const {x,y}=iceBoss.home;
  const cast={phase:'windup',windupMs:1250,attack:{kind:'shelter',x,y}};
  assert.equal(iceRitualCue(cast,{x:x+185,y})[0],'open');
  assert.equal(iceRitualCue(cast,{x:x+186,y})[1],'Tụ vào vùng xanh · 2s');
  cast.attack={kind:'shards',marks:[{x,y},{x:x+280,y}]};
  assert.equal(iceRitualCue(cast,{x:x+122,y})[0],'danger');
  assert.equal(iceRitualCue(cast,{x:x+123,y})[0],'open');
  assert.equal(iceRitualCue(cast,{x:x+280,y})[0],'danger');
  assert.equal(iceRitualCue({phase:'windup',attack:{kind:'charge'}},{x,y}),undefined);
});

test('Huyền Thú thở đều, gục đủ sáu dáng, nằm lại rồi mờ hẳn trước khi hồi sinh',()=>{
  assert.deepEqual(new Set(Array.from({length:40},(_,i)=>breathFrame(i*.1,false))),new Set([0,1,2,3]));
  assert.equal(breathFrame(.7,true),0);
  const ages=Array.from({length:iceBossFallMs/20+1},(_,i)=>i*20), poses=ages.map(fallPose);
  assert.deepEqual([...new Set(poses.map(p=>p.frame))],[0,1,2,3,4,5]);
  assert.ok(poses.every((p,i)=>!i || p.frame>=poses[i-1].frame && p.alpha<=poses[i-1].alpha));
  assert.equal(fallPose(1500).alpha,1);
  assert.equal(poses.at(-1).alpha,0);
  assert.ok(iceBossFallMs<iceBoss.respawnMs);
});
