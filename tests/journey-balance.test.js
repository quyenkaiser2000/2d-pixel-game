import assert from 'node:assert/strict';
import test from 'node:test';
import {gatherAlchemyHerb} from '../src/characters/alchemy.js';
import {applyPlayAction} from '../scripts/play-session.mjs';
import {awardWolf} from '../scripts/wolf-reward.mjs';
import {restorePlayer,snapshotPlayer} from '../src/characters/player-save.js';
import {lootSources,rollLoot} from '../src/characters/loot-catalog.js';
import {grantGifts} from '../scripts/loot-store.mjs';
import {practiceAdvancePlan} from '../src/characters/intro-cultivation.js';
import {herbs} from '../src/maps/tong-mon/layout.js';
import {initiationLessons,forgeLessons} from '../src/quests/initiation-lessons.js';

// Begin as a mortal who finished the tutorial lessons. Use the server's
// normal progression, with a virtual clock and credit for each simulated win.
function journey({boost=false,failOnce=false}={}) {
  const pool={map:'tieu-vu',x:640,y:450};
  const garden={map:'tong-mon',x:herbs[0].x,y:herbs[0].y};
  const saved={progress:{tier:'pham-nhan',currency:{linhThach:0},cultivation:{progress:0},
    spiritRoots:{awakened:true,rootIds:['kim']},location:garden,
    journeys:{'tong-mon':{sealed:true},'chuong-1':{flags:[...initiationLessons,...forgeLessons].map(l=>l.event)},
      'tu-luyen':{learned:true,element:'kim'}}}};
  let picked=0;
  let state,now=1700000000000,seconds=0,harvests=0,wins=0,stones=0,failures=0;
  const kills={'bach-vi-thu':0,'bang-tam':0,'han-son-tru':0};
  const huntFor={'tuyet-lien':'bach-vi-thu','bang-tam':'bang-tam','tru-dam':'han-son-tru'};
  // Một lần hạ quái ở bãi mới: roll .1 rơi món chính của bảng thưởng.
  function hunt(source) {
    const {player,location}=restorePlayer(saved.progress);
    grantGifts(player,rollLoot(lootSources[source],()=>.1));
    saved.progress=JSON.parse(JSON.stringify(snapshotPlayer(player,location)));
    kills[source]++;
  }
  const tiers=[];
  function play(action,details={},roll=0) {
    const result=applyPlayAction(state,saved,{action,now,tab:'test',hash:'test',details:{live:pool,...details},roll:()=>roll});
    assert.equal(result.status,200);
    state=result.state;
    if(result.progress) saved.progress=JSON.parse(JSON.stringify(result.progress));
    return result.view;
  }
  function wait(ms) {
    while(ms>0) {
      const step=Math.min(ms,30000);
      ms-=step;
      now+=step;
      play('pulse');
    }
  }
  play('claim');
  for(let step=0;step<12 && saved.progress.tier!=='truc-co-1';step++) {
    const {player}=restorePlayer(saved.progress);
    const plan=practiceAdvancePlan(player);
    const {pill,cost}=plan;
    const needs=pill.costs;
    const materials=()=>saved.progress.cultivation.initiation?.alchemy?.materials??{};
    while((materials().herb??0)<cost*needs.herb){
      const remaining=saved.progress.cultivation.initiation?.alchemy?.lastHarvest+60000-now;
      if(remaining>0) wait(remaining);
      const before=materials().herb??0;
      const gathered=play('gather',{live:garden});
      picked+=materials().herb-before;
      assert.ok(gathered.changed,gathered.reason);
      harvests++;
    }
    while(materials().frost<cost*(needs.frost??0)) hunt('bang-tam');
    while(materials().core<cost*(needs.core??0)) {
      const prior=saved.progress.cultivation.progress;
      saved.progress=awardWolf(saved,'victory-'+wins,wins%4,()=>.1).progress;
      assert.equal(saved.progress.cultivation.progress,prior);
      wins++;
      assert.ok(wins<50);
    }
    for(const [id,source] of Object.entries(huntFor)) {
      while((materials()[id]??0)<cost*(needs[id]??0)) hunt(source);
    }
    // roll .5: lò thành, không nổ hũ.
    for(let i=0;i<cost;i++) {
      const view=play('brew',{recipe:pill.id},.5);
      assert.ok(view.changed && view.brew.success);
      if (view.brew.examReady) assert.ok(play('alchemist-exam',{count:view.alchemy.master.grade+1}).changed);
    }
    if (plan.kind!=='first') {
      let view=play('start');
      assert.ok(view.active && view.inPool);
      if(boost) {
        const count=Math.min(11,saved.progress.currency.linhThach);
        assert.ok(play('boost',{count}).changed);
        stones+=count;
      }
      while(view.progress<1) {
        const delta=Math.max(1,Math.min(30,Math.ceil((1-view.progress)*view.barSeconds/(view.stoneTime>0?1.5:1)-1e-8)));
        seconds+=delta;
        assert.ok(seconds<15000);
        now+=delta*1000;
        view=play('sync');
      }
    }
    if (plan.kind==='foundation') assert.equal(saved.progress.tier,'luyen-khi-vien-man');
    const result=play('advance',{},failOnce && !failures && plan.kind==='foundation' ? .99 : 0);
    if(result.outcome==='breakthrough-failed'){
      failures++;
      assert.equal(result.progress,.5);
    } else assert.equal(result.tier,plan.next.id,result.reason);
    tiers.push(saved.progress.tier);
  }
  assert.equal(restorePlayer(saved.progress).player.tier.id,'truc-co-1');
  return {seconds,picked,harvests,wins,stones,failures,kills,tiers,elapsed:(now-1700000000000)/1000};
}

test('Phàm Nhân đến Trúc Cơ qua hái thuốc, nhận thưởng, luyện đan và vận công trên máy chủ',t=>{
  for (const options of [{},{boost:true},{failOnce:true}]) {
    const run=journey(options);
    t.diagnostic(JSON.stringify(run));
    // Đan tiến tầng cần nhiều nguyên liệu hơn: Linh thảo, Yêu đan và nguyên liệu quái mới ở Rừng Tuyết.
    assert.ok(run.harvests<=60);
    assert.ok(run.picked>=(options.failOnce?92:84));
    assert.equal(run.wins,options.failOnce?14:12);
    assert.equal(run.failures,options.failOnce?1:0);
    if (!options.boost) assert.equal(run.seconds,options.failOnce?9750:9000);
    else assert.equal(run.seconds,9000-run.stones*30);
  }
});

test('Luống thuốc từ LK1 giữ tối đa 5 cây, không hái lặp và giữ phần phút lẻ',()=>{
  const {player}=restorePlayer({tier:'luyen-khi-1',spiritRoots:{awakened:true,rootIds:['kim']},
    cultivation:{initiation:{element:'kim',learned:true}}});
  const herb=player.cultivation.initiation.alchemy;
  const start=1700000000000;
  for (const [seconds,total] of [[0,1],[140,3],[180,4],[800,9],[860,10]]) {
    const now=start+seconds*1000;
    assert.ok(gatherAlchemyHerb(player,now));
    assert.equal(herb.materials.herb,total);
    assert.ok(!gatherAlchemyHerb(player,now));
  }
});
