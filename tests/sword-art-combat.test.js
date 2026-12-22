import assert from 'node:assert/strict';
import test from 'node:test';
import {createSwordsman} from '../src/characters/swordsman.js';
import {createSnowCamps} from '../src/npcs/snow-camps.js';
import {createCombat} from '../src/skills/combat.js';
import {createSkillCasting} from '../src/skills/skill-casting.js';
import {createSwordControls} from '../src/skills/sword-action-buffer.js';
import {swordArts,riftDamage,riftRange} from '../src/skills/sword-arts.js';
import {swordIntent} from '../src/skills/sword-intent.js';

function setup(options={},terrain={}) {
  const axes={x:0,y:0}, input={axes:()=>axes};
  const world={canWalk:()=>true,leavesFootprint:()=>false,mapWidth:1024,mapHeight:1024,trainingPosts:[],...terrain};
  const actor=createSwordsman([500,500],world.canWalk,world.leavesFootprint,input);
  const hud={showStatus(){}};
  const fx={update(){},burst(){},scatterPowder(){},beginSwordWind(){},impact:{force:0},reducedEffects:{matches:true}};
  const casts=[];
  const combat=createCombat(actor,world,input,fx,hud,{announceSwordArt:cast=>casts.push(cast),...options});
  const controls=createSwordControls(combat,actor.hero,{cancel(){}},{knockedOut:()=>false},input,hud);
  const cast=(action,charge=0,empowered=false)=>controls.castSwordArt(action,
    controls.previewSwordAim(action,{x:600,y:500},charge),empowered);
  return {hero:actor.hero,axes,combat,controls,casts,cast};
}

test('Vạn Kiếm Quy Tông chỉ khóa chân lúc gọi kiếm, giữ nguyên tâm với quái, kiểm tra lại mục tiêu mỗi đợt và chỉ kích hoạt sát thương mở đầu một lần',()=>{
  const hits=[];
  const mob={key:'mob',x:622,y:500,hitDirect:(...args)=>hits.push(args)};
  const post={x:600,y:500};
  const {cast,combat,axes,hero,controls}=setup({flyingSwordTargets:()=>[mob]},{trainingPosts:[post]});
  const timing=swordArts['myriad-swords'].effect;
  assert.ok(cast('myriad-swords'));
  axes.x=-1;
  for (let i=0;i<45;i++) combat.update(.01);
  assert.equal(hero.x,500);
  for (let i=0;i<27;i++) combat.update(.01);
  assert.equal(combat.spiritCasterPose().height,48);
  assert.ok(hero.x<495 && hero.x>470);
  assert.equal(controls.attack(),false);
  combat.update(.45);
  mob.y=700;
  combat.update(.3);
  mob.y=500;
  combat.update(1.08);
  assert.equal(post.hitCount,5);
  assert.deepEqual(hits,[[timing.waveMultiplier,true],[timing.waveMultiplier,false],
    [timing.waveMultiplier,false],[timing.damageMultiplier,false]]);
  combat.update(.26);
  assert.equal(combat.spiritCasterPose(),undefined);
  assert.ok(controls.attack());
});

test('Ba chiêu ghi đúng một lần thông thạo dù trúng hai cọc, nhiều nhịp hoặc nhiều quái',()=>{
  for (const {action,id,effect} of Object.values(swordArts)) {
    for (const training of [true,false]) {
      const targets=[{key:'mob-a',x:550,y:500},{key:'mob-b',x:570,y:500}];
      const opening=[];
      for (const target of targets) target.hitDirect=(_,first)=>opening.push(first);
      const {cast,combat,hero}=setup({flyingSwordTargets:()=>training ? [] : targets},
        {trainingPosts:training ? targets : []});
      const {skillBook}=hero.player;
      assert.ok(skillBook.learn(id));
      const left=skillBook.sword.trainingLeft();
      assert.ok(cast(action,1));
      combat.update(effect.life);
      const hits=(effect.waveTimes?.length ?? 0)+1;
      if (training) assert.ok(targets.every(target=>target.hitCount===hits),id);
      else {
        assert.equal(opening.length,hits*2);
        assert.equal(opening.filter(Boolean).length,2);
      }
      assert.equal(skillBook.sword.xp(id),training ? 1 : 3,id);
      assert.equal(skillBook.sword.trainingLeft(),left-Number(training));
      if (!training) assert.equal(swordIntent(hero.player),16);
    }
  }
});

test('Ba tuyệt kỹ giữ biến thức lúc xuất chiêu, có tăng sát thương và không tự tích lại Kiếm Ý',()=>{
  for (const {action,id,effect} of Object.values(swordArts)) {
    const hits=[];
    const mob={key:'mob',x:560,y:500,hitDirect:amount=>hits.push(amount)};
    const {cast,casts,combat,hero}=setup({flyingSwordTargets:()=>[mob]});
    const {skillBook}=hero.player;
    assert.ok(skillBook.learn(id));
    skillBook.sword.award(id,60);
    assert.ok(skillBook.sword.selectForm(id,'focus'));
    assert.ok(cast(action,1,true));
    assert.ok(skillBook.sword.selectForm(id,'flow'));
    assert.equal(casts[0].form,'focus');
    assert.equal(casts[0].empowered,true);
    combat.update(effect.life);
    const scale=action==='star-vortex' ? 1.18*1.4 : 1.2*1.5;
    assert.ok(Math.abs(hits.at(-1)-effect.damageMultiplier*scale)<1e-8,id);
    if (effect.waveTimes) assert.deepEqual(hits.slice(0,-1),Array(4).fill(effect.waveMultiplier*.8));
    assert.equal(skillBook.sword.xp(id),63,id);
    assert.equal(swordIntent(hero.player),0,id);
  }
});

test('Xác nhận từ máy chủ có thể hạ tuyệt kỹ về chiêu gốc trước đòn trúng',()=>{
  const hits=[];
  const mob={key:'mob',x:600,y:500,hit:amount=>hits.push(amount)};
  const {cast,casts,combat,hero}=setup({flyingSwordTargets:()=>[mob]});
  const {action,id,effect}=swordArts['star-vortex'];
  const {skillBook}=hero.player;
  skillBook.learn(id);
  skillBook.sword.award(id,60);
  skillBook.sword.selectForm(id,'focus');
  assert.ok(cast(action,0,true));
  combat.syncSwordArt({...casts[0],c:1,empowered:false,form:null},true);
  assert.equal(casts[0].empowered,false);
  assert.equal(casts[0].form,null);
  combat.update(effect.life);
  assert.deepEqual(hits,[effect.damageMultiplier]);
});

test('Hấp Tinh và Tinh Bạo đổi lực hút lấy sát thương ngay trong mô phỏng',()=>{
  const {action,id,effect}=swordArts['star-vortex'];
  for (const [form,pull,damage] of [['focus',.75,1.18],['flow',1.30,.90]]) {
    for (const powered of [false,true]) {
      const hits=[];
      const mob={key:'mob',x:550,y:500,pull:point=>Object.assign(mob,point),hit:amount=>hits.push(amount)};
      const {cast,combat,hero}=setup({flyingSwordTargets:()=>[mob]});
      const {skillBook}=hero.player;
      skillBook.learn(id);
      skillBook.sword.award(id,60);
      skillBook.sword.selectForm(id,form);
      assert.ok(cast(action,0,powered));
      combat.update(effect.pullAt+.1);
      assert.ok(Math.abs(mob.x-550-effect.pullSpeed*.1*pull*(powered?1.25:1))<1e-8);
      combat.update(effect.life);
      assert.deepEqual(hits,[effect.damageMultiplier*damage*(powered?1.4:1)]);
    }
  }
});

test('Nhất Kiếm Cách Thế đánh đúng người đã lướt qua sau nửa giây, không cấp né đòn',()=>{
  for (const charge of [0,.5,1]) {
    const hits=[];
    const targets=['crossed','late','p:peer'].map((key,i)=>({key,x:550,y:i===1?530:500,
      hit:amount=>hits.push([key,amount])}));
    const {cast,combat,controls,hero,casts}=setup({flyingSwordTargets:()=>targets});
    assert.ok(controls.beginRiftCharge());
    assert.ok(cast('rift-slash',charge));
    combat.update(.11);
    assert.equal(combat.dash.active,false);
    assert.ok(hero.x>550);
    targets[0].y=620;
    targets[1].y=500;
    controls.advanceCombat(.58);
    assert.ok(Math.abs(hero.x-500-riftRange(charge))<1e-6);
    assert.equal(casts[0].markedTargets.find(t=>t.key==='crossed').y,620);
    assert.deepEqual(hits,[]);
    controls.advanceCombat(.8);
    assert.deepEqual(hits,[['crossed',riftDamage(charge)]]);
  }
});

test('Lướt dừng trước tường ở mọi tốc độ khung hình và không đánh xuyên vật cản',()=>{
  for (const hz of [30,60,120]) {
    const mob={key:'other',x:616,y:500,radius:12,hit:()=>assert.fail('đánh xuyên tường')};
    const {cast,combat,hero}=setup({flyingSwordTargets:()=>[mob]},{canWalk:x=>x<611 || x>614});
    assert.ok(cast('rift-slash',1));
    for (let i=0;i<hz;i++) combat.update(1/hz);
    assert.ok(Math.abs(hero.x-610)<1e-6);
  }
});

test('Kiếm Dẫn Tinh Hà gom quái, tôn trọng địa hình và chỉ gây sát thương lên thủ lĩnh',()=>{
  const world={canWalk:x=>x<624 || x>632,chapterCamps:{'han-nha-thu':{x:600,y:500,spawns:[[557,500],[662,500]]}}};
  const hits=[];
  const boss={key:'boss',x:625,y:500,boss:true,pull:()=>assert.fail('hút thủ lĩnh'),hit:n=>hits.push(n)};
  const {cast,combat,hero,controls}=setup({flyingSwordTargets:()=>[
    boss,...camps.mobs.map(mob=>({key:mob.id,x:mob.x,y:mob.y,pull:p=>camps.pull(mob,p),hit:n=>hits.push(n)}))
  ]},world);
  const camps=createSnowCamps(world,hero);
  const [free,blocked]=camps.mobs;
  assert.ok(cast('star-vortex'));
  controls.advanceCombat(.45);
  assert.deepEqual([free.x,blocked.x],[557,662]);
  controls.advanceCombat(1.54);
  assert.equal(free.x,600);
  assert.ok(blocked.x>632 && blocked.x<=633);
  assert.deepEqual(hits,[]);
  combat.update(1);
  assert.deepEqual(hits,Array(3).fill(swordArts['star-vortex'].effect.damageMultiplier));
});

test('Hủy tụ lực, mất tiêu điểm hoặc hết hạn lệnh đệm đều trả tư thế và không tiêu hao',t=>{
  let now=0;
  t.mock.method(performance,'now',()=>now);
  const events=[];
  const {controls,combat,hero}=setup({beginRiftCharge:()=>events.push('begin'),cancelRiftCharge:()=>events.push('cancel')});
  const qi=hero.qi;
  for (const cancel of [controls.cancelRiftCharge,controls.clearInputs]) {
    assert.ok(controls.beginRiftCharge());
    assert.ok(combat.spiritCasterPose());
    cancel();
    assert.equal(combat.spiritCasterPose(),undefined);
  }
  assert.ok(controls.beginRiftCharge());
  assert.ok(controls.swordActions.queue('rift-slash',()=>false,.1));
  now=300;
  controls.swordActions.flush();
  assert.equal(combat.spiritCasterPose(),undefined);
  assert.equal(hero.qi,qi);
  assert.deepEqual(events,['begin','cancel','begin','cancel','begin','cancel']);
});

test('Lệnh không hợp lệ không tính hồi chiêu hay tiêu hao chân khí',()=>{
  const {controls,hero,casts}=setup({inSwordCastZone:()=>false});
  const casting=createSkillCasting(), qi=hero.qi;
  for (const skill of Object.values(swordArts)) {
    assert.equal(casting.castSkill(hero,skill,()=>controls.castSwordArt(skill.action)),false);
    assert.equal(casting.remaining(hero.player,skill.id),0);
  }
  assert.equal(hero.qi,qi);
  assert.deepEqual(casts,[]);
});

test('Hiệu ứng từ xa không dịch chuyển người chơi hay đánh cọc, phiên đồng bộ không lặp đòn',()=>{
  const post={x:600,y:500};
  let time=1000;
  const {combat,hero,cast,casts}=setup({arenaNow:()=>time},{trainingPosts:[post]});
  const remote={x:610,y:500,direction:1,a:21,origin:{x:500,y:500},charge:1,at:1000};
  for (const action of Object.keys(swordArts)) combat.syncSwordArt({...remote,action},false);
  assert.ok(combat.remoteCasterPose(21));
  time+=3500;
  combat.update(.02);
  assert.equal(combat.remoteCasterPose(21),undefined);
  assert.equal(post.hitCount,undefined);
  assert.equal(hero.x,500);
  assert.ok(cast('myriad-swords'));
  const echo={...casts[0],c:1,at:time};
  combat.syncSwordArt(echo,true);
  time+=2800;
  combat.update(.02);
  combat.syncSwordArt(echo,true);
  combat.update(.02);
  assert.equal(post.hitCount,5);
});

test('Xóa trận, gục hoặc ẩn tab không phát bù sát thương',()=>{
  for (const stop of ['clear','ko','pause']) {
    const post={x:600,y:500};
    const {combat,hero,cast}=setup({},{trainingPosts:[post]});
    assert.ok(cast('myriad-swords'));
    if (stop==='clear') combat.clearSpiritEffects();
    if (stop==='ko') hero.hp=0;
    if (stop==='pause') combat.advanceAmbient(4);
    combat.update(4);
    assert.equal(post.hitCount,undefined);
    assert.equal(combat.spiritCasterPose(),undefined);
  }
});

test('Dàn kiếm sau lưng đỡ 40% sát thương quái cho tới khi phóng hết',()=>{
  const {cast,combat}=setup();
  assert.equal(combat.absorbMonsterDamage(100,{attackerId:'wolf'}),100);
  assert.ok(cast('myriad-swords'));
  for (let i=0;i<100;i++) combat.update(.01);
  assert.equal(combat.absorbMonsterDamage(100,{attackerId:'wolf'}),60);
  for (let i=0;i<45;i++) combat.update(.01);
  assert.equal(combat.absorbMonsterDamage(100,{attackerId:'wolf'}),100);
});

test('Vòng Vạn Kiếm đi theo vị trí máy chủ báo, kiếm đã cắm ghi lại chỗ cũ',()=>{
  let live;
  const {cast,combat}=setup({announceSwordArt:entry=>{ live=entry; return 7; }});
  assert.ok(cast('myriad-swords'));
  for (let i=0;i<110;i++) combat.update(.01);
  combat.moveSwordArt({a:1,c:8,x:900,y:900},true);
  combat.update(.01);
  assert.equal(live.x,600);
  combat.moveSwordArt({a:1,c:7,x:630,y:510},true);
  for (let i=0;i<60;i++) combat.update(.01);
  assert.ok(Math.abs(live.x-630)<.5 && Math.abs(live.y-510)<.5);
  assert.deepEqual(live.spots[0],{x:600,y:500});
});
