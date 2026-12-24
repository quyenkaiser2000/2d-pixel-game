import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createServer} from 'node:http';
import {test} from 'node:test';
import {setTimeout as wait} from 'node:timers/promises';
import WebSocket from 'ws';
import {attachPresence} from '../scripts/presence.mjs';
import {pullPlayer,reconcilePull,resolveSwordArt} from '../scripts/sword-arts.mjs';
import {iceBoss} from '../src/maps/dong-bang-mach/boss-rules.js';
import {calculateHitDamage} from '../src/skills/combat-stats.js';
import {riftDamage,riftRange,swordArts} from '../src/skills/sword-arts.js';
import {swordGuardSkillId} from '../src/skills/sword-guard.js';

const stats={maxHp:5000,maxQi:120,maxStamina:100,attack:40,defense:5};
const damage=multiplier=>calculateHitDamage(multiplier,stats.attack,stats.defense);
// Võ kỹ Trúc Cơ đánh người chơi còn 80% uy lực.
const duel=multiplier=>damage(multiplier*.8);
const hits=peer=>peer.inbox.filter(event=>event.t==='hit');

// Keep network I/O and server ticks real, but advance the game clock at exact skill beats.
async function room(t,map='sa-mac',startY=600,firstStep=3000,profiles={}) {
  let now=Date.now();
  t.mock.method(Date,'now',()=>now);
  const dungeon=map==='dong-bang-mach';
  const server=createServer();
  const presence=attachPresence(server,req=>{
    const name=req.headers['x-test-account'];
    return {name,stats,accountId:name,play:dungeon?{}:undefined,
      learnedSkills:name==='caster'?Object.values(swordArts).map(skill=>skill.id):[swordGuardSkillId],...profiles[name]};
  },dungeon ? {
    play:async()=>({status:200}),
    dungeonRun:async name=>({id:name==='other'?'outside':'inside',enteredAt:now,expiresAt:now+60_000,
      position:{x:iceBoss.home.x-38,y:iceBoss.home.y}})
  } : undefined);
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(async()=>{await presence.close();server.close();});
  async function connect(name,x) {
    const ws=new WebSocket('ws://127.0.0.1:'+server.address().port+'/ws',{headers:{'X-Test-Account':name}});
    const inbox=[];
    ws.on('message',data=>inbox.push(JSON.parse(data)));
    await once(ws,'open');
    const send=event=>ws.send(JSON.stringify({m:map,...event}));
    const next=async match=>{
      const until=performance.now()+2500;
      while (performance.now()<until) {
        const index=inbox.findIndex(match);
        if (index>=0) return inbox.splice(index,1)[0];
        await wait(5);
      }
      assert.fail(name+' timed out waiting for '+match);
    };
    const move=(x,y=600,extra)=>send({t:'s',x,y,d:1,...extra});
    if (dungeon) {
      send({t:'map'});
      await next(event=>event.iceBoss);
      send({t:'s',q:1,d:1,move:[0,0]});
    } else move(x,startY);
    return {send,next,inbox,move,cast:(action,c,x,y=600,charge=0)=>send({t:'sword-art',action,c,x,y,charge})};
  }
  const [caster,target,other]=await Promise.all([connect('caster',500),connect('target',570),connect('other',575)]);
  const first=await caster.next(e=>e.t==='w' && e.p.length===(dungeon?1:2));
  const ids=Object.fromEntries(first.p.map(p=>[p.n,p.id]));
  async function step(ms) {
    now+=ms;
    const [snapshot]=await Promise.all([caster,target,other].map(peer=>peer.next(e=>e.t==='w' && e.at===now)));
    return snapshot;
  }
  await step(firstStep);
  return {caster,target,other,ids,step};
}

test('Vạn Kiếm kiểm tra kỹ năng, tầm, hồi chiêu và đỡ cả trận bằng một lần Hộ Thể',async t=>{
  const {caster,target,other,ids,step}=await room(t);
  const action='myriad-swords', {effect}=swordArts[action];
  other.send({t:'grc'});
  await caster.next(e=>e.t==='grd' && e.on);
  target.cast(action,1,570);
  caster.cast(action,2,500+effect.range+10);
  caster.cast('constructor',3,570);
  caster.cast(action,4,570);
  const event=await target.next(e=>e.t==='sword-art');
  assert.deepEqual([event.c,event.action,event.origin,event.direction],[4,action,{x:500,y:600},1]);
  await step(1080);
  assert.deepEqual(hits(caster).map(e=>e.v),[ids.target]);
  assert.equal(caster.inbox.filter(e=>e.t==='grd' && e.broke).length,1);
  await step(800);
  assert.deepEqual(hits(caster).map(e=>e.dmg),Array(4).fill(damage(effect.waveMultiplier)));
  await step(600);
  const final=hits(caster).at(-1);
  assert.deepEqual([final.s,final.b,final.dmg],[action,'x',damage(effect.damageMultiplier)]);
  await step(500);
  caster.cast(action,5,570);
  await step(100);
  assert.equal(target.inbox.some(e=>e.t==='sword-art'),false);
  assert.deepEqual(hits(caster).map(e=>e.v),Array(5).fill(ids.target));
});

test('Cách Thế chỉ đánh dấu khi lướt và chém trễ cả khi nạn nhân rời đường kiếm',async t=>{
  const {caster,target,other,ids,step}=await room(t);
  const action='rift-slash';
  other.move(570,645);
  caster.cast(action,1,696,600,1);
  caster.send({t:'sword-art',action,phase:'begin'});
  await step(1);
  await step(600);
  caster.cast(action,2,696,600,1);
  const event=await target.next(e=>e.t==='sword-art');
  assert.equal(event.c,2);
  assert.ok(event.charge>=.5 && event.charge<.502);
  assert.ok(Math.abs(event.x-500-riftRange(event.charge))<.01);
  await step(195);
  target.move(570,690);
  other.move(570,600);
  await step(499);
  assert.equal(hits(caster).length,0);
  await step(1);
  assert.deepEqual(hits(caster).map(e=>[e.v,e.y,e.dmg]),[[ids.target,690,damage(riftDamage(event.charge))]]);
});

test('Tinh Hà báo trước khi hút người chơi, không kéo qua hộ thể và chỉ nổ trong vùng',async t=>{
  const {caster,target,other,ids,step}=await room(t);
  const action='star-vortex', {effect}=swordArts[action];
  other.send({t:'grc'});
  await caster.next(e=>e.t==='grd' && e.on);
  caster.cast(action,1,515);
  await target.next(e=>e.t==='sword-art');
  await step(460);
  assert.equal(target.inbox.some(e=>e.t==='sword-pull'),false);
  const world=await step(500);
  const pull=await target.next(e=>e.t==='sword-pull');
  assert.ok(Math.abs(pull.dx+effect.pvpPullSpeed/2)<.001);
  assert.equal(world.p.find(p=>p.id===ids.other).x,575);
  assert.equal(hits(caster).length,0);
  await step(1040);
  assert.deepEqual(hits(caster).map(e=>[e.v,e.dmg]),[[ids.target,damage(effect.damageMultiplier)]]);
});

test('Tinh Hà không kéo boss, gây sát thương đúng phòng và không đánh đồng đội trong bí cảnh',async t=>{
  const {caster,target,other,step}=await room(t,'dong-bang-mach');
  caster.cast('star-vortex',1,iceBoss.home.x+42,iceBoss.home.y);
  await target.next(e=>e.t==='sword-art');
  const during=await step(900);
  assert.equal(during.iceBoss.x,iceBoss.home.x);
  const final=await step(1100);
  assert.ok(final.iceBoss.hp<iceBoss.maxHp);
  assert.equal(other.inbox.some(e=>e.t==='sword-art' || e.iceBoss?.hp<iceBoss.maxHp),false);
  assert.equal(hits(caster).length,0);
});

test('Tinh Hà hút và đánh quái vùng nhưng bỏ qua người còn được bảo vệ khi vào bản đồ',async t=>{
  const {caster,target,step}=await room(t,'sa-mac',1040,1);
  caster.cast('star-vortex',1,555,1040);
  await target.next(e=>e.t==='sword-art');
  const hunt=world=>world.hunts.find(mob=>mob.id==='sa-giap-hat:2');
  const during=await step(960);
  assert.ok(hunt(during).x>530);
  const final=await step(1040);
  assert.ok(hunt(final).hp<hunt(final).maxHp);
  assert.equal(target.inbox.some(e=>e.t==='sword-pull' || e.t==='hit'),false);
});

test('Đường lướt và lực hút dừng ở vật cản, mẫu đi bộ cũ vẫn giữ độ dịch chuyển',()=>{
  const canWalk=(x,y)=>x<60 && y===10;
  const input={action:'rift-slash',c:1,x:180,y:10,charge:1};
  const dash=resolveSwordArt(input,{x:10,y:10},0,1200,canWalk);
  assert.equal(dash.x,59);
  const victim={state:{x:55,y:10},trail:[]};
  const pull=pullPlayer({x:95,y:10},victim,.5,canWalk,100);
  assert.ok(victim.state.x<60);
  const stale={x:54,y:10};
  reconcilePull(victim,stale,140);
  assert.equal(stale.x,54+pull.dx);
  const acknowledged={x:58,y:10,pull:pull.q};
  reconcilePull(victim,acknowledged,180);
  assert.equal(acknowledged.x,58);
});

function disciple(dao,learnedSkills,passives=[]) {
  return {learnedSkills,cultivationPoints:11,sword:{dao,passives,
    mastery:{'ngu-kiem-phi-hong':60,'kiem-khi-ho-the':60,'tang-phong-bo':60}}};
}
const daoEvent=(action,x=570,rest={})=>({t:'dao',action,c:1,x,y:600,...rest});

test('Truy Tinh xác minh mục tiêu, chiêu đã học và hồi chiêu. Gương chỉ phản một phi kiếm',async t=>{
  const skill='truy-tinh-kiem',mirror='thuy-kinh-hoi-phong';
  const {caster,target,other,ids,step}=await room(t,'sa-mac',600,3000,{
    caster:disciple('khi',[skill,'kinh-hong-nhat-thuan'],['kiem-hai-vo-bien']),
    target:disciple('cuong',[mirror])
  });
  target.send(daoEvent(mirror));
  await caster.next(e=>e.action===mirror);
  caster.send(daoEvent('constructor'));
  caster.send(daoEvent('tam-tai-phi-kiem'));
  caster.send(daoEvent('kinh-hong-nhat-thuan',570,{targetId:ids.target}));
  caster.send(daoEvent(skill,570,{targetId:'no-such-actor'}));
  caster.send(daoEvent(skill,570,{targetId:ids.target,c:5,damage:9999,form:'focus',scale:7}));
  const cast=await other.next(e=>e.t==='dao');
  assert.equal(cast.action,mirror);
  const accepted=await other.next(e=>e.t==='dao');
  assert.deepEqual([accepted.action,accepted.c,accepted.targetId,accepted.scale,accepted.form],[skill,5,ids.target,1.15,null]);
  await step(179);
  assert.equal(hits(caster).length,0);
  await step(1);
  assert.deepEqual(hits(caster).map(e=>[e.s,e.dmg]),[[skill,0],['dao-reflect',damage(.65)]]);
  await target.next(e=>e.t==='dao-status' && e.reflect===damage(.65) && e.stacks===3 && !e.defense);
  await step(860);
  assert.deepEqual(hits(caster).map(e=>e.dmg),[0,damage(.65),damage(.65),damage(.65)]);
  assert.equal(other.inbox.filter(e=>e.action==='dao-hit').length,3);
  caster.send(daoEvent(skill,570,{targetId:ids.target,c:6}));
  await step(1000);
  assert.equal(other.inbox.some(e=>e.t==='dao' && e.action===skill),false);
  assert.equal(caster.inbox.filter(e=>e.t==='sword-practice' && e.skill===skill).length,1);
});

test('Bàn Thạch có thể nhả sớm, chỉ giảm và phản đòn trong thời gian giữ',async t=>{
  const skill='luu-tinh-kiem',guard='ban-thach-kiem-the';
  const {caster,target,ids,step}=await room(t,'sa-mac',600,3000,{
    caster:disciple('anh',[skill]),target:disciple('cuong',[guard])
  });
  target.send(daoEvent(guard));
  await caster.next(e=>e.action===guard);
  caster.send(daoEvent(skill));
  await target.next(e=>e.action===skill);
  await step(110);
  target.send(daoEvent(guard,570,{phase:'release'}));
  await caster.next(e=>e.action===guard && e.phase==='release');
  await step(270);
  assert.deepEqual(target.inbox.filter(e=>e.action==='dao-hit' && e.skill===skill && e.targetId===ids.target)
    .map(e=>e.index),[0,1,2]);
  const raw=damage(.9),reduction=Math.round(raw*.4);
  assert.deepEqual(hits(caster).filter(e=>e.v===ids.target).map(e=>e.dmg),[raw-reduction,raw,raw]);
  assert.deepEqual(hits(caster).filter(e=>e.s==='dao-reflect').map(e=>e.dmg),[Math.floor(reduction/2)]);
});

test('Phong Lôi đi ba bước thật. Kinh Hồng tiêu Ảnh Ấn trên đúng đối thủ, không nhận sát thương từ gói tin',async t=>{
  const move='phong-loi-bo-kiem',finish='kinh-hong-nhat-thuan';
  const {caster,other,ids,step}=await room(t,'sa-mac',600,3000,{caster:disciple('anh',[move,finish])});
  caster.send(daoEvent(move,668));
  await other.next(e=>e.action===move);
  caster.move(668); // prediction must not double the distance
  await step(470);
  const steps=other.inbox.filter(e=>e.action==='dao-step');
  assert.deepEqual(steps.map(e=>e.x),[556,612,668]);
  assert.deepEqual(caster.inbox.filter(e=>e.move).map(e=>e.move.x),[556,612,668]);
  const marks=(await caster.next(e=>e.t==='dao-status' && e.marks.some(m=>m.id===ids.target))).marks;
  caster.send(daoEvent(finish,570,{targetId:ids.target,multiplier:9999}));
  await other.next(e=>e.action===finish);
  await step(140);
  assert.equal(other.inbox.filter(e=>e.action==='dao-hit' && e.skill===finish && e.targetId===ids.target).length,1);
  const struck=hits(caster).find(e=>e.s===finish);
  const count=marks.find(e=>e.id===ids.target).count;
  assert.equal(struck.v,ids.target);
  assert.equal(struck.critical,true);
  assert.equal(struck.dmg,damage(3.8*(1+.1*count)*1.5));
  assert.ok(caster.inbox.filter(e=>e.t==='dao-status').at(-1).marks.every(m=>m.id!==ids.target));
});

test('Tam Tài đánh boss đúng nhịp trong phòng, không đánh người cùng đội hoặc phát hiệu ứng lọt phòng',async t=>{
  const skill='tam-tai-phi-kiem';
  const {caster,target,other,step}=await room(t,'dong-bang-mach',600,3000,{caster:disciple('khi',[skill])});
  caster.send(daoEvent(skill,iceBoss.home.x,{y:iceBoss.home.y}));
  await target.next(e=>e.action===skill);
  assert.equal((await step(179)).iceBoss.hp,iceBoss.maxHp);
  assert.ok((await step(1)).iceBoss.hp<iceBoss.maxHp);
  await target.next(e=>e.action==='dao-hit' && e.targetId===iceBoss.id && e.index===0);
  await caster.next(e=>e.t==='dao-status' && e.stacks===1);
  await caster.next(e=>e.t==='sword-practice' && e.skill===skill && e.points===3);
  assert.equal(other.inbox.some(e=>e.t==='dao' || e.iceBoss?.hp<iceBoss.maxHp),false);
  assert.equal(hits(caster).length,0);
});

test('Đỡ đúng lúc bằng Hộ Thể cũ nạp ba tầng cho Trấn Kiếm. Một lần tung chiêu tiêu đúng một lần',async t=>{
  const skill='kim-cuong-tran-kiem';
  const {caster,target,ids,step}=await room(t,'sa-mac',600,3000,{
    caster:disciple('anh',['luu-tinh-kiem']),target:disciple('cuong',[skill,swordGuardSkillId])
  });
  target.send({t:'grc'});
  await caster.next(e=>e.t==='grd' && e.on);
  caster.send(daoEvent('luu-tinh-kiem'));
  await target.next(e=>e.action==='luu-tinh-kiem');
  await step(380);
  assert.equal(hits(caster).some(e=>e.v===ids.target),false);
  await target.next(e=>e.t==='dao-status' && e.stacks===3);
  target.send(daoEvent(skill));
  await caster.next(e=>e.action===skill);
  await step(450);
  assert.ok(caster.inbox.some(e=>e.action==='dao-hit' && e.skill===skill));
  assert.deepEqual(hits(caster).filter(e=>e.s===skill).map(e=>e.dmg),[damage(3.2*1.3),damage(3.2*1.3)]);
  assert.equal(target.inbox.filter(e=>e.t==='dao-status').at(-1).stacks,0);
});

test('Kiếm Khí dùng chung các chiêu cũ và mới, đủ năm tầng tạo đúng một mưa kiếm không tự tích lại',async t=>{
  const wave='thien-ha-dao-quyen', chase='truy-tinh-kiem', orbit='tam-tai-phi-kiem';
  const {caster,target,ids,step}=await room(t,'sa-mac',600,3000,{
    caster:disciple('khi',[wave,'van-kiem-quy-tong',chase,orbit],['van-kiem-dong-nguyen','khi-quan-truong-hong'])
  });
  caster.send(daoEvent(wave,710));
  await target.next(e=>e.action===wave);
  await step(5000);
  const stacks=()=>caster.inbox.filter(e=>e.t==='dao-status').at(-1).stacks;
  assert.equal(stacks(),2);
  assert.equal(target.inbox.filter(e=>e.t==='sword-pull').length,10);
  caster.cast('myriad-swords',2,650);
  await target.next(e=>e.action==='myriad-swords');
  await step(3000);
  assert.equal(stacks(),4);
  caster.send(daoEvent(chase,650,{targetId:ids.target}));
  await target.next(e=>e.action===chase);
  await step(1100);
  assert.equal(stacks(),5);
  caster.send(daoEvent(orbit,500));
  await target.next(e=>e.action===orbit);
  await step(180);
  const rain=await caster.next(e=>e.t==='dao-status' && e.rain);
  assert.equal(rain.refundQi,7);
  assert.equal(rain.stacks,0);
  const count=hits(caster).length;
  await step(179);
  assert.equal(hits(caster).length,count);
  await step(1);
  assert.deepEqual(hits(caster).slice(count).map(e=>e.dmg),[damage(1),damage(1)]);
  assert.equal(target.inbox.filter(e=>e.action==='dao-rain').length,1);
  assert.equal(caster.inbox.filter(e=>e.t==='sword-practice' && e.skill===orbit && e.points>0).length,1);
});

const foundationArts={split:'kiem-quang-phan-hoa',bound:'ban-menh-phi-kiem',formation:'chu-thien-kiem-tran',
  aegis:'kiem-cuong-bat-hoai',cleave:'nhat-kiem-khai-thien'};

test('Chu Thiên Kiếm Trận: máy chủ chặn điểm đặt quá tầm, kéo nhẹ người chơi, chín nhịp trong trận',async t=>{
  const {formation}=foundationArts;
  const {caster,target,ids,step}=await room(t,'sa-mac',600,3000,{caster:disciple(null,[formation])});
  caster.send(daoEvent(formation,760));
  caster.send(daoEvent(formation,540,{c:2}));
  const cast=await target.next(e=>e.t==='dao');
  assert.deepEqual([cast.c,cast.action,cast.x,cast.y],[2,formation,540,600]);
  await step(500);
  const pull=await target.next(e=>e.t==='sword-pull');
  assert.ok(pull.dx<0 && pull.dx>=-12.001,'kéo về phía tâm, tối đa 12');
  assert.deepEqual(hits(caster).filter(e=>e.v===ids.target).map(e=>e.dmg),[duel(.8)]);
  await step(3900);
  const mine=hits(caster).filter(e=>e.v===ids.target).map(e=>e.dmg);
  assert.deepEqual(mine,[...Array(8).fill(duel(.8)),duel(2.5)]);
});

test('Kiếm Cương Bất Hoại: khiên đỡ hộ người chơi, phản đòn về kẻ đánh, vỡ thì cả phòng thấy',async t=>{
  const {aegis,cleave}=foundationArts;
  const {caster,target,other,ids,step}=await room(t,'sa-mac',600,3000,{
    caster:disciple('anh',[cleave,'luu-tinh-kiem']),target:{...disciple(null,[aegis]),stats:{...stats,maxHp:1000}}
  });
  target.send(daoEvent(aegis));
  await caster.next(e=>e.action===aegis);
  caster.send(daoEvent('luu-tinh-kiem'));
  await target.next(e=>e.action==='luu-tinh-kiem');
  await step(110);
  const blow=damage(.9);
  assert.deepEqual(hits(caster).filter(e=>e.v===ids.target).map(e=>e.dmg),[0]);
  assert.deepEqual(hits(caster).filter(e=>e.s==='dao-reflect').map(e=>e.dmg),[Math.floor(blow*.3)]);
  await step(400);
  assert.equal(other.inbox.some(e=>e.action===aegis && e.phase==='release'),false);
  caster.send(daoEvent(cleave));
  await target.next(e=>e.action===cleave);
  await step(969);
  assert.equal(hits(caster).some(e=>e.s===cleave),false);
  await step(1);
  const big=hits(caster).find(e=>e.s===cleave && e.v===ids.target);
  assert.equal(big.dmg,duel(13)-(200-3*blow));
  await other.next(e=>e.action===aegis && e.phase==='release' && e.a===ids.target);
  await target.next(e=>e.t==='dao-status' && !e.defense);
});

test('Phân Hóa và Bản Mệnh qua máy chủ: chưa học thì không ra chiêu, mỗi người trúng đúng số nhát',async t=>{
  const {split,bound}=foundationArts;
  const {caster,target,other,ids,step}=await room(t,'sa-mac',600,3000,{caster:disciple(null,[split,bound]),target:disciple(null,[])});
  target.send(daoEvent(split));
  caster.send(daoEvent(split));
  const cast=await other.next(e=>e.t==='dao');
  assert.notEqual(cast.a,ids.target);
  await step(760);
  const to=name=>hits(caster).filter(e=>e.v===ids[name]).map(e=>e.dmg);
  assert.deepEqual(to('target'),[duel(2.2),duel(1.3),duel(1.3)]);
  assert.deepEqual(to('other'),[duel(1.3),duel(1.3)]);
  assert.deepEqual(other.inbox.filter(e=>e.action==='dao-hit' && e.skill===split).map(e=>e.index),[0,1,2,3,4]);
  caster.inbox.length=0;
  caster.send(daoEvent(bound));
  await target.next(e=>e.action===bound);
  await step(2400);
  assert.deepEqual(hits(caster).map(e=>[e.v,e.dmg]),Array(3).fill([ids.target,duel(.55)]));
});
