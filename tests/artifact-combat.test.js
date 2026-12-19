import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {once} from 'node:events';
import WebSocket from 'ws';
import {artifactActivate,artifactGuard,artifactHit,artifactSkill,artifactStatus,syncArtifactState} from '../src/skills/artifact-combat.js';
import {activateCombatArtifact} from '../scripts/artifact-combat.mjs';
import {artifacts} from '../src/characters/artifact-catalog.js';
import {calculateHitDamage} from '../src/skills/combat-stats.js';
import {techniques} from '../src/skills/sword-combo.js';
import {createRegionalHunts} from '../scripts/regional-hunts.mjs';
import {createSharedWolf} from '../scripts/pve-wolf.mjs';
import {chapterCamps} from '../src/maps/snow-camp-layout.js';
import {attachPresence} from '../scripts/presence.mjs';

const stats={maxHp:1000,maxQi:60,maxStamina:100,attack:100,defense:0};
const foe={hp:900,maxHp:1000,defense:0};

function battle(id,level=5) {
  const state={}, health={hp:300}, pair=[id,level];
  return {health,state,
    cast:now=>artifactActivate(state,pair,now,health,stats),
    hit:(now,enemy=foe,raw=100,pvp=false)=>artifactHit(state,pair,now,health,stats,enemy,raw,pvp),
    guard:(now,raw)=>artifactGuard(state,pair,now,health,stats,raw)};
}
// Bấm ô 9: chiêu tự thân phát ngay, chiêu sát thương nạp vào đòn trúng kế tiếp.
function fire(fight,now) {
  const result=fight.cast(now);
  if (result.cast) return result.cast;
  assert.equal(result.status,'armed');
  return fight.hit(now).cast;
}

test('Mỗi pháp bảo có chiêu riêng, mạnh lên và hồi nhanh hơn theo tầng',()=>{
  const names=new Set(), passives=new Set();
  for (const {id} of artifacts) {
    let previous, strength=0;
    for (let level=1;level<=5;level++) {
      const skill=artifactSkill(id,level);
      names.add(skill.name);
      passives.add(skill.passive);
      assert.ok(skill.description && skill.passiveDescription);
      if (previous) assert.ok(skill.cooldown<previous);
      const fight=battle(id,level), {hit,state}=fight;
      assert.equal(hit(100,foe,0).cast,undefined);
      // Không tự phát động khi chưa bấm ô 9.
      assert.equal(hit(200).cast,undefined);
      const cast=fire(fight,300);
      const value=cast.extra+cast.heal+cast.shield;
      assert.ok(value>strength);
      strength=value;
      assert.equal(artifactStatus(state,300)[0],skill.cooldown*1000);
      assert.equal(hit(300).cast,undefined);
      assert.equal(fight.cast(300).status,'cooldown');
      assert.equal(fight.cast(state.readyAt-1).status,'cooldown');
      assert.equal(fire(fight,state.readyAt).id,id);
      previous=skill.cooldown;
    }
  }
  assert.equal(names.size,6);
  assert.equal(passives.size,6);
});

test('Chiêu sát thương chỉ nạp khi bấm, hết 5 giây không trúng thì tan mà không tốn hồi chiêu',()=>{
  const fight=battle('loi-an');
  assert.equal(artifactSkill('loi-an',5).instant,false);
  assert.equal(artifactSkill('thanh-lien',5).instant,true);
  assert.deepEqual(fight.cast(0),{status:'armed'});
  assert.equal(artifactStatus(fight.state,1000)[2],4000);
  assert.equal(fight.cast(1000).status,'armed');
  assert.equal(fight.hit(5000).cast,undefined);
  assert.equal(fight.state.readyAt,undefined);
  assert.equal(artifactStatus(fight.state,5000),undefined);
  assert.equal(fight.cast(5001).status,'armed');
  assert.equal(fight.hit(5002).cast.id,'loi-an');
  // Đổi pháp bảo bỏ lượt đã nạp.
  const swap=battle('xich-ho-lo');
  swap.cast(0);
  syncArtifactState(swap.state,['bang-kinh',5]);
  assert.equal(swap.state.armedUntil,0);
  assert.equal(artifactActivate({}, ['nhat-nguyet',5],0,{hp:0},stats).status,'down');
  assert.equal(artifactActivate({}, undefined,0,{hp:10},stats).status,'none');
});

test('Liên đài hồi theo lần trúng, không hồi sinh hoặc vượt trần máu',()=>{
  const fight=battle('thanh-lien'), {hit,health}=fight;
  assert.equal(fight.cast(0).cast.heal,110);
  hit(10);hit(20);hit(30);
  assert.equal(hit(40).heal,30);
  health.hp=998;
  assert.equal(fight.cast(20000).cast.heal,2);
  health.hp=0;
  assert.equal(fight.cast(40000).status,'down');
  assert.equal(hit(40000).cast,undefined);
  assert.equal(health.hp,0);
});

test('Khiên tiêu hao sau nội tại, tự hết hạn và mất khi tháo. Đổi món giữ hồi chiêu',()=>{
  const fight=battle('huyen-chung'), {state,health,guard}=fight;
  assert.equal(guard(0,100),91);
  assert.equal(fight.cast(1000).cast.shield,210);
  assert.equal(guard(1100,100),0);
  assert.equal(artifactStatus(state,1100)[1],119);
  assert.equal(guard(1200,200),63);
  fight.cast(15000);
  assert.equal(guard(20000,100),91);
  fight.cast(30000);
  syncArtifactState(state,null);
  assert.equal(state.shield,0);
  const swapped=artifactHit(state,['loi-an',5],30001,health,stats,foe,100);
  assert.equal(swapped.cast,undefined);
  assert.equal(state.hits,1);
  assert.equal(swapped.damage,100);
  assert.equal(artifactActivate(state,['loi-an',5],30002,health,stats).status,'cooldown');
});

test('Hỏa long cường hóa đúng ba lần, tàn hỏa chỉ cộng dưới 40% máu',()=>{
  const fight=battle('xich-ho-lo'), {hit}=fight;
  fight.cast(0);
  assert.equal(hit(0).damage,255);
  for(const ms of [100,200,300]) assert.equal(hit(ms).damage,140);
  assert.equal(hit(400,{...foe,hp:400}).damage,100);
  assert.equal(hit(500,{...foe,hp:399}).damage,117);
  hit(30000);
  assert.equal(hit(35000).damage,100);
});

test('Hàn Ngọc, Dẫn Lôi và song luân có điều kiện kích hoạt độc lập',()=>{
  const ice=battle('bang-kinh');
  assert.equal(ice.guard(0,100),80);
  ice.health.hp=500;
  assert.equal(ice.guard(0,100),100);
  ice.cast(10);
  assert.equal(ice.hit(10).cast.shield,160);
  const thunder=battle('loi-an');
  thunder.cast(0);
  assert.equal(thunder.hit(0).damage,390);
  assert.equal(thunder.hit(1).damage,100);
  assert.equal(thunder.hit(2).damage,145);
  const sun=battle('nhat-nguyet');
  sun.cast(0);
  assert.equal(sun.hit(0).damage,452);
  assert.equal(sun.hit(100).heal,11);
  assert.equal(sun.hit(200).damage,122);
  assert.equal(sun.hit(300,{...foe,hp:20}).heal,2);
  sun.hit(400);
  const blocked=sun.hit(500,{...foe,mitigate:()=>0},100,true);
  assert.equal(blocked.damage,0);
  assert.equal(blocked.heal,0);
  const pvp=battle('loi-an');
  pvp.cast(0);
  assert.equal(pvp.hit(0,{...foe,defense:40},100,true).damage,173);
});

test('Pháp bảo chỉ phát động khi bấm, dùng chung hồi chiêu cho Tuyết Lang và quái khu vực',()=>{
  const events=[];
  const [x,y]=chapterCamps['han-nha-thu'].spawns[0];
  const player={stats,accountId:7,map:'rung-tuyet',health:{hp:300,deadUntil:0},
    artifact:['thanh-lien',1],state:{x:x+5,y,d:1},onArtifactCast:(_p,_enemy,cast)=>events.push(cast)};
  const hunts=createRegionalHunts(new Map([['rung-tuyet',()=>true]]),{notify(){},hitPlayer(){}});
  const hunt=hunts.nearby(player.map,player.state).find(e=>e.key==='han-nha-thu:1');
  const now=Date.now();
  assert.equal(hunt.hit(player,.1,now,{from:{x:-500,y:-500}}),false);
  assert.ok(hunt.hit(player,.1,now));
  assert.equal(events.length,0);
  assert.equal(player.health.hp,300);
  assert.equal(activateCombatArtifact(player,now).status,'cast');
  assert.equal(events.length,1);
  assert.equal(player.health.hp,370);
  player.state={x:855,y:172,d:1};
  const wolf=createSharedWolf({hurt(){},onCombat(){},defeated(){}},()=>true);
  wolf.forPlayer(player).target().hitDirect(.1);
  assert.equal(events.length,1);
  assert.equal(player.health.artifactState.hits,2);
  assert.equal(activateCombatArtifact(player,now+1).status,'cooldown');
  assert.equal(wolf.snapshot(now).hp<78,true);
});

test('PvP chỉ truyền chiêu do máy chủ xác nhận, giảm 50% hiệu lực và giữ hồi chiêu sau đổi đồ',async t=>{
  const clock=Date.now.bind(Date);
  let offset=0;
  t.mock.method(Date,'now',()=>clock()+offset);
  const map='lien-vu', y=970;
  const server=createServer();
  const game=attachPresence(server,req=>{
    const name=req.headers['x-name'],first=name==='caster';
    return {accountId:first?8:9,name,stats,location:{map,x:first?1000:1040,y},artifact:first?['loi-an',5]:null};
  },undefined,{strictTravel:true});
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const open=name=>{
    const socket=new WebSocket('ws://127.0.0.1:'+server.address().port+'/ws',{headers:{'x-name':name}});
    const messages=[];
    socket.on('message',raw=>messages.push(JSON.parse(raw)));
    return {socket,messages,send:message=>socket.send(JSON.stringify({...message,m:map})),
      async next(match) {
        const signal=AbortSignal.timeout(5000);
        while(!messages.some(match)) await once(socket,'message',{signal});
        return messages.splice(messages.findIndex(match),1)[0];
      }};
  };
  const a=open('caster'), b=open('other');
  t.after(async()=>{
    a.socket.terminate();b.socket.terminate();
    await game.close();
    await new Promise(resolve=>server.close(resolve));
  });
  await Promise.all([once(a.socket,'open'),once(b.socket,'open')]);
  for(const c of [a,b]) c.send({t:'map'});
  const other=await b.next(e=>e.t==='w' && e.p.length===1);
  const swing=()=>{
    a.send({t:'s',x:1000,y,d:1,f:[0,1,techniques[0].strike],artifact:['nhat-nguyet',5]});
    a.send({t:'hit',v:other.me.id,i:0});
  };
  offset+=3200;
  // Máy khách không chọn được pháp bảo hay tầng, chỉ xin vận ô 9.
  a.send({t:'artifact-skill',id:'thanh-lien',level:5});
  a.send({t:'artifact-cast',id:'thanh-lien',level:5});
  assert.equal((await a.next(e=>e.t==='artifact-cast')).status,'armed');
  swing();
  const fx=await b.next(e=>e.t==='artifact-skill');
  assert.equal(fx.id,'loi-an');
  assert.equal(fx.level,5);
  assert.deepEqual(await a.next(e=>e.t==='artifact-skill'),fx);
  const raw=calculateHitDamage(techniques[0].damageMultiplier,100,0);
  assert.equal((await b.next(e=>e.t==='hit')).dmg,raw+145);
  const frame=await a.next(e=>e.me?.artifactStatus);
  assert.ok(frame.me.artifactStatus[0]>0);
  game.updateStats('caster',{stats,artifact:['xich-ho-lo',1]});
  offset+=600;
  a.send({t:'artifact-cast'});
  assert.equal((await a.next(e=>e.t==='artifact-cast')).status,'cooldown');
  swing();
  assert.equal((await b.next(e=>e.t==='hit')).dmg,raw);
  assert.ok(!b.messages.some(e=>e.t==='artifact-skill'));
});
