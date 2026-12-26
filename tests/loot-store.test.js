import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {openAccountStore} from '../scripts/account-store.mjs';
import {restorePlayer,snapshotPlayer} from '../src/characters/player-save.js';
import {bagCapacity,newItemInstanceId,forgeRecipes} from '../src/characters/equipment.js';
import {lootExchanges,lootSources} from '../src/characters/loot-catalog.js';
import {activeHuntLooks,huntLookById,huntLookKey} from '../src/characters/hunt-cosmetics.js';
import {harvestSites,tideExchange} from '../src/maps/harvest-sites.js';
import {canCrossIce,zoneAt} from '../src/maps/dong-bang-mach/layout.js';
import {craneFeedPlan,craneFood,craneProfile,craneSites,craneAptitude,craneJourney,
  craneXpThresholds,mountSlotCount,petEra,restoreCraneRoster} from '../src/characters/crane.js';
import {deerFood,deerJourney,deerProfile,restoreDeerRoster} from '../src/characters/deer.js';
import {tigerFood,tigerJourney,tigerProfile,restoreTigerRoster} from '../src/characters/tiger.js';
import {guardProgress} from '../scripts/progress-guard.mjs';
import {rankings} from '../scripts/realm-ranking.mjs';
import {domainRank} from '../src/skills/tuyet-hoc.js';
import {swordStudyOrder} from '../src/skills/sword-study.js';

async function fixture(t) {
  const dir=await mkdtemp(join(tmpdir(),'loot-store-'));
  const file=join(dir,'game.sqlite'),store=await openAccountStore(file,join(dir,'legacy.json'));
  const db=new DatabaseSync(file), tab='a'.repeat(36);
  t.after(async()=>{db.close();await store.close();await rm(dir,{recursive:true,force:true});});
  async function account(hash) {
    const account=store.openSession(hash,{salt:'test',passwordHash:'test'},hash,Date.now()+300_000);
    await store.createCharacter(hash,{name:'Thanh Van',appearance:'male',skin:'default'});
    return {id:account.id,hash,tab,save:async (rev,player)=>store.save(hash,rev,snapshotPlayer(player),rev?tab:undefined,{trusted:true}),
      read:()=>store.publicAccount(account)};
  }
  async function playerAccount(hash,prepare,save={}) {
    const result=await account(hash);
    const {player}=restorePlayer({tier:'truc-co-1',...save});
    prepare?.(player);
    assert.equal((await result.save(0,player)).status,200);
    assert.equal((await store.play(hash,tab,'claim')).status,200);
    return result;
  }
  return {store,db,playerAccount};
}

test('Dược Cốc cho hái Linh thảo trước khi mở ấn, kiểm tra vị trí và thời gian mọc lại',async t=>{
  const {store,playerAccount}=await fixture(t);
  const who=await playerAccount('hai-linh-thao',undefined,{
    spiritRoots:{awakened:true,rootIds:['kim']},
    cultivation:{initiation:{element:'kim',learned:true}}
  });
  const {map,x,y,id}=harvestSites.find(site=>site.id==='duoc-coc-linh-thao');
  assert.equal(zoneAt(x,y),'Dược Cốc');
  assert.ok(canCrossIce(x,y,{crystal:false,bats:0}));
  const herbs=()=>restorePlayer(who.read().progress).player.cultivation.initiation.alchemy.materials.herb;
  const gather=live=>store.loot(who.hash,who.tab,{action:'harvest',id,live,revision:who.read().revision});
  const before=herbs();
  const beginner=await playerAccount('chua-hoc-phap-quyet');
  assert.equal((await store.loot(beginner.hash,beginner.tab,{action:'harvest',id,
    live:{map,x,y},revision:beginner.read().revision})).status,409);
  assert.equal((await gather({map,x:x-100,y})).status,409);
  assert.equal((await gather({map,x,y})).status,200);
  assert.equal((await gather({map,x,y})).status,409);
  assert.equal(herbs(),before+1);
});

test('Luyện đan mang theo người có thể hỏng: mất nguyên liệu, thu hồi một nửa, không ra đan',async t=>{
  const {store,playerAccount}=await fixture(t);
  const who=await playerAccount('luyen-dan-da-ngoai',player=>{
    Object.assign(player.equipment.materials,{'lien-tam-chau':2,'truc-bi':2,'trieu-ngoc':1});
    player.cultivation.initiation.alchemy.materials.herb=6;
  },{spiritRoots:{awakened:true,rootIds:['kim']},cultivation:{initiation:{element:'kim',learned:true}}});
  let roll=.99;
  t.mock.method(Math,'random',()=>roll);
  const brew=id=>store.loot(who.hash,who.tab,{action:'brew',id,revision:who.read().revision});
  const left=()=>{const {player}=restorePlayer(who.read().progress),{materials}=player.equipment;
    return [player.cultivation.initiation.alchemy.materials.herb,materials['lien-tam-chau']??0,materials['dai-hoi-xuan-dan']??0];};
  const failed=await brew('dai-hoi-xuan-dan');
  assert.deepEqual([failed.status,failed.result.gifts,failed.result.brewed],[200,[],{success:false,count:0,refund:{herb:1}}]);
  assert.deepEqual(left(),[4,1,0]);
  // Bùa chỉ ghép vật liệu nên luôn thành.
  assert.equal((await brew('hoi-tong-phu')).result.brewed.success,true);
  roll=.6;
  assert.deepEqual((await brew('dai-hoi-xuan-dan')).result.brewed,{success:true,count:1,refund:{}});
  assert.deepEqual(left(),[1,0,1]);
});

test('Bắt Hạc phải được máy chủ xác nhận, Bãi Lau chỉ cho thức ăn khi đứng đúng chỗ',async t=>{
  const {store,playerAccount}=await fixture(t);
  const who=await playerAccount('nguoi-nuoi-hac',({equipment})=>{
    equipment.materials[craneFood]=4;
  });
  const at=id=>craneSites.find(site=>site.id===id);
  const captureProfile={trait:3,potential:[500,501,502,503]};
  const act=(id,live=at(id),args)=>store.loot(who.hash,who.tab,{action:'crane',id,live,...args,revision:who.read().revision});
  const read=()=>restorePlayer(who.read().progress).player;
  assert.equal((await act('hac-bai-lau',{...at('hac-bai-lau'),map:'tong-mon'})).status,409);
  assert.equal((await act('hac-hoang-1',undefined,{validateCapture:()=>true})).status,409);
  assert.equal((await act('hac-hoang-1',undefined,{captureProfile})).status,409);
  let captureCheck=0;
  assert.equal((await act('hac-hoang-1',undefined,{validateCapture:()=>++captureCheck===1,captureProfile})).status,409);
  assert.equal(craneProfile(read()),undefined);
  const captured=await act('hac-hoang-1',undefined,{validateCapture:()=>true,captureProfile});
  assert.equal(captured.status,200);
  assert.match(captured.result.message,/Tư chất 2006 · Tố chất Sáng dạ/);
  assert.deepEqual(craneProfile(read()).potential,captureProfile.potential);
  assert.equal(read().equipment.materials[craneFood],4);
  assert.equal((await act('hac-bai-lau')).status,200);
  assert.equal(read().equipment.materials[craneFood],7);
  assert.equal((await act('hac-bai-lau')).status,409);
  for (let i=0;i<4;i++) assert.equal((await act('feed')).status,200);
  assert.equal((await act('evolve')).status,409);
  const player=read();
  const {tier,trait,level,xp,bond,selected}=craneProfile(player);
  assert.deepEqual({tier,trait,level,xp,bond,selected},{tier:1,trait:3,level:5,xp:144,bond:20,selected:'hac'});
  const snapshot=who.read().progress;
  const changed=structuredClone(snapshot);
  changed.journeys.hac.slots[0].tier=5;
  const {progress}=guardProgress(snapshot,changed);
  assert.deepEqual(craneProfile(restorePlayer(progress).player),craneProfile(player));
});

test('Bồi dưỡng Lộc theo lô giới hạn thức ăn, kiểm tra điểm và chỉ lưu một lần',async t=>{
  const {store,playerAccount}=await fixture(t);
  const birdId='21bc30de-48d4-414c-99e2-100000000005';
  const who=await playerAccount('loc-boi-duong',player=>{
    player.equipment.materials[deerFood]=4;
    player.journeys[deerJourney]=restoreDeerRoster({era:petEra,activeId:birdId,slots:[
      {id:birdId,trait:3,tier:1,xp:350,bond:87}
    ]});
  });
  const command=(id,extra={})=>store.loot(who.hash,who.tab,{action:'deer',id,live:{},birdId,
    revision:who.read().revision,...extra});
  const read=()=>restorePlayer(who.read().progress).player;
  const start=who.read().revision;
  for (const amount of [0,-1,1.5,4,5]) assert.equal((await command('feed',{amount})).status,409);
  assert.equal(who.read().revision,start);
  const fed=await command('feed',{amount:3});
  assert.equal(fed.status,200);
  assert.match(fed.result.message,/Đã cho Lộc ăn 3 phần · \+90 EXP · \+13 thân mật/);
  assert.equal(read().equipment.materials[deerFood],1);
  assert.equal(deerProfile(read()).points,9);
  assert.equal((await command('feed')).status,409);
  const revision=who.read().revision;
  for (const allocations of [{life:1},{agility:1,spirit:-1},{spirit:8,stamina:2}]) {
    assert.equal((await command('allocate-points',{allocations})).status,409);
  }
  const allocations={agility:6,spirit:2,stamina:1};
  assert.equal((await command('allocate-points',{birdId:'other',allocations})).status,409);
  assert.equal(who.read().revision,revision);
  assert.equal((await command('allocate-points',{revision,allocations})).status,200);
  assert.equal((await command('allocate-points',{revision,allocations})).status,409);
  assert.deepEqual(deerProfile(read()).attributes,allocations);
  assert.equal(deerProfile(read()).points,0);
});

test('Bồi dưỡng Hổ theo lô giữ nguyên Lộc cùng chuồng và kiểm tra đúng cá thể',async t=>{
  const {store,playerAccount}=await fixture(t);
  const deerId='21bc30de-48d4-414c-99e2-100000000008';
  const birdId='21bc30de-48d4-414c-99e2-100000000009';
  const who=await playerAccount('ho-boi-duong',player=>{
    player.equipment.materials[tigerFood]=5;
    player.journeys[deerJourney]=restoreDeerRoster({era:petEra,slots:[{id:deerId,tier:4,xp:2000,deployed:true}]});
    player.journeys[tigerJourney]=restoreTigerRoster({era:petEra,slots:[null,{id:birdId,tier:1,xp:50,trait:3}]});
  });
  const read=()=>restorePlayer(who.read().progress).player;
  const before=deerProfile(read());
  const command=(id,extra)=>store.loot(who.hash,who.tab,{action:'tiger',id,live:{},birdId,
    revision:who.read().revision,...extra});
  assert.equal((await command('feed',{birdId:deerId,amount:3})).status,409);
  assert.equal((await command('feed',{amount:3})).status,200);
  const fed=tigerProfile(read());
  assert.deepEqual([fed.xp,fed.bond,fed.points],[182,15,4]);
  assert.equal(read().equipment.materials[tigerFood],2);
  assert.equal((await command('allocate-points',{allocations:{stamina:5}})).status,409);
  const allocations={spirit:1,agility:1,stamina:2};
  assert.equal((await command('allocate-points',{allocations})).status,200);
  assert.deepEqual(tigerProfile(read()).attributes,allocations);
  assert.deepEqual(deerProfile(read()),before);
});

test('Cho Hạc ăn nhiều phần chỉ tiêu thức ăn hữu ích và giữ nguyên tiến độ khi gửi lệnh sai',async t=>{
  const {store,playerAccount}=await fixture(t);
  const birdId='21bc30de-48d4-414c-99e2-100000000001';
  const secondId='21bc30de-48d4-414c-99e2-100000000002';
  const maxXp=craneXpThresholds.at(-1);
  const who=await playerAccount('hac-cho-an-nhieu',player=>{
    player.equipment.materials[craneFood]=4;
    player.journeys[craneJourney]=restoreCraneRoster({era:petEra,activeId:birdId,slots:[
      {id:birdId,trait:3,tier:1,xp:419,bond:87},
      {id:secondId,trait:1,tier:5,xp:maxXp-7,bond:99}
    ]});
  });
  const command=(id,extra={})=>store.loot(who.hash,who.tab,{action:'crane',id,live:{},
    birdId:craneProfile(read()).id,revision:who.read().revision,...extra});
  const read=()=>restorePlayer(who.read().progress).player;
  assert.deepEqual(craneFeedPlan(craneProfile(read())),{xpPerFood:36,xpRemaining:21,bondRemaining:13,useful:3});
  const initialRevision=who.read().revision;
  for (const amount of [0,-2,1.5,4,5,Number.MAX_SAFE_INTEGER+1,'3',null]) {
    assert.equal((await command('feed',{amount})).status,409);
  }
  assert.equal((await command('feed',{amount:2,birdId:secondId})).status,409);
  assert.equal(who.read().revision,initialRevision);
  assert.equal(read().equipment.materials[craneFood],4);

  const result=await command('feed',{amount:3});
  assert.equal(result.status,200);
  assert.match(result.result.message,/3 phần · \+21 EXP · \+13 thân mật/);
  assert.deepEqual(craneFeedPlan(craneProfile(read())),{xpPerFood:36,xpRemaining:0,bondRemaining:0,useful:0});
  assert.equal(read().equipment.materials[craneFood],1);
  assert.equal((await command('feed',{amount:1,revision:initialRevision})).status,409);
  assert.equal((await command('feed',{amount:1})).status,409);

  assert.equal((await command('select-crane',{targetId:secondId})).status,200);
  assert.deepEqual(craneFeedPlan(craneProfile(read())),{xpPerFood:60,xpRemaining:7,bondRemaining:1,useful:1});
  assert.equal((await command('feed')).status,200);
  assert.equal(craneProfile(read()).xp,maxXp);
  assert.equal(craneProfile(read()).bond,100);
  assert.equal(read().equipment.materials[craneFood],0);
});

test('Phân bổ điểm Hạc cộng nguyên tử và từ chối dự thảo cũ hoặc sai thuộc tính',async t=>{
  const {store,playerAccount}=await fixture(t);
  const birdId='36bc30de-48d4-414c-99e2-100000000001';
  const who=await playerAccount('hac-phan-bo',player=>{
    player.journeys[craneJourney]=restoreCraneRoster({era:petEra,activeId:birdId,slots:[
      {id:birdId,trait:1,tier:2,xp:140,attributes:{guard:1}}
    ]});
  });
  const command=(id,extra={})=>store.loot(who.hash,who.tab,{action:'crane',id,live:{},birdId,
    revision:who.read().revision,...extra});
  const read=()=>craneProfile(restorePlayer(who.read().progress).player);
  const start=who.read().revision;
  for (const allocations of [null,[],{}, {life:0}, {life:1,guard:-1}, {life:1.5}, {life:'1'},
    {life:1,attack:1}, {life:3,guard:1}, {life:Number.MAX_SAFE_INTEGER,guard:1}]) {
    assert.equal((await command('allocate-points',{allocations})).status,409);
  }
  assert.equal((await command('allocate-points',{allocations:{life:1},birdId:'legacy'})).status,409);
  assert.equal(who.read().revision,start);
  assert.deepEqual(read().attributes,{life:0,guard:1,agility:0,power:0});
  assert.equal(read().points,3);

  const allocations={life:1,guard:0,agility:1,power:0};
  const [first,duplicate]=await Promise.all([
    command('allocate-points',{allocations,revision:start}),
    command('allocate-points',{allocations,revision:start})
  ]);
  assert.deepEqual([first.status,duplicate.status].sort(),[200,409]);
  assert.match((first.result??duplicate.result).message,/Đã phân bổ 2 điểm tiềm năng/);
  assert.deepEqual(read().attributes,{life:1,guard:1,agility:1,power:0});
  assert.equal(read().points,1);
  assert.equal((await command('point-power')).status,200);
  assert.equal(read().attributes.power,1);
  assert.equal(read().points,0);
});

test('Bốn Hạc dùng đủ bốn ô, mỗi Hạc giữ riêng tư chất và tuyến gió khi đổi hoặc thả',async t=>{
  const {store,db,playerAccount}=await fixture(t);
  const who=await playerAccount('hac-nam-o',({equipment})=>{ equipment.materials[craneFood]=4; });
  const at=id=>craneSites.find(site=>site.id===id);
  const command=(id,args={})=>store.loot(who.hash,who.tab,{action:'crane',id,live:at(id)??{},...args,revision:who.read().revision});
  const read=()=>restorePlayer(who.read().progress).player;
  const slots=()=>read().journeys[craneJourney].slots;
  let serial=0;
  const catchBird=async()=>{
    const capture=await command('hac-hoang-1',{validateCapture:()=>true,captureProfile:{trait:3,potential:[500+serial++,500,500,500]}});
    assert.equal(capture.status,200);
    assert.match(capture.result.message,/Tư chất \d+/);
  };
  for (let i=1;i<mountSlotCount;i++) await catchBird();
  const birds=slots();
  assert.equal(birds.length,4);
  assert.equal(new Set(birds.map(bird=>bird.id)).size,4);
  assert.equal(new Set(birds.map(craneAptitude)).size,4);
  assert.ok(birds.every(bird=>bird.potential.every(score=>score>=480 && score<=544)));
  assert.equal(read().equipment.materials[craneFood],4);
  assert.equal((await command('hac-hoang-1',{validateCapture:()=>true,captureProfile:{trait:3,potential:[500,500,500,500]}})).status,409);
  const old=birds[0], other=birds[1];
  assert.equal(craneProfile(read()).id,old.id);
  assert.equal((await command('feed')).status,200);
  assert.equal((await command('rename',{targetId:'Bạch Vũ'})).status,200);
  assert.equal((await command('select-crane',{targetId:other.id,live:{mounted:true}})).status,409);
  assert.equal((await command('select-crane',{targetId:other.id})).status,200);
  assert.equal(craneProfile(read()).xp,0);
  assert.equal(craneProfile(read()).name,'');
  assert.equal((await command('feed',{birdId:old.id})).status,409);
  await store.recordCraneLanding(who.id,'hac-luong-gio',Date.now(),old.id);
  await store.rewardHuntDefeat('truc-nha-thu','hunt:proof-slot',[who.id],Date.now(),{accountId:who.id,birdId:old.id});
  assert.equal((await command('train')).status,409);
  assert.deepEqual((await store.readCranePending(who.id,other.id)).craneLandings,[]);
  assert.deepEqual((await store.readCranePending(who.id,old.id)).craneLandings,['hac-luong-gio']);
  assert.equal((await command('select-crane',{targetId:old.id})).status,200);
  assert.equal(craneProfile(read()).name,'Bạch Vũ');
  assert.equal(craneProfile(read()).xp,36);
  assert.equal((await command('train')).result.training,1);
  assert.equal((await command('release-crane',{targetId:old.id,live:{mounted:true}})).status,409);
  assert.equal((await command('release-crane',{targetId:old.id})).status,200);
  assert.equal(slots()[0],null);
  assert.equal(craneProfile(read()).id,other.id);
  assert.equal((await store.readCranePending(who.id,old.id)).craneTraining,0);
  assert.deepEqual((await store.readCranePending(who.id,old.id)).craneLandings,[]);
  await catchBird();
  assert.notEqual(slots()[0].id,old.id);
  assert.equal(slots()[0].xp,0);
  assert.deepEqual(slots().slice(1),birds.slice(1));
  assert.ok(db.prepare("select objective from quest_progress where account_id=? and map='hac'").get(who.id));
});

test('Chứng nhận Hạc lưu qua các phiên và chỉ đổi được đúng một lần',async t=>{
  const {store,db,playerAccount}=await fixture(t);
  const birdId='21bc30de-48d4-414c-99e2-100000000011';
  const who=await playerAccount('hac-luu',player=>{
    player.journeys[craneJourney]=restoreCraneRoster({era:petEra,slots:[{id:birdId,trait:3,tier:4,xp:2400}]});
  });
  const account=who.id;
  const at=id=>craneSites.find(site=>site.id===id);
  let token=who.tab;
  const act=(id,live)=>store.loot(who.hash,token,{action:'crane',id,live,revision:who.read().revision});
  assert.equal((await act('train',{craneTraining:100})).status,409);
  assert.equal((await act('land-hac-luong-gio',{craneLandings:['hac-luong-gio']})).status,409);
  const now=Date.now();
  await store.recordCraneLanding(account,'hac-luong-gio',now,birdId);
  await store.recordCraneLanding(account,'hac-luong-gio',now+1,birdId);
  await store.rewardHuntDefeat('truc-nha-tran-gio','hunt:proof-1',[account],now,{accountId:account,birdId,trial:'hac-tran-gio'});
  await store.rewardHuntDefeat('truc-nha-tran-gio','hunt:proof-1',[account],now,{accountId:account,birdId,trial:'hac-tran-gio'});
  // Take over with a different tab. The proofs belong to the character, not the connection.
  token='b'.repeat(36);
  assert.equal((await store.play(who.hash,token,'takeover')).status,200);
  assert.deepEqual(await store.readCranePending(account,birdId),{
    craneLandings:['hac-luong-gio'],craneTraining:1,craneElite:true,craneEscort:false
  });
  const loot=await store.loot(who.hash,token);
  assert.deepEqual(loot.receipts.map(({id})=>id),['hunt:proof-1']);
  assert.equal((await store.loot(who.hash,token,{action:'claim',id:'crane-proof:'+birdId+':train:hunt:proof-1',revision:who.read().revision})).status,409);
  assert.equal((await act('hac-tran-gio',{...at('hac-tran-gio'),map:'tong-mon'})).status,409);
  assert.equal((await act('land-hac-luong-gio')).status,200);
  assert.equal((await act('land-hac-luong-gio')).status,409);
  assert.equal((await act('hac-tran-gio',at('hac-tran-gio'))).status,200);
  assert.equal((await act('train')).result.training,1);
  assert.equal((await act('train')).status,409);
  assert.deepEqual(await store.readCranePending(account,birdId),{
    craneLandings:[],craneTraining:0,craneElite:false,craneEscort:false
  });
  assert.equal(db.prepare("select count(*) as n from loot_receipts where source like 'crane-proof:%' and claimed_at is not null").get().n,3);
});

test('Rương cũ chỉ còn phần nguyên liệu, kể cả khi túi đầy và nhận đồng thời',async t=>{
  const {store,db,playerAccount}=await fixture(t);
  const who=await playerAccount('thuong_ro',player=>{
    const items=player.equipment.inventory;
    while (items.length<bagCapacity(player.equipment)) items.push(newItemInstanceId(items,'hoang-ha-boots'));
  });
  const now=Date.now();
  const insert=db.prepare('insert into loot_receipts values (?,?,?,?,?,?,?)');
  const armor={id:'gear:hoang-bang-mach-bracers',name:'Hộ Uyển Băng Mạch',count:1};
  const plan={id:'ban-ve-bang-mach',name:'Bản Vẽ Băng Mạch',count:1};
  const core={id:'bang-mach-tinh-hach',name:'Băng Mạch Tinh Hạch',count:1};
  insert.run(who.id,'chest','ice-boss','run',now,null,JSON.stringify([armor,plan,core]));
  insert.run(who.id,'gear-only','ice-boss','run',now,null,JSON.stringify([armor]));
  insert.run(who.id,'old-claimed','ice-boss','old',now-31*86400000,now-31*86400000,JSON.stringify([armor]));
  store.purgeLoot(now);
  assert.ok(!db.prepare('select 1 from loot_receipts where event_id=?').get('old-claimed'));
  const view=await store.loot(who.hash,who.tab);
  assert.deepEqual(view.receipts.map(({id,gifts})=>({id,gifts})),[{id:'chest',gifts:[core]}]);
  const claim=id=>store.loot(who.hash,who.tab,{action:'claim',id,revision:1});
  const results=await Promise.all([claim('chest'),claim('chest')]);
  assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);
  const legacy=await store.loot(who.hash,who.tab,{action:'claim',id:'gear-only',revision:2});
  assert.deepEqual(legacy.result.items,[]);
  assert.deepEqual(legacy.result.gifts,[]);
  const {equipment}=who.read().progress;
  assert.equal(equipment.materials[core.id],1);
  assert.ok(!equipment.inventory.includes(armor.id.slice(5)));
  assert.ok(!equipment.materials[plan.id]);
});

test('Quầy chỉ đổi ngoại trang, bảng rơi và công thức không cấp trang bị Băng Mạch hoặc Bắc Minh',()=>{
  assert.equal(lootExchanges.length,12);
  assert.ok(lootExchanges.every(({gift})=>huntLookById.has(gift.id)));
  const rewardIds=Object.values(lootSources).flatMap(source=>[
    ...source.guaranteed??[],...source.extraRewards??[],...[...source.separate??[],...source.bonus??[]].map(({gift})=>gift)
  ].map(({id})=>id));
  assert.ok(!rewardIds.some(id=>id.startsWith('gear:') || id==='ban-ve-bang-mach'));
  assert.ok(!forgeRecipes.some(({setId})=>['bang-mach','bac-minh'].includes(setId)));
});

test('Áo Choàng Da Sói đã đổi trước đây tự gỡ khi đọc bản lưu và không thể đổi lại',async t=>{
  const {store,db,playerAccount}=await fixture(t);
  const cloak='ao-choang-da-soi';
  const wearer=await playerAccount('ao_choang_cu',({equipment})=>{
    Object.assign(equipment.materials,{hide:18,fang:12});
  });
  const insert=db.prepare('insert into inventory(account_id,material,quantity) values (?,?,1)');
  insert.run(wearer.id,cloak);
  insert.run(wearer.id,huntLookKey(cloak));

  const {materials}=wearer.read().progress.equipment;
  assert.ok(!activeHuntLooks(materials).includes(cloak));
  const {player}=restorePlayer(wearer.read().progress);
  assert.ok(!Object.hasOwn(player.equipment.materials,cloak));
  assert.ok(!Object.hasOwn(player.equipment.materials,huntLookKey(cloak)));

  const act=(action,id)=>store.loot(wearer.hash,wearer.tab,{action,id,revision:1});
  assert.equal((await act('exchange','doi-'+cloak)).status,400);
  assert.equal((await act('appearance',cloak)).status,409);
  assert.equal((await act('exchange','doi-tho-san-tuyet-lam')).status,200);
  assert.equal(wearer.read().progress.equipment.materials.hide,18);
  assert.equal(wearer.read().progress.equipment.materials['tho-san-tuyet-lam'],1);
  assert.ok(!Object.hasOwn(wearer.read().progress.equipment.materials,cloak));
});

test('Giới hạn theo giờ, mỗi lần hạ chỉ ghi một biên nhận và cặp đấu chỉ nhận một lần mỗi ngày',async t=>{
  const {store,db,playerAccount}=await fixture(t);
  const a=await playerAccount('thanh_van'),b=await playerAccount('lam_phong');
  const now=Math.floor(Date.now()/3_600_000)*3_600_000+1000;
  const source='sa-giap-thu-linh';
  store.rewardHuntDefeat(source,'first',[a.id],now);
  store.rewardHuntDefeat(source,'first',[a.id],now);
  for(let n=0;n<10;n++) store.rewardHuntDefeat(source,'kill-'+n,[a.id],now);
  const count=db.prepare('select count(*) as total from loot_receipts where account_id=? and source=?');
  assert.equal(count.get(a.id,source).total,lootSources[source].limit);
  store.rewardHuntDefeat(source,'new-hour',[a.id],now+3_600_000);
  assert.equal(count.get(a.id,source).total,lootSources[source].limit+1);
  store.rewardPvpVictory(a.id,b.id,now);
  store.rewardPvpVictory(a.id,b.id,now+1);
  store.rewardPvpVictory(b.id,a.id,now+2);
  assert.equal(count.get(a.id,'pvp-victory').total,1);
  assert.equal(count.get(b.id,'pvp-victory').total,0);
});

test('Chặn đổi trang bị qua ID cũ, trang bị đã sở hữu vẫn phân rã và chuyển rèn được',async t=>{
  const {store,playerAccount}=await fixture(t);
  const owned='hoang-bac-minh-pendant', phoi='hoang-vong-trieu-pendant';
  const boots='hoang-trung-boots', oldBoots='hoang-ha-boots';
  const who=await playerAccount('doi_do',player=>{
    const {equipment}=player;
    equipment.inventory.push(owned,phoi,boots,oldBoots);
    equipment.enhancements[owned]=6;
    equipment.enhancements[oldBoots]=4;
    Object.assign(equipment.materials,{'vay-con-to':5,'hai-linh-chau':1,'an-chuyen-ren':1});
  });
  const act=(action,id,revision,targetId,live)=>store.loot(who.hash,who.tab,{action,id,revision,targetId,live});
  for (const id of ['bac-minh-pendant','lien-vu-ngoc-boi','bang-mach-bracers-upgrade']) {
    assert.equal((await act('exchange',id,1,phoi,tideExchange)).status,400);
  }
  let equipment=who.read().progress.equipment;
  assert.ok(equipment.inventory.includes(phoi));
  assert.equal(equipment.materials['vay-con-to'],5);
  const result=await act('salvage',owned,1);
  assert.equal(result.status,200);
  assert.equal(result.result.gifts.find(gift=>gift.id==='linh-thiet').count,10);
  assert.equal((await act('transfer',oldBoots,2,phoi)).status,409);
  assert.equal((await act('transfer',oldBoots,2,boots)).status,200);
  equipment=who.read().progress.equipment;
  assert.equal(equipment.enhancements[boots],3);
  assert.equal(equipment.enhancements[oldBoots],undefined);
});

test('Kiểm tra lại hiệu lực trước khi tiêu đồ và lưu hồi chiêu riêng',async t=>{
  const {store,db,playerAccount}=await fixture(t);
  const who=await playerAccount('dung_do',player=>{player.equipment.materials['hoi-khi-tan']=2;});
  const use=(revision,validateUse)=>store.loot(who.hash,who.tab,{action:'use',id:'hoi-khi-tan',revision,
    live:{map:'bac-minh',useAllowed:true},validateUse});
  assert.equal((await use(1,()=>false)).status,409);
  assert.equal(who.read().progress.equipment.materials['hoi-khi-tan'],2);
  let checks=0;
  assert.equal((await use(1,()=>++checks===1)).status,409);
  assert.equal(who.read().progress.equipment.materials['hoi-khi-tan'],2);
  assert.equal((await use(1,()=>true)).status,200);
  assert.equal((await use(2,()=>true)).status,409);
  assert.equal(who.read().progress.equipment.materials['hoi-khi-tan'],1);
  assert.equal(db.prepare('select source from loot_action_clock').get().source,'use:combat');
  assert.equal(db.prepare('select count(*) as total from loot_receipts').get().total,0);
});

test('Hạ quái vùng trả về đồ vừa rơi để báo người chơi, hết lượt trong giờ thì báo null',async t=>{
  const {store,playerAccount}=await fixture(t);
  const who=await playerAccount('san_quai');
  const source='han-nha-thu', at=Date.UTC(2026,11,11,3,0,0);
  const first=await store.rewardHuntDefeat(source,'hunt:first',[who.id],at);
  assert.equal(first.length,1);
  assert.equal(first[0].accountId,who.id);
  assert.ok(Array.isArray(first[0].gifts));
  for (const gift of first[0].gifts) assert.ok(gift.id && gift.name && gift.count>0);
  for (let i=1;i<lootSources[source].limit;i++) await store.rewardHuntDefeat(source,'hunt:'+i,[who.id],at+i);
  const limited=await store.rewardHuntDefeat(source,'hunt:over',[who.id],at+999);
  assert.deepEqual(limited,[{accountId:who.id,source,event:'hunt:over',gifts:null}]);
});

test('Rương Hàn Băng Huyền Thú và dơi trả về đồ của từng người đã vào lượt để báo và tự nhận',async t=>{
  const {store,db,playerAccount}=await fixture(t);
  t.mock.method(Math,'random',()=>0);
  const who=await playerAccount('vao_bi_canh'), outsider=await playerAccount('ngoai_bi_canh');
  const at=Date.UTC(2026,11,11,4,0,0);
  db.prepare('insert into dungeon_runs (id,party_id,dungeon_id,expires_at) values (?,?,?,?)').run('run-1',null,'dong-bang-mach',at+3_600_000);
  db.prepare('insert into dungeon_run_members (run_id,account_id,entered_at) values (?,?,?)').run('run-1',who.id,at);
  const bats=await store.rewardBatDefeat('run-1','life:bat-0:1',[who.id,outsider.id],at);
  assert.deepEqual(bats.map(({accountId,source})=>[accountId,source]),[[who.id,'ice-bat']]);
  const chest=await store.settleIceDungeon('run-1',[who.id,outsider.id],at+1);
  assert.equal(chest.length,1);
  assert.equal(chest[0].event,'clear:run-1');
  assert.ok(chest[0].gifts.some(({id})=>id==='bang-mach-tinh-hach'));
});

test('Bản Vẽ Băng Mạch cũ không học thêm được và Hộ Uyển đang mặc vẫn được giữ',async t=>{
  const {store,playerAccount}=await fixture(t);
  const owned='hoang-bang-mach-bracers';
  const who=await playerAccount('bang_mach_cu',player=>{
    player.equipment.inventory.push(owned);
    player.equipment.equipped.bracers=owned;
    player.equipment.enhancements[owned]=8;
    player.equipment.materials['ban-ve-bang-mach']=1;
  });
  const result=await store.loot(who.hash,who.tab,{action:'study',id:'ban-ve-bang-mach',revision:1});
  assert.equal(result.status,409);
  const {equipment}=who.read().progress;
  assert.equal(equipment.equipped.bracers,owned);
  assert.equal(equipment.enhancements[owned],8);
});

test('Đổi Vây Lam Ngọc bằng ấn săn tại quầy, chỉ nhận một lần',async t=>{
  const {store,playerAccount}=await fixture(t);
  const who=await playerAccount('vay_lam_ngoc',player=>{
    Object.assign(player.equipment.materials,{'an-san-con':60,'vay-con-to':10});
  });
  const act=(revision,live)=>store.loot(who.hash,who.tab,{action:'exchange',id:'doi-vay-lam-ngoc',revision,live});
  assert.equal((await act(1,{map:'bac-minh',x:0,y:0})).status,409);
  assert.equal((await act(1,tideExchange)).status,200);
  assert.equal((await act(2,tideExchange)).status,409);
  const {materials}=who.read().progress.equipment;
  assert.equal(materials['an-san-con'],30);
  assert.equal(materials['vay-con-to'],10);
  assert.equal(materials['vay-lam-ngoc'],1);
});

test('Côn Tổ ghi đóng góp, chỉ cấp Ấn Săn Côn theo lượt đủ điều kiện và không ghi trùng',async t=>{
  const {store,playerAccount}=await fixture(t);
  t.mock.method(Math,'random',()=>0);
  const a=await playerAccount('san_con_dat'),b=await playerAccount('san_con_thieu');
  const state={lifeId:'con-1',hp:0},at=Date.now(),defeats=[{lifeId:state.lifeId,at}];
  const batches=[{lifeId:state.lifeId,entries:[{accountId:a.id,damage:160},{accountId:b.id,damage:159}]}];
  const {rewards:results,result}=await store.persistBossLoot('kun-ancestor',state,batches,defeats,at);
  assert.deepEqual(result,{lifeId:state.lifeId,at,entries:[
    {accountId:a.id,name:'Thanh Van',damage:160},
    {accountId:b.id,name:'Thanh Van',damage:159}
  ]});
  const eligible=results.find(({accountId})=>accountId===a.id);
  assert.equal(eligible.damage,160);
  assert.ok(eligible.gifts.some(({id,count})=>id==='an-san-con'&&count===1));
  const below=results.find(({accountId})=>accountId===b.id);
  assert.deepEqual({ineligible:below.ineligible,damage:below.damage,gifts:below.gifts},{ineligible:true,damage:159,gifts:[]});
  const {rewards:retry}=await store.persistBossLoot('kun-ancestor',state,[],defeats,at);
  await store.persistBossLoot('kun-ancestor',{lifeId:'con-2',hp:32000},[],[],at+180000);
  assert.deepEqual(await store.loadWorldBossResult('kun-ancestor'),result);
  assert.ok(!retry.some(({accountId})=>accountId===a.id));
});

test('Nhận nhiều gói rơi đồ trong một lần chỉ lưu tiến độ một lần và bỏ qua gói đã nhận',async t=>{
  const {store,playerAccount}=await fixture(t);
  const who=await playerAccount('nhan_lo');
  const source='han-nha-thu', at=Date.UTC(2026,11,11,3,0,0), events=[], expected={};
  for (let i=0;events.length<3 && i<lootSources[source].limit;i++) {
    const [result]=await store.rewardHuntDefeat(source,'hunt:lo-'+i,[who.id],at+i);
    if (!result.gifts?.length) continue;
    events.push(result.event);
    for (const {id,count} of result.gifts) expected[id]=(expected[id]??0)+count;
  }
  assert.equal(events.length,3);
  const before=who.read(), materials=restorePlayer(before.progress).player.equipment.materials;
  const claimed=await store.loot(who.hash,who.tab,{action:'claim',id:events[0],ids:[...events,'hunt:khong-co'],revision:before.revision});
  assert.equal(claimed.status,200);
  assert.deepEqual(claimed.result.claimed,events);
  const after=who.read();
  assert.equal(after.revision,before.revision+1);
  const owned=restorePlayer(after.progress).player.equipment.materials;
  for (const [id,count] of Object.entries(expected)) assert.equal((owned[id]??0)-(materials[id]??0),count,id);
  const again=await store.loot(who.hash,who.tab,{action:'claim',id:events[1],ids:events,revision:after.revision});
  assert.equal(again.status,409);
  assert.equal((await store.loot(who.hash,who.tab)).receipts.length,0);
});

test('Linh thú · rèn, nâng cấp, cấu hình hỗ trợ và xếp hạng dùng tiến độ do máy chủ lưu',async t=>{
  const {store,playerAccount}=await fixture(t);
  const birdId='21bc30de-48d4-414c-99e2-100000000003';
  const who=await playerAccount('ngulinh',player=>{
    Object.assign(player.equipment.materials,{'thu-linh-thach':13,[craneFood]:10});
    player.journeys.hac=restoreCraneRoster({era:petEra,slots:[{id:birdId,trait:1,tier:1,xp:craneXpThresholds[9]}]});
  });
  const cmd=(id,targetId,revision=who.read().revision)=>store.loot(who.hash,who.tab,{action:'crane',id,live:{},birdId,targetId,revision});
  const load=()=>craneProfile(restorePlayer(who.read().progress).player);
  const rank=async()=> (await store.social(who.id,{op:'ranking',order:'pet'}))[0];
  const {pet:power,power:base}=await rank();
  assert.equal((await cmd('deploy',birdId)).status,200);
  assert.equal(load().deployed,true);
  assert.equal((await rank()).power,base+power);
  const rev=who.read().revision;
  for(const id of ['pet-forge-5','pet-forge-0','pet-revive','pet-mode-1','pet-boss','pet-priority-2','pet-temper-1'])assert.equal((await cmd(id)).status,409,id);
  assert.equal((await cmd('pet-forge-0','1',rev)).status,200);
  assert.equal((await cmd('pet-forge-0','1',rev)).status,409);
  assert.equal((await cmd('pet-forge-0','1')).status,409);
  for(const id of ['pet-temper-0','pet-refine-0','pet-threshold-2','pet-auto-1','pet-quality','pet-evolution']){
    assert.equal((await cmd(id)).status,200,id);
  }
  assert.equal(load().tier,2);
  const s=load().spirit;
  assert.deepEqual(s.gear[0],{rank:2,grade:1,set:1,on:true});
  assert.deepEqual([s.grade,s.threshold,s.off],[1,70,2]);
  assert.ok((await rank()).pet>power);
  assert.equal((await rank()).power,base+(await rank()).pet);
  assert.equal((await cmd('pet-equip-0')).status,200);
  assert.equal(load().spirit.gear[0].on,false);
  assert.equal((await cmd('pet-convert-0')).status,200);
  assert.deepEqual(load().spirit.gear[0],{set:0,on:false,rank:2,grade:1});
  // Rèn 1, cường hóa 1, nâng phẩm món 1, nâng phẩm thú 6, tiến hóa 2, đổi bộ 1.
  assert.equal(restorePlayer(who.read().progress).player.equipment.materials['thu-linh-thach'],1);
  assert.equal((await cmd('pet-evolution')).status,409);
  assert.equal((await cmd('recall',birdId)).status,200);
  assert.equal((await rank()).power,base);
});

test('Bí cảnh dùng chung ba rương, thưởng lần đầu từng độ khó, hỗ trợ miễn phí và đặt lại lúc 0h VN',async t=>{
  const {store,db,playerAccount}=await fixture(t);
  const {id}=await playerAccount('ba_ruong');
  const start=Date.UTC(2026,11,11,16,59);
  async function clear(mode,n,now){
    const run='win-'+n;
    db.prepare("insert into dungeon_runs(id,dungeon_id,expires_at) values (?,'dong-bang-mach',?)").run(run,now+1000);
    db.prepare('insert into dungeon_rules values(?,?,1,1)').run(run,mode);
    db.prepare('insert into dungeon_run_members(run_id,account_id,entered_at) values(?,?,?)').run(run,id,now);
    if(n===3) assert.deepEqual(await store.rewardBatDefeat(run,'bat',[id],now),[]);
    const [result]=await store.settleIceDungeon(run,[id,id],now);
    assert.deepEqual(await store.settleIceDungeon(run,[id],now),[]);
    return result.gifts?.find(g=>g.id==='linh-thach').count;
  }
  assert.equal(await clear(0,0,start),30);
  assert.equal(await clear(1,1,start),45);
  assert.equal(await clear(1,2,start),15);
  assert.equal(await clear(2,3,start),undefined);
  assert.equal(await clear(2,4,start+60000),65);
});

test('Boss bí cảnh rơi Tinh theo tỷ lệ của độ khó, độ khó nào cũng chỉ một phần, chỉ khi đã Trúc Cơ',async t=>{
  const {store,db,playerAccount}=await fixture(t);
  let roll=0;
  t.mock.method(Math,'random',()=>roll);
  const now=Date.UTC(2026,11,11,6);
  const {id}=await playerAccount('tinh_ngu_hanh'), {id:low}=await playerAccount('luyen_khi',undefined,{tier:'luyen-khi-9'});
  async function clear(dungeon,mode,who,day) {
    const run=`${dungeon}-${mode}-${who}-${day}`, at=now+day*86400000;
    db.prepare('insert into dungeon_runs(id,dungeon_id,expires_at) values (?,?,?)').run(run,dungeon,at+1000);
    db.prepare('insert into dungeon_rules values(?,?,1,1)').run(run,mode);
    db.prepare('insert into dungeon_run_members(run_id,account_id,entered_at) values(?,?,?)').run(run,who,at);
    const [{gifts}]=await store.settleIceDungeon(run,[who],at);
    return gifts.filter(g=>/alchemy:(tinh-|loi-tuy)/.test(g.id)).map(g=>[g.id.slice(8),g.count]);
  }
  for (const [day,[dungeon,gift]] of [['van-moc','tinh-moc'],['xich-diem','tinh-hoa'],['dong-bang-mach','tinh-thuy'],
    ['kiem-trung','tinh-kim'],['thien-loi','loi-tuy']].entries()) {
    for (const mode of [0,1,2]) assert.deepEqual(await clear(dungeon,mode,id,day),[[gift,1]],dungeon);
  }
  assert.deepEqual(await clear('van-moc',0,low,0),[]);
  // Cùng một lần quay 60: Thường (50%) trượt, Khó (65%) và Cực hạn (80%) trúng.
  roll=.6;
  assert.deepEqual([await clear('kiem-trung',0,id,10),await clear('kiem-trung',1,id,11),await clear('kiem-trung',2,id,12)],
    [[],[['tinh-kim',1]],[['tinh-kim',1]]]);
});

test('Ba bí cảnh mới dùng chung hạn mức với Băng Mạch và chỉ nhận một lần mỗi lượt',async t=>{
  const {store,db,playerAccount}=await fixture(t);
  t.mock.method(Math,'random',()=>0);
  const {id}=await playerAccount('ba_bi_canh');
  const now=Date.UTC(2026,11,11,6);
  for(const [dungeon,item,amount] of [['van-moc','lien-tam-chau',35],['xich-diem','dung-hoa-tam',40],
    ['thien-loi','hai-linh-chau',45],['dong-bang-mach',null,0]]){
    db.prepare('insert into dungeon_runs(id,dungeon_id,expires_at) values (?,?,?)').run(dungeon,dungeon,now+1000);
    db.prepare('insert into dungeon_rules values(?,0,1,1)').run(dungeon);
    db.prepare('insert into dungeon_run_members(run_id,account_id,entered_at) values(?,?,?)').run(dungeon,id,now);
    const [{gifts}]=await store.settleIceDungeon(dungeon,[id],now);
    assert.deepEqual(await store.settleIceDungeon(dungeon,[id],now),[]);
    if(!item)assert.equal(gifts,null);
    else{
      assert.ok(gifts.some(g=>g.id===item));
      assert.equal(gifts.find(g=>g.id==='linh-thach').count,amount);
    }
  }
});

test('Rời sớm mất một lượt, không nhận rương và không trừ hai lần sau khi hạ boss',async t=>{
  const {store,db,playerAccount}=await fixture(t);
  const {id}=await playerAccount('roi_bi_canh');
  const now=Date.parse('2026-12-08T16:59:30Z');
  const used=()=>db.prepare("select used from dungeon_admissions where account_id=? and dungeon_id='daily-chests'").get(id).used;
  function reserve(run){
    db.prepare("insert into dungeon_runs(id,dungeon_id,expires_at) values (?,'thien-loi',?)").run(run,now+100000);
    db.prepare('insert into dungeon_rules values(?,0,5,1)').run(run);
    db.prepare('insert into dungeon_run_members(run_id,account_id,entered_at) values(?,?,?)').run(run,id,now);
  }
  reserve('early');
  await store.leaveDungeonRun('early',id,now);
  await store.leaveDungeonRun('early',id,now+1);
  assert.equal(used(),1);
  assert.deepEqual(await store.settleIceDungeon('early',[id],now+2),[]);
  reserve('won');
  const [reward]=await store.settleIceDungeon('won',[id],now+3);
  assert.ok(reward.gifts.length);
  await store.leaveDungeonRun('won',id,now+4);
  assert.equal(used(),2);
  reserve('tomorrow');
  await store.leaveDungeonRun('tomorrow',id,now+31000);
  assert.equal(used(),1);
});

test('Thú Triều · mỗi mốc 2 lượt mỗi ngày, chống nhận trùng và mở lại qua ngày',async t=>{
  const {store,playerAccount}=await fixture(t);
  t.mock.method(Math,'random',()=>.99);
  const {id}=await playerAccount('tide-participant');
  const now=Date.parse('2026-03-02T22:00:00+07:00');
  for(const source of ['tide-wave-1','tide-wave-2','tran-uyen-thu-trieu','tide-top']){
    const grant=(event,at=now)=>store.rewardHuntDefeat(source,source+':'+event,[id,id],at);
    const [{gifts}]=await grant('one');
    assert.deepEqual(gifts,lootSources[source].guaranteed);
    assert.deepEqual(await grant('one'),[]);
    assert.deepEqual((await grant('two'))[0].gifts,gifts);
    assert.equal((await grant('three'))[0].gifts,null);
    assert.deepEqual((await grant('four',now+7200000))[0].gifts,gifts);
  }
});

test('Sổ nguyên liệu hiển thị đúng lượt thưởng săn còn lại của từng người',async t=>{
  const {store,playerAccount}=await fixture(t);
  const who=await playerAccount('test-guide');
  const view=()=>store.loot(who.hash,who.tab);
  assert.deepEqual((await view()).remaining['han-son-tru'],{limit:6,left:6});
  await store.rewardHuntDefeat('han-son-tru','hunt:guide',[who.id],Date.now());
  assert.equal((await view()).remaining['han-son-tru'].left,5);
  const other=await playerAccount('other-guide');
  assert.equal((await store.loot(other.hash,other.tab)).remaining['han-son-tru'].left,6);
});

test('Tham Ngộ online: máy chủ giữ Tâm Đắc và ngộ tính, mỗi lần hỏng tỷ lệ tăng 8%',async t=>{
  const {store,playerAccount}=await fixture(t), id='ngu-kiem-phi-hong', arts={mo:2,'kiem-vuc':1};
  const others=swordStudyOrder.filter(other=>other!==id && other!=='kiem-vuc');
  const who=await playerAccount('nguoi-tham-ngo',player=>{
    player.journeys['tuyet-hoc']=arts;
    player.equipment.materials['tan-quyen-kiem-vuc']=5;
  },{tier:'luyen-khi-4',currency:{linhThach:5000},
    skills:{learned:['kiem-khi',...others],sword:{learned:others,mastery:Object.fromEntries(others.map(other=>[other,59]))}}});
  const now=()=>restorePlayer(who.read().progress).player;
  let last;
  for (let i=1;i<=20;i++) {
    const {status,result}=await store.loot(who.hash,who.tab,{action:'comprehend',id,revision:who.read().revision});
    assert.equal(status,200);
    const {chance,success,wit,insight}=result.comprehension, saved=now().journeys['tham-ngo'];
    if (last) {
      assert.equal(chance,Math.min(95,last.chance+8));
      assert.equal(wit,last.wit);
    }
    assert.equal(saved.wit,wit);
    if (success) {
      assert.deepEqual([now().skillBook.hasLearned(id),saved.insight,saved.early],[true,{},[id]]);
      break;
    }
    assert.equal(insight,i);
    assert.deepEqual(saved.insight,{[id]:i});
    last={chance,wit};
  }
  assert.ok(now().skillBook.hasLearned(id));
  // Lần lưu thường của trình duyệt không xóa hay sửa được, và truyền thừa Kiếm Vực còn nguyên.
  const claim=now(), kept=now().journeys['tham-ngo'];
  claim.journeys['tham-ngo']={insight:{'van-kiem-quy-tong':50},wit:8};
  assert.equal(store.save(who.hash,who.read().revision,snapshotPlayer(claim),who.tab).status,200);
  assert.deepEqual(now().journeys['tham-ngo'],kept);
  assert.deepEqual(now().journeys['tuyet-hoc'],arts);
  assert.equal(now().equipment.materials['tan-quyen-kiem-vuc'],5);
});

test('Kiếm Vực không học tắt được bằng Tham Ngộ, dù đã ghép bí tịch',async t=>{
  const {store,playerAccount}=await fixture(t);
  const who=await playerAccount('nguoi-ghep-bi-tich',player=>{player.journeys['tuyet-hoc']={mo:1};},{currency:{linhThach:500}});
  const now=()=>restorePlayer(who.read().progress).player;
  const {status,message}=await store.loot(who.hash,who.tab,{action:'comprehend',id:'kiem-vuc',revision:who.read().revision});
  assert.equal(status,409);
  assert.match(message,/truyền thừa/);
  assert.deepEqual([domainRank(now()),now().currency.linhThach,now().skillBook.hasLearned('kiem-vuc')],[0,500,false]);
});

test('Bảng xếp hạng bỏ lực chiến linh thú cũ của người chưa vào lại game, giữ người đã có linh thú mới',async t=>{
  const {store,db,playerAccount}=await fixture(t);
  const now=await playerAccount('linhthumoi',player=>{
    player.journeys.hac=restoreCraneRoster({era:petEra,slots:[{id:'21bc30de-48d4-414c-99e2-100000000021',trait:1,tier:2,deployed:true}]});
  });
  const old=await playerAccount('linhthucu');
  const roster=JSON.stringify({slots:[{id:'21bc30de-48d4-414c-99e2-100000000022',trait:1,tier:5,xp:2000,deployed:true}]});
  db.prepare("insert into quest_progress(account_id,map,objective) values(?,'hac',?)").run(old.id,roster);
  const clean=db.prepare('select power from realm_rankings where account_id=?').get(old.id).power;
  db.prepare('update pet_rankings set power=900 where account_id=?').run(old.id);
  db.prepare('update realm_rankings set power=? where account_id=?').run(clean+900,old.id);
  const board=rankings(store);
  const pets=await board(now.id,'pet');
  assert.deepEqual(pets.map(({id})=>id),[now.id]);
  assert.ok(pets[0].pet>0);
  const power=await board(now.id,'power');
  assert.equal(power.find(({id})=>id===old.id).power,clean);
  assert.deepEqual((await rankings(store)(now.id,'power')).map(({power})=>power),power.map(({power})=>power));
});
