import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {openAccountStore} from '../scripts/account-store.mjs';
import {restorePlayer,snapshotPlayer} from '../src/characters/player-save.js';
import {bagCapacity,newItemInstanceId,getForgeRecipe} from '../src/characters/equipment.js';
import {lootSources} from '../src/characters/loot-catalog.js';
import {tideExchange} from '../src/maps/harvest-sites.js';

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
  async function playerAccount(hash,prepare) {
    const result=await account(hash);
    const {player}=restorePlayer({tier:'truc-co-1'});
    prepare?.(player);
    assert.equal((await result.save(0,player)).status,200);
    assert.equal((await store.play(hash,tab,'claim')).status,200);
    return result;
  }
  return {store,db,playerAccount};
}

test('Giữ rương khi túi đầy, chỉ một yêu cầu nhận thành công và dọn biên nhận cũ',async t=>{
  const {store,db,playerAccount}=await fixture(t);
  const who=await playerAccount('thuong_ro',player=>{
    const items=player.equipment.inventory;
    while (items.length<bagCapacity(player.equipment)) items.push(newItemInstanceId(items,'hoang-ha-boots'));
  });
  const now=Date.now();
  const insert=db.prepare("insert into loot_receipts values (?,?,?, ?,?,?,?)");
  const gift=JSON.stringify([{id:'gear:hoang-bang-mach-bracers',name:'Hộ Uyển Băng Mạch',count:1}]);
  insert.run(who.id,'chest','ice-boss','run',now,null,gift);
  insert.run(who.id,'old-claimed','ice-boss','old',now-31*86400000,now-31*86400000,gift);
  insert.run(who.id,'old-waiting','ice-boss','old',now-31*86400000,null,gift);
  store.purgeLoot(now);
  const claim=revision=>store.loot(who.hash,who.tab,{action:'claim',id:'chest',revision});
  assert.deepEqual(store.loot(who.hash,who.tab).receipts.map(r=>r.id),['old-waiting','chest']);
  assert.equal((await claim(1)).status,409);
  const {player}=restorePlayer(who.read().progress);
  player.equipment.inventory.pop();
  assert.equal((await who.save(1,player)).status,200);
  const results=await Promise.all([claim(2),claim(2)]);
  assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);
  assert.equal(who.read().progress.equipment.inventory.filter(id=>id==='hoang-bang-mach-bracers').length,1);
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

test('Nâng đúng món Vọng Triều đã chọn, phân rã hoàn kim loại và chuyển rèn đúng ô',async t=>{
  const {store,playerAccount}=await fixture(t);
  const recipe=getForgeRecipe('hoang-vong-trieu-pendant');
  const good=recipe.refinedItem.id, selected=recipe.outcomes[0].id, boots='hoang-trung-boots', oldBoots='hoang-ha-boots';
  const who=await playerAccount('doi_do',player=>{
    const {equipment}=player;
    equipment.inventory.push(good,selected,boots,oldBoots);
    equipment.enhancements[selected]=8;
    equipment.enhancements[oldBoots]=4;
    Object.assign(equipment.materials,{'vay-con-to':5,'hai-linh-chau':1,'an-chuyen-ren':1});
  });
  const act=(action,id,revision,targetId,live)=>store.loot(who.hash,who.tab,{action,id,revision,targetId,live});
  assert.equal((await act('exchange','bac-minh-pendant',1,selected,{map:'tong-mon',x:0,y:0})).status,409);
  assert.equal((await act('exchange','bac-minh-pendant',1,undefined,tideExchange)).status,409);
  assert.equal((await act('exchange','bac-minh-pendant',1,selected,tideExchange)).status,200);
  let equipment=who.read().progress.equipment;
  assert.ok(equipment.inventory.includes(good));
  assert.ok(!equipment.inventory.includes(selected));
  assert.equal(equipment.enhancements['hoang-bac-minh-pendant'],6);
  const result=await act('salvage','hoang-bac-minh-pendant',2);
  assert.equal(result.status,200);
  assert.equal(result.result.gifts.find(gift=>gift.id==='linh-thiet').count,10);
  assert.equal((await act('transfer',oldBoots,3,good)).status,409);
  assert.equal((await act('transfer',oldBoots,3,boots)).status,200);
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
