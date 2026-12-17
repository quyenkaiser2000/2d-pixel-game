import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {once} from 'node:events';
import WebSocket from 'ws';
import {artifactGuard,artifactHit,artifactSkill,artifactStatus,syncArtifactState} from '../src/skills/artifact-combat.js';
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
    hit:(now,enemy=foe,raw=100,pvp=false)=>artifactHit(state,pair,now,health,stats,enemy,raw,pvp),
    guard:(now,raw)=>artifactGuard(state,pair,now,health,stats,raw)};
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
      const {hit,state}=battle(id,level);
      assert.equal(hit(100,foe,0).cast,undefined);
      const {cast}=hit(300);
      const value=cast.extra+cast.heal+cast.shield;
      assert.ok(value>strength);
      strength=value;
      assert.equal(artifactStatus(state,300)[0],skill.cooldown*1000);
      assert.equal(hit(300).cast,undefined);
      assert.equal(hit(state.readyAt-1).cast,undefined);
      assert.equal(hit(state.readyAt).cast.id,id);
      previous=skill.cooldown;
    }
  }
  assert.equal(names.size,6);
  assert.equal(passives.size,6);
});

test('Liên đài hồi theo lần trúng, không hồi sinh hoặc vượt trần máu',()=>{
  const {hit,health}=battle('thanh-lien');
  assert.equal(hit(0).heal,110);
  hit(10);hit(20);
  assert.equal(hit(30).heal,30);
  health.hp=998;
  assert.equal(hit(20000).heal,2);
  health.hp=0;
  assert.equal(hit(40000).cast,undefined);
  assert.equal(health.hp,0);
});

test('Khiên tiêu hao sau nội tại, tự hết hạn và mất khi tháo. Đổi món giữ hồi chiêu',()=>{
  const {hit,state,health,guard}=battle('huyen-chung');
  assert.equal(guard(0,100),91);
  assert.equal(hit(1000).cast.shield,210);
  assert.equal(guard(1100,100),0);
  assert.equal(artifactStatus(state,1100)[1],119);
  assert.equal(guard(1200,200),63);
  hit(15000);
  assert.equal(guard(20000,100),91);
  hit(30000);
  syncArtifactState(state,null);
  assert.equal(state.shield,0);
  const swapped=artifactHit(state,['loi-an',5],30001,health,stats,foe,100);
  assert.equal(swapped.cast,undefined);
  assert.equal(state.hits,1);
  assert.equal(swapped.damage,100);
});

test('Hỏa long cường hóa đúng ba lần, tàn hỏa chỉ cộng dưới 40% máu',()=>{
  const {hit}=battle('xich-ho-lo');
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
  assert.equal(ice.hit(10).cast.shield,160);
  const thunder=battle('loi-an');
  assert.equal(thunder.hit(0).damage,390);
  assert.equal(thunder.hit(1).damage,100);
  assert.equal(thunder.hit(2).damage,145);
  const sun=battle('nhat-nguyet');
  assert.equal(sun.hit(0).damage,452);
  assert.equal(sun.hit(100).heal,11);
  assert.equal(sun.hit(200).damage,122);
  assert.equal(sun.hit(300,{...foe,hp:20}).heal,2);
  sun.hit(400);
  const blocked=sun.hit(500,{...foe,mitigate:()=>0},100,true);
  assert.equal(blocked.damage,0);
  assert.equal(blocked.heal,0);
  assert.equal(battle('loi-an').hit(0,{...foe,defense:40},100,true).damage,173);
});

test('Pháp bảo chỉ phát động trên đòn hợp lệ, dùng chung hồi chiêu cho Tuyết Lang và quái khu vực',()=>{
  const events=[];
  const [x,y]=chapterCamps['han-nha-thu'].spawns[0];
  const player={stats,accountId:7,map:'rung-tuyet',health:{hp:300,deadUntil:0},
    artifact:['thanh-lien',1],state:{x:x+5,y,d:1},onArtifactCast:(_p,_enemy,cast)=>events.push(cast)};
  const hunts=createRegionalHunts(new Map([['rung-tuyet',()=>true]]),{notify(){},hitPlayer(){}});
  const hunt=hunts.nearby(player.map,player.state).find(e=>e.key==='han-nha-thu:1');
  const now=Date.now();
  assert.equal(hunt.hit(player,.1,now,{from:{x:-500,y:-500}}),false);
  assert.equal(events.length,0);
  assert.ok(hunt.hit(player,.1,now));
  assert.equal(player.health.hp,370);
  player.state={x:855,y:172,d:1};
  const wolf=createSharedWolf({hurt(){},onCombat(){},defeated(){}},()=>true);
  wolf.forPlayer(player).target().hitDirect(.1);
  assert.equal(events.length,1);
  assert.equal(player.health.artifactState.hits,2);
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
  a.send({t:'artifact-skill',id:'thanh-lien',level:5});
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
  swing();
  assert.equal((await b.next(e=>e.t==='hit')).dmg,raw);
  assert.ok(!b.messages.some(e=>e.t==='artifact-skill'));
});
