import {playerTerrain} from '../src/engine/flight-terrain.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {chooseAutoTarget,createAutoCombat} from '../src/engine/auto-combat.js';
import {createRegionalHunts} from '../scripts/regional-hunts.mjs';
import {createMap} from '../src/maps/snow-forest.js';
import {chapterCamps} from '../src/maps/snow-camp-layout.js';
import {canWalk as desert,oasis} from '../src/maps/sa-mac/layout.js';
import {canWalk as lake,trees} from '../src/maps/lien-vu/layout.js';
import {restorePlayer} from '../src/characters/player-save.js';
import {brewPill, alchemistProfile, promoteAlchemist} from '../src/characters/alchemy.js';
import {practiceCultivation,practiceAdvancePlan,selectCultivationElement,advanceFromPractice} from '../src/characters/intro-cultivation.js';
import {awardWolf} from '../scripts/wolf-reward.mjs';

test('Pháp khí bay qua sông, tán cây và ốc đảo, giữ biên giới',()=>{
  const snow=createMap();
  for (const stand of [snow.canWalk,desert,lake]) assert.equal(stand(-1,40,true),false);
  assert.ok(Array.from({length:350},(_,i)=>i+25).some(y=>!snow.canWalk(snow.riverX(y),y) && snow.canWalk(snow.riverX(y),y,true)));
  assert.ok(trees.some(({x,y})=>!lake(x,y) && lake(x,y,true)));
  assert.ok(Array.from({length:200},(_,i)=>oasis.y-i).some(y=>!desert(oasis.x,y) && desert(oasis.x,y,true)));
});

test('Quái thường đánh người Trúc Cơ y như đánh người Luyện Khí, không bỏ chạy',()=>{
  const area='rung-tuyet';
  const [x,y]=chapterCamps['han-nha-thu'].spawns[0];
  for (const realmId of ['luyen-khi','truc-co']) {
    let bites=0;
    const hunts=createRegionalHunts(new Map([[area,()=>true]]),{notify(){},hitPlayer(){bites++;return true;}});
    const hunt=hunts.nearby(area,{x,y}).find(mob=>mob.key==='han-nha-thu:1');
    const p={realmId,state:{x:x+13,y},stats:{attack:4},accountId:1,health:{hp:100}};
    const at=Date.now();
    hunt.tick([p],at,.1);
    assert.equal(hunt.snapshot(at).phase,'windup',realmId);
    assert.equal(hunt.snapshot(at).x,x);
    for(let i=1;i<60;i++)hunt.tick([p],at+i*100,.1);
    assert.ok(bites>1,realmId);
  }
});

test('Auto chỉ chọn trong bãi, bỏ người chơi và tôn trọng ưu tiên',()=>{
  const origin={x:0,y:0,radius:100};
  const mob=(id,x,hp)=>({id,x,hp,y:0});
  const choices=[mob('far',120,1),{...mob('player',3,1),playerTarget:true},
    mob('near',20,30),mob('weak',50,5),{...mob('elite',90,80),elite:true}];
  for(const priority of ['near','elite','weak']) {
    assert.equal(chooseAutoTarget(origin,choices,undefined,undefined,{...origin,priority}).id,priority);
  }
});

test('Auto thiền hồi máu không tu luyện và tự quay lại bãi',async()=>{
  const hero={x:0,y:0,hp:20,player:{stats:{maxHp:100}}};
  const auto=createAutoCombat(()=>{},()=>({x:200,y:60,heal:.3,radius:100}));
  let goal;
  const session={canAutoCombat:()=>false,autoTarget:()=>undefined,clearAutoTarget(){},
    toggleMeditation:()=>hero.meditating=true,stopMeditation:()=>hero.meditating=false,
    goTo:async(x,y)=>{goal=[x,y];return true;}};
  assert.ok(auto.toggle(session));
  auto.tick(1000,session,hero,false);
  assert.ok(auto.resting);
  assert.equal(hero.cultivationIntent,false);
  hero.hp=92;
  auto.tick(1500,session,hero,false);
  assert.equal(hero.meditating,false);
  assert.deepEqual(goal,[200,60]);
});

test('Cân bằng từ LK1 tới Trúc Cơ 1, từng linh căn và lần đột phá đầu thành công',t=>{
  for (const n of [1,3,5]) {
    const rootIds=['kim','moc','thuy','hoa','tho'].slice(0,n);
    const {player}=restorePlayer({tier:'luyen-khi-1',spiritRoots:{awakened:true,rootIds},journeys:{realm:{kept:[]}},
      cultivation:{initiation:{learned:true,element:'kim'}}});
    const hero={player,hp:100,qi:60,stamina:100};
    const used={herb:0,core:0,frost:0,'tuyet-lien':0,'bang-tam':0,'tru-dam':0};
    let seconds=0;
    function brew() {
      const {pill,cost}=practiceAdvancePlan(player);
      for(let i=0;i<cost;i++) {
        for(const [name,q] of Object.entries(pill.costs)) {
          used[name]+=q;
          player.cultivation.initiation.alchemy.materials[name]+=q;
        }
        const batch=brewPill(player,pill.id,()=>.5);
        assert.ok(batch?.success);
        if (batch.examReady) assert.ok(promoteAlchemist(player,alchemistProfile(player).grade+1));
      }
    }
    for(const id of rootIds) {
      selectCultivationElement(player,id);
      for(let i=1;i<=9;i++) {
        const bar=60*[10,15,25][Math.floor((i-1)/3)];
        assert.ok(practiceCultivation(player,bar,true));
        assert.equal(player.cultivation.progress,1);
        seconds+=bar;
        if(i===9) break;
        brew();
        assert.equal(advanceFromPractice(hero,true,{roll:()=>0}),'advanced');
      }
    }
    assert.equal(player.tier.id,'luyen-khi-vien-man');
    brew();
    assert.equal(advanceFromPractice(hero,true,{roll:()=>0}),'breakthrough');
    assert.equal(player.tier.id,'truc-co-1');
    assert.equal(seconds,9000*n);
    assert.deepEqual(used,{herb:75*n+8,core:35*n+4,frost:18*n+3,'tuyet-lien':5*n+2,'bang-tam':24*n,'tru-dam':6*n+2});
    t.diagnostic(JSON.stringify({n,seconds,used}));
  }
});

test('Một vòng săn bốn cấp sói luôn trúng cho 11 yêu đan và 35 Linh thạch, không tăng tu vi',()=>{
  let save={progress:{tier:'luyen-khi-1',cultivation:{progress:0}}};
  for(let i=0;i<4;i++) save=awardWolf(save,'battle-'+i,i,()=>0);
  assert.equal(save.progress.cultivation.initiation.alchemy.materials.core,11);
  assert.equal(save.progress.currency.linhThach,35);
  assert.equal(save.progress.cultivation.progress,0);
});

test('Đổi pháp khí cập nhật đường bay ngay trên bản đồ đang mở',()=>{
  const snow=createMap();
  const player={realmId:'truc-co',flightLevel:0};
  for (const [canWalk,points] of [
    [snow.canWalk,Array.from({length:350},(_,i)=>[snow.riverX(i+25),i+25])],
    [desert,Array.from({length:200},(_,i)=>[oasis.x,oasis.y-i])],
    [lake,trees.map(({x,y})=>[x,y])]
  ]) {
    const terrain=playerTerrain({canWalk},player);
    const point=points.find(([x,y])=>!canWalk(x,y) && canWalk(x,y,true));
    assert.equal(terrain.canWalk(...point),false);
    player.flightLevel=1;
    assert.equal(terrain.canWalk(...point),true);
    assert.equal(terrain.canLand(...point),false);
    assert.equal(terrain.canWalk(-1,40),false);
    player.flightLevel=0;
    assert.equal(terrain.canWalk(...point),false);
  }
});
