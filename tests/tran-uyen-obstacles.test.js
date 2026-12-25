import test from 'node:test';
import assert from 'node:assert/strict';
import {readSurvey} from '../scripts/tran-uyen-ground.mjs';
import {createInvasion} from '../scripts/tran-uyen.mjs';
import {tideId} from '../src/maps/tran-uyen/event.js';
import {approaches,axis,standards,walkSurvey,world} from '../src/maps/tran-uyen/layout.js';
import {bodyRadius} from '../src/maps/tran-uyen/enemies.js';
import {createEnemy,stepPack} from '../src/maps/tran-uyen/tide.js';
import {strikeBlocked,traceWalk} from '../src/engine/walk-collision.js';
import {createAutoCombat} from '../src/engine/auto-combat.js';

const hound='huyet-nga',canWalk=walkSurvey(readSurvey());
// Chân cờ bên phải sân Nội thành, nơi người chơi và sói từng đứng sát nhau mà không ai trúng ai.
const flag=standards.find(p=>p.x===axis+106&&p.y===1096),[fx,fy]=world(flag.x,flag.y);
const fight=(m,p,seconds)=>{
  const hits=[];
  for(let t=0;t<seconds;t+=.05)stepPack([m],.05,[p],(_,n,source,type)=>{hits.push(type);return n;},()=>2,false,canWalk);
  return hits;
};

test('Người và sói đứng sát nhau quanh một chân cờ thì hai bên đều đánh trúng nhau',()=>{
  const p={x:fx+10.3,y:fy-8.2,hp:6000},m=createEnemy(hound,1,2,[fx+16.6,fy-.2]);
  m.attack=1;m.step=approaches[2].length;
  assert.ok(canWalk(p.x,p.y)&&canWalk(m.x,m.y));
  assert.ok(traceWalk(canWalk,p.x,p.y,m.x-p.x,m.y-p.y).blocked,'chân cờ vẫn nằm giữa hai bên');
  assert.equal(strikeBlocked(canWalk,p,m,bodyRadius(hound)),false);
  const hits=fight(m,p,5);
  assert.ok(hits.includes('hit')&&hits.includes('basic'),hits.join());
});

test('Vật chặn ngoài tầm chạm vẫn chắn được đòn của cả hai bên',()=>{
  const wall=x=>x<50||x>60;
  assert.equal(strikeBlocked(wall,{x:0,y:0},{x:110,y:0},27),true);
  assert.equal(strikeBlocked(wall,{x:45,y:0},{x:65,y:0},27),false);
  assert.equal(strikeBlocked(()=>true,{x:0,y:0},{x:110,y:0},27),false);
  assert.equal(strikeBlocked(()=>false,{x:3,y:3},{x:3,y:3}),false);
});

test('Sói quay lại đường cũ mà băng qua chân cờ thì đi hẳn ra rồi mới đánh, không kẹt bên trong',()=>{
  const m=createEnemy(hound,1,2,[fx,fy]),p={x:fx-60,y:fy,hp:6000};
  m.attack=1;m.step=approaches[2].findIndex(([,y])=>y>fy);
  assert.equal(canWalk(m.x,m.y),false);
  fight(m,p,1);
  assert.ok(canWalk(m.x,m.y));
  assert.ok(fight(m,p,6).length>0);
});

test('Máy chủ nhận đòn đánh vào quái đang chạm người, dù chân cờ nằm giữa',()=>{
  const slot=()=>({open:true,windowStart:0,closesAt:1e9,nextStart:1e9});
  const player={map:tideId,accountId:1,health:{hp:300},stats:{attack:1},state:{x:fx-20,y:fy}};
  const match=createInvasion({hurt:()=>0,reward:async()=>[],wait:0,schedule:slot});
  // Người đứng cạnh chân cờ, sói lao tới rồi áp sát ở phía bên kia.
  let checked=0;
  for(let now=0;now<90000&&!checked;now+=100){
    match.tick(.1,now,[player]);
    for(const unit of match.nearby(player.state)){
      const {x:mx,y:my,radius}=unit.target();
      if(Math.hypot(mx-fx,my-fy)>radius+12||!canWalk(mx,my))continue;
      for(let a=0;a<6.28&&!checked;a+=.1){
        const from={x:mx+Math.cos(a)*(radius-1),y:my+Math.sin(a)*(radius-1)};
        if(!canWalk(from.x,from.y)||!traceWalk(canWalk,from.x,from.y,mx-from.x,my-from.y).blocked)continue;
        assert.equal(unit.hit(player,1,now,{from}),true);
        checked++;
      }
    }
  }
  assert.ok(checked,'phải có sói áp sát chân cờ');
});

test('Auto bị vật chặn thì vòng sang phía đánh tới được, không quay lại phía đang vướng',async()=>{
  // Một bức vách mỏng nằm ngay giữa, hai đầu hở.
  const wall=(x,y)=>!(Math.abs(x-50)<4&&Math.abs(y)<30);
  const target={id:'soi',x:80,y:0,hp:450,radius:20},walks=[];
  const session={world:{canWalk:wall},canAutoCombat:()=>true,autoTarget:()=>target,clearAutoTarget(){},cancelRun(){},
    attack:()=>assert.fail('đánh xuyên vách'),async goTo(x,y){walks.push({x,y});return true;}};
  const auto=createAutoCombat(()=>{});
  auto.toggle(session);
  auto.tick(0,session,{x:20,y:0,hp:100},false,()=>assert.fail('tung chiêu xuyên vách'));
  await Promise.resolve();
  assert.equal(walks.length,1);
  assert.equal(strikeBlocked(wall,walks[0],target,target.radius),false);
});
