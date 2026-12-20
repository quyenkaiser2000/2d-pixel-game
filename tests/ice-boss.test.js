import assert from 'node:assert/strict';
import test from 'node:test';
import {createIceBoss} from '../scripts/pve-ice-boss.mjs';
import {iceBoss} from '../src/maps/dong-bang-mach/boss-rules.js';
import {directions} from '../src/characters/directions.js';
import {techniques} from '../src/skills/sword-combo.js';

const fighter=(x,y,attack=64)=>({
  name:'Thanh Vân',state:{x,y},health:{hp:300,deadUntil:0},stats:{attack,defense:20}
});

function resolveSecondBite(boss, players) {
  for(let now=1000;now<5000;now+=66) {
    boss.tick(.066,now,players);
    const state=boss.snapshot(now);
    if (state.phase==='recovery' && state.attack?.kind==='bite' && state.attack.id===2) return now;
  }
  assert.fail('Boss chưa thực hiện hai đòn cắn thường');
}

test('Boss chạy đến người chơi, cắn thường rồi mới lao và hướng lao giữ nguyên',()=>{
  const verdicts=[];
  const boss=createIceBoss({onHitPlayer:()=> 'hit',onResult:(player,result)=>verdicts.push({player,...result})});
  const {x,y}=iceBoss.home;
  const front=fighter(x-175,y), escape=fighter(x-222,y+10);
  boss.tick(.066,934,[front,escape]);
  assert.equal(boss.snapshot(934).phase,'chase');
  assert.ok(boss.snapshot(934).x<x);
  const secondBite=resolveSecondBite(boss,[front,escape]);
  assert.deepEqual(verdicts.map(({kind,player})=>[kind,player]),[['bite',front],['bite',front]]);
  const position=boss.snapshot(secondBite);
  front.state.x=position.x-330;
  escape.state={x:position.x-340,y:y+10};
  let cast;
  let time=secondBite+66;
  for (;time<secondBite+2000;time+=66) {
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
  const secondBite=resolveSecondBite(boss,[original]);
  const start=secondBite+iceBoss.bite.recovery;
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
    for(let now=100;now<=1130;now+=10)boss.tick(.01,now,[hero]);
  }
  assert.equal(hard.snapshot(1130).attack?.kind,'swipe');
  assert.notEqual(normal.snapshot(1130).attack?.kind,'swipe');
  assert.equal(extreme.snapshot(0).enraged,false);
  extreme.hit(hero,1,300,{reflected:8600});
  assert.equal(extreme.snapshot(300).enraged,true);
});
