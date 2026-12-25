import assert from 'node:assert/strict';
import test from 'node:test';
import {createPveMotion} from '../scripts/pve-motion.mjs';
import {createSwordsman} from '../src/characters/swordsman.js';
import {createAutoCombat,strikeSpots} from '../src/engine/auto-combat.js';
import {createAutoRun} from '../src/engine/walking-route.js';
import {strikeBlocked} from '../src/engine/walk-collision.js';
import {createArenaPrediction} from '../src/net/arena-motion.js';
import {geography,trialById,trialSpawns} from '../src/maps/trials.js';

const still={axes:()=>({x:0,y:0})};
const profile=()=>({stats:{maxHp:100,maxQi:60,maxStamina:100},health:{deadUntil:0}});
const settle=()=>new Promise(setImmediate);

// Một chuyến tự đi qua hai phía như lúc chơi: màn hình đi trước, máy chủ đi theo lệnh tới trễ.
// Mỗi gói tin có thể khựng lại, các gói sau phải chờ theo đúng thứ tự.
async function travel(world,from,to,lag) {
  const run=createAutoRun(world),character=createSwordsman([from.x,from.y],world,()=>false,still,undefined,undefined,undefined,run);
  const {hero}=character;
  hero.speedScale=1.05;
  assert.ok(await run.goTo(hero,to.x,to.y));
  const server=createPveMotion(profile(),{origin:from,canWalk:world.canWalk,now:0}),prediction=createArenaPrediction();
  const up=[],down=[];
  let sent=-1e9,tick=0,upAt=0,downAt=0,latest;
  for (let now=0;now<60_000;now+=1000/60) {
    character.clearWalkIntent();
    character.move(1/60);
    while (down.length && down[0].at<=now) prediction.acknowledge(latest=down.shift().ack);
    if (hero.runStalled && latest) {
      Object.assign(hero,{x:latest[1],y:latest[2]});
      prediction.reset();
    }
    prediction.correct(hero,world.canWalk,1/60,Boolean(hero.destination));
    if (now-sent>=66) {
      sent=now;
      const intent=character.walkIntent;
      upAt=Math.max(upAt,now+lag());
      up.push({at:upAt,sample:{q:prediction.sent(hero.x,hero.y),move:intent?.move,to:intent?.to,ahead:intent?.ahead}});
    }
    while (up.length && up[0].at<=now) {
      const {at,sample}=up.shift();
      server.input(sample,at);
    }
    if (now>=tick) {
      tick+=66;
      server.advance(now);
      downAt=Math.max(downAt,now+lag());
      if (server.ack()) down.push({at:downAt,ack:server.ack()});
    }
    assert.ok(world.canWalk(hero.x,hero.y));
    if (!hero.destination) break;
    if (!run.target(hero)) for (let i=0;i<40 && hero.destination && !run.target(hero);i++) await settle();
    if (!hero.destination) break;
  }
  return Math.hypot(hero.x-to.x,hero.y-to.y);
}
function jitter(seed,spike) {
  const random=()=>(seed=(seed*1664525+1013904223)%4294967296)/4294967296;
  return () => 60*(.8+.4*random())+(random()<spike ? 150+350*random() : 0);
}

test('Tự đi qua các góc hẹp khi mạng khựng vẫn tới đích, không mắc lại ở góc',async()=>{
  // Ba vách so le, đường đi phải ngoặt sáu lần.
  const walls=[[120,0,190],[220,90,300],[320,0,190]];
  const world={mapWidth:460,mapHeight:300,canWalk:(x,y)=>x>=4 && x<=456 && y>=4 && y<=296 &&
    !walls.some(([left,top,bottom])=>x>=left && x<=left+24 && y>=top && y<=bottom)};
  for (let seed=1;seed<=12;seed++) {
    const left=await travel(world,{x:40,y:60},{x:420,y:60},jitter(seed*77,.08));
    assert.ok(left<12,`lần ${seed}: còn cách đích ${left.toFixed(1)}`);
  }
});

test('Tự đi trong bí cảnh thật với mạng khựng vẫn tới đích',async()=>{
  for (const id of ['van-moc','kiem-trung']) {
    const layout=geography(id),canWalk=(x,y)=>layout.canWalk(x,y,true);
    const world={mapWidth:layout.mapWidth,mapHeight:layout.mapHeight,canWalk,resolveStep:layout.resolveStep};
    const spots=layout.encounters().filter(p=>canWalk(p.x,p.y));
    for (let i=0;i<4;i++) {
      const from=spots[i*7],to=spots.filter(p=>Math.hypot(p.x-from.x,p.y-from.y)>500).sort((a,b)=>Math.hypot(a.x-from.x,a.y-from.y)-Math.hypot(b.x-from.x,b.y-from.y))[i];
      const left=await travel(world,{x:from.x,y:from.y},{x:to.x,y:to.y},jitter(i*991+5,.08));
      assert.ok(left<12,`${id} chuyến ${i}: còn cách đích ${left.toFixed(1)}`);
    }
  }
});

test('Máy chủ giữ điểm rẽ chưa tới khi màn hình đã đi qua, kể cả sau một nhịp mất tín hiệu',()=>{
  // Góc vuông: đi thẳng từ chỗ đứng tới điểm sau khúc rẽ là đâm vào tường.
  const canWalk=(x,y)=>x<=60 || y>=100;
  const motion=()=>createPveMotion(profile(),{origin:{x:50,y:40},canWalk,now:0});
  for (const gap of [66,900]) {
    const server=motion();
    server.input({q:1,to:[50,104],ahead:[[160,104]]},0);
    server.input({q:2,to:[160,104]},gap);
    for (let now=gap;now<gap+3000;now+=66) {
      server.advance(now);
      server.input({q:3+now,to:[160,104]},now);
    }
    assert.equal(server.snapshot().x,160,`khựng ${gap}`);
    assert.equal(server.snapshot().y,104);
  }
  // Mất hẳn tín hiệu thì vẫn dừng, không tự đi hết đường.
  const lost=motion();
  lost.input({q:1,to:[50,104],ahead:[[3000,104]]},0);
  for (let now=0;now<5000;now+=66) lost.advance(now);
  assert.ok(Math.hypot(lost.snapshot().x-50,lost.snapshot().y-40)<100*.7);
});

test('Đang tự đi mà bị chặn thì tìm đường lại tới đúng đích cũ, thử mãi không được mới dừng',async()=>{
  let gate=true;
  const world={mapWidth:200,mapHeight:160,canWalk:(x,y)=>x>=4 && x<=196 && y>=4 && y<=156 && (gate || !(x>=90 && x<=100 && y<110))};
  const run=createAutoRun(world),character=createSwordsman([40,60],world,()=>false,still,undefined,undefined,undefined,run),{hero}=character;
  assert.ok(await run.goTo(hero,160,60));
  const end=hero.destination;
  gate=false;
  for (let i=0;i<600 && hero.destination;i++) {
    character.move(1/60);
    assert.ok(!hero.destination || hero.destination===end);
    await settle();
  }
  assert.deepEqual([hero.x,hero.y],[160,60]);
  // Bị giữ chặt một chỗ: không được tìm đường mãi.
  assert.ok(await run.goTo(hero,40,60));
  let frames=0;
  while (hero.destination && frames++<1500) {
    Object.assign(hero,{x:160,y:60});
    character.move(1/60);
    await settle();
  }
  assert.ok(frames<600,String(frames));
});

test('Quái dưới hồ Vạn Mộc luôn có chỗ đứng trên bờ để đánh tới',()=>{
  const layout=geography('van-moc'),canWalk=(x,y)=>layout.canWalk(x,y,false),clear=(x,y)=>canWalk(x,y) || layout.waterAt(x,y);
  const swimmers=trialSpawns(trialById.get('van-moc')).filter(({x,y})=>layout.waterAt(x,y));
  assert.ok(swimmers.length>5);
  for (const {x,y} of swimmers) for (let a=0;a<6.28;a+=.3) {
    const target={x,y,radius:13},spots=strikeSpots({x:x+300*Math.cos(a),y:y+300*Math.sin(a)},target,46,canWalk,clear);
    assert.ok(spots.length,`${x},${y}`);
    assert.ok(canWalk(spots[0].x,spots[0].y) && !strikeBlocked(clear,spots[0],target,13));
  }
});

test('Auto bỏ qua mọi con không tới được để đánh con tới được, không nhảy qua lại giữa hai con',async()=>{
  const targets=[{id:'a',x:100,y:0,hp:9},{id:'b',x:0,y:110,hp:9},{id:'c',x:-200,y:0,hp:9}],walks=[];
  const session={world:{canWalk:()=>true},canAutoCombat:()=>true,clearAutoTarget(){},cancelRun(){},attack(){},
    autoTarget:(preferred,excluded)=>targets.find(({id})=>!(excluded instanceof Set ? excluded.has(id) : excluded===id)),
    async goTo(x){walks.push(x);return x<-100;}};
  const auto=createAutoCombat(()=>{}),hero={x:0,y:0,hp:100};
  auto.toggle(session);
  for (let now=0;now<1500;now+=170) {
    auto.tick(now,session,hero,false,()=>false);
    for (let i=0;i<5;i++) await settle();
  }
  assert.ok(walks.some(x=>x<-100));
});
