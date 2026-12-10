import {kheDrillSite,nearKheDrill} from '../src/maps/khe-truc-drill.js';
import {sharedPveMaps} from '../src/maps/shared-pve.js';
import {smithSupplies} from '../src/characters/smith-supplies.js';
import {huntLookById,huntCosmetics,huntLookKey} from '../src/characters/hunt-cosmetics.js';
import {practiceCultivation} from '../src/characters/intro-cultivation.js';
import {harvestSites,nearTideExchange} from '../src/maps/harvest-sites.js';
import {fieldSupplyById} from '../src/characters/field-supplies.js';
import {learnedPlanKey,relicIds,studyPlans} from '../src/characters/collections.js';
import {lootExchanges, lootSources, rollLoot} from '../src/characters/loot-catalog.js';
import {bagFreeSlots, canUseEquipment, getEnhancementLevel, equipmentMaterials, getEquipmentItem, newItemInstanceId} from '../src/characters/equipment.js';
import {forgeBoosters} from '../src/characters/equipment-crafting.js';
import {restorePlayer,snapshotPlayer} from '../src/characters/player-save.js';
import {addWorldBossDamage,saveWorldBoss,worldBossContributions} from './world-boss.mjs';
import {finishDungeonRun,saveDungeonPosition} from './party-dungeons.mjs';

export const sqliteLootSchema=`
  create table if not exists loot_receipts (
    account_id integer not null references accounts(id) on delete cascade,
    event_id text not null,
    source text not null,
    window_key text not null,
    rolled_at integer not null,
    claimed_at integer,
    gifts text not null,
    primary key(account_id,event_id)
  ) strict;
  create index if not exists loot_receipts_window on loot_receipts(account_id,source,window_key);
`;

const query=(sql,...params)=>({sql,params});
const materialIds=new Set([...equipmentMaterials,...forgeBoosters].map(({id})=>id));
const dayAt=now=>new Date(now+7*60*60*1000).toISOString().slice(0,10);
function mergeGifts(rows) {
  const result=new Map();
  for (const row of rows) for (const gift of JSON.parse(row.gifts)) {
    const existing=result.get(gift.id);
    if (existing && !gift.id.startsWith('gear:')) existing.count+=gift.count;
    else result.set(gift.id,{...gift});
  }
  return [...result.values()];
}

function displayReceipts(rows) {
  const grouped=new Map(), separate=[];
  for (const row of rows) {
    const gifts=JSON.parse(row.gifts);
    if (!lootSources[row.source]?.separate || gifts.some(({id})=>id.startsWith('gear:'))) {
      separate.push({id:row.event_id,source:row.source,gifts,at:Number(row.rolled_at)});
      continue;
    }
    if (!grouped.has(row.source)) grouped.set(row.source,[]);
    grouped.get(row.source).push(row);
  }
  for (const [source,entries] of grouped) separate.push({id:'group:'+source,source,gifts:mergeGifts(entries),at:Number(entries[0].rolled_at)});
  return separate.sort((a,b)=>a.at-b.at);
}

export function* putLoot(accountId,eventId,sourceId,now,windowKey=dayAt(now)) {
  const source=lootSources[sourceId];
  if (!source || accountId==null) return;
  const [account]=yield query('select id from @accounts where id=? @lock',accountId);
  if (!account) return;
  const [prior]=yield query('select event_id from @loot_receipts where account_id=? and event_id=?',accountId,eventId);
  if (prior) return;
  if (source.limit) {
    const [row]=yield query('select count(*) as total from @loot_receipts where account_id=? and source=? and window_key=?',
      accountId,sourceId,windowKey);
    if (Number(row.total)>=source.limit) return;
  }
  const gifts=rollLoot(source);
  yield query('insert into @loot_receipts (account_id,event_id,source,window_key,rolled_at,claimed_at,gifts) values (?,?,?,?,?,?,?)',
    accountId,eventId,sourceId,windowKey,now,gifts.length?null:now,JSON.stringify(gifts));
}

export function* lootView(accountId,now=Date.now()) {
  const rows=yield query(`select event_id,source,gifts,rolled_at from @loot_receipts
    where account_id=? and claimed_at is null order by rolled_at,event_id`,accountId);
  const [used]=yield query('select count(*) as total from @loot_receipts where account_id=? and source=? and window_key=?',
    accountId,'kun-boss',dayAt(now));
  return {receipts:displayReceipts(rows),kunLeft:Math.max(0,lootSources['kun-boss'].limit-Number(used.total))};
}

function* dungeonRecipients(runId,ids) {
  const entered=yield query('select account_id from @dungeon_run_members where run_id=? and entered_at is not null',runId);
  const eligible=new Set(entered.map(({account_id})=>Number(account_id)));
  return [...new Set(ids)].filter(id=>eligible.has(id)).sort((a,b)=>a-b);
}

export function* rewardHuntDefeat(source,event,ids,now) {
  for (const id of [...new Set(ids)].sort((a,b)=>a-b)) yield* putLoot(id,event,source,now);
}

export function* rewardBatDefeat(runId,encounter,ids,now) {
  for (const id of yield* dungeonRecipients(runId,ids)) yield* putLoot(id,`bat:${runId}:${encounter}`,'ice-bat',now,runId);
}

export function* settleIceDungeon(runId,ids,now) {
  for (const id of yield* dungeonRecipients(runId,ids)) yield* putLoot(id,`clear:${runId}`,'ice-boss',now,runId);
  yield* finishDungeonRun(runId,now);
}

export function* persistBossLoot(bossId,state,batches,defeats,now) {
  for (const {lifeId,entries} of batches) yield* addWorldBossDamage(bossId,lifeId,entries);
  for (const {lifeId,at} of defeats) {
    const contributions=yield* worldBossContributions(bossId,lifeId);
    const ids=contributions.filter(({damage})=>damage>=lootSources['kun-boss'].minDamage)
      .map(({accountId})=>accountId).sort((a,b)=>a-b);
    for (const id of ids) yield* putLoot(id,`boss:${bossId}:${lifeId}`,'kun-boss',at);
  }
  yield* saveWorldBoss(bossId,state,now);
}

const failure=(message,status=409)=>({status,message});

function addGifts(player,gifts) {
  const gear=gifts.filter(({id})=>id.startsWith('gear:'));
  if (bagFreeSlots(player.equipment)<gear.length) return failure('Túi đồ đã đầy. Hãy dọn túi để nhận trang bị.');
  const items=[];
  for (const {id,count} of gifts) {
    if (id==='linh-thach') player.currency.linhThach+=count;
    else if (id==='alchemy:frost') player.cultivation.initiation.alchemy.materials.frost+=count;
    else if (id.startsWith('gear:')) {
      const item=getEquipmentItem(id.slice(5));
      if (!item || count!==1) throw new Error('Trang bị thưởng không tồn tại: '+id);
      const instance=newItemInstanceId(player.equipment.inventory,item.id);
      player.equipment.inventory.push(instance);
      items.push(getEquipmentItem(instance));
    } else {
      if (!materialIds.has(id)) throw new Error('Vật phẩm thưởng không tồn tại: '+id);
      player.equipment.materials[id]=(player.equipment.materials[id]??0)+count;
    }
  }
  return {status:200,items};
}

// The account store owns the transaction and the account write lock.
export function* applyLoot(accountId,saved,{action,id,revision,live,targetId},now) {
  if (!saved.progress) return failure('Hãy tạo nhân vật trước.');
  if (revision!==saved.revision) return failure('Tiến độ đã thay đổi. Hãy tải lại game.');
  const {player,location}=restorePlayer(saved.progress);
  let destination=location;
  let gifts,exchange,claimedIds,marker,supply,exchangeSource;
  const spend=(id,count)=>{ player.equipment.materials[id]-=count; };
  if (action==='harvest') {
    const site=harvestSites.find(site=>site.id===id);
    const drill=id===kheDrillSite;
    const near=drill ? nearKheDrill(live?.map,live) :
      site && live?.map===site.map && Math.hypot(live.x-site.x,live.y-site.y)<=40;
    if (!near) return failure('Hãy đến gần điểm thu thập.');
    if (drill && !live.kheDrillPassed) {
      return failure('Hãy lướt né đường kiếm rồi chém phản kích vào bia.');
    }
    if (id==='truc-vot' && player.journeys['vong-trieu']?.stage!=='done') {
      return failure('Hãy giúp người giữ đập và khảo sát Chuông Trấn Triều trước.');
    }
    const [prior]=yield query('select max(rolled_at) as last from @loot_receipts where account_id=? and source=?',accountId,'harvest:'+id);
    if (prior.last!==null && Number(prior.last)+site.cooldown>now) {
      return failure(Number.isFinite(site.cooldown)?'Điểm thu thập đang hồi lại.':'Bạn đã thu thập di vật hoặc bản vẽ ở đây.');
    }
    marker='harvest:'+id;
    gifts=site.gifts;
  } else if (action==='brew') {
    supply=fieldSupplyById.get(id);
    if (!supply || !player.cultivation.initiation.learned) return failure('Hãy học pháp quyết trước khi luyện.');
    const materials=player.cultivation.initiation.alchemy.materials;
    const stock=key=>key==='herb'?materials.herb:player.equipment.materials[key]??0;
    if (Object.entries(supply.costs).some(([key,num])=>stock(key)<num)) return failure('Chưa đủ nguyên liệu luyện.');
    for (const [key,num] of Object.entries(supply.costs)) {
      if (key==='herb') materials.herb-=num;
      else spend(key,num);
    }
    gifts=[{id:supply.id,name:supply.name,count:1}];
  } else if (action==='smith') {
    const recipe=smithSupplies.find(recipe=>recipe.id===id && recipe.costs);
    if (!recipe || Object.entries(recipe.costs).some(([key,num])=>(player.equipment.materials[key]??0)<num)) {
      return failure('Chưa đủ vật tư rèn.');
    }
    for (const [key,num] of Object.entries(recipe.costs)) spend(key,num);
    gifts=[{id,name:recipe.name,count:1}];
  } else if (action==='salvage' || action==='transfer') {
    const source=getEquipmentItem(id);
    if (!source || !player.equipment.inventory.includes(id)) return failure('Trang bị không còn trong túi.');
    if (player.equipment.equipped[source.slot]===id) return failure('Tháo món đang mặc trước.');
    const level=getEnhancementLevel(player.equipment,id);
    if (action==='transfer') {
      const target=getEquipmentItem(targetId);
      if (!target || id===targetId || source.slot!==target.slot || !player.equipment.inventory.includes(targetId)) {
        return failure('Hãy chọn hai món cùng ô trang bị.');
      }
      if (!player.equipment.materials['an-chuyen-ren']) return failure('Cần 1 Ấn Chuyển Rèn.');
      const next=Math.floor(level*.75);
      if (next<=getEnhancementLevel(player.equipment,targetId)) return failure('Món đích đã đạt cấp rèn tương đương hoặc cao hơn.');
      spend('an-chuyen-ren',1);
      delete player.equipment.enhancements[id];
      player.equipment.enhancements[targetId]=next;
      gifts=[];
    } else {
      player.equipment.inventory.splice(player.equipment.inventory.indexOf(id),1);
      delete player.equipment.enhancements[id];
      gifts=[{id:'vun-linh-thiet',name:'Vụn Linh Thiết',count:{ha:2,trung:3,thuong:4,cuc:5}[source.gradeId]}];
    }
  } else if (action==='study') {
    const plan=studyPlans.find(plan=>plan.id===id);
    if (!plan || !player.equipment.materials[id]) return failure('Bạn chưa có bản vẽ này.');
    const key=learnedPlanKey(id);
    if (player.equipment.materials[key]) return failure('Bạn đã học bản vẽ này.');
    player.equipment.materials[key]=1;
    spend(id,1);
    gifts=[];
  } else if (action==='collection') {
    if (id!=='tang-van-cac' || live?.map!=='tong-mon' || Math.hypot(live.x-3490,live.y-573)>55 ||
        !relicIds.every(relic=>player.equipment.materials[relic])) return failure('Mang đủ bốn di vật tới Thủ các tại Tàng Vân Các.');
    marker='collection:'+id;
    const [prior]=yield query('select 1 as found from @loot_receipts where account_id=? and source=?',accountId,marker);
    if (prior) return failure('Bạn đã nhận thưởng bộ sưu tầm.');
    gifts=[{id:'linh-thach',name:'Linh Thạch',count:75}];
  } else if (action==='appearance') {
    const look=huntLookById.get(id);
    if (!look || !player.equipment.materials[id]) return failure('Bạn chưa mở ngoại hình này.');
    const equipped=player.equipment.materials[huntLookKey(id)]===1;
    for (const candidate of huntCosmetics) if (candidate.slot===look.slot) delete player.equipment.materials[huntLookKey(candidate.id)];
    if (!equipped) player.equipment.materials[huntLookKey(id)]=1;
    gifts=[];
  } else if (action==='use') {
    supply=fieldSupplyById.get(id);
    if (!supply || !player.equipment.materials[id] || !live?.useAllowed) return failure('Chưa thể dùng vật phẩm lúc này.');
    const kind=['hp','qi','stamina','bleed','cold','heat','poison'].includes(supply.effect)?'combat':'utility';
    marker='use:'+kind;
    const [prior]=yield query('select max(rolled_at) as last from @loot_receipts where account_id=? and source=?',accountId,marker);
    const cooldown=kind==='combat'?30_000:45_000;
    if (prior.last!==null && Number(prior.last)+cooldown>now) return failure('Vật phẩm đang hồi chiêu.');
    if (supply.effect==='cultivation' && !practiceCultivation(player,12,true)) return failure('Tu vi đã đầy hoặc chưa thể tĩnh tu.');
    if (supply.effect==='entrance') {
      const spawn=sharedPveMaps.get(live.map)?.spawn;
      if (!spawn) return failure('Chỉ dùng được trong bí cảnh hoặc Biển Bắc Minh.');
      destination={map:live.map,x:spawn[0],y:spawn[1]};
      if (live.runId) yield* saveDungeonPosition(live.runId,accountId,destination);
    }
    spend(id,1);
    gifts=[];
  } else if (action==='claim') {
    const group=id.startsWith('group:')?id.slice(6):undefined;
    if (group && !lootSources[group]?.separate) return failure('Nhóm thưởng không hợp lệ.',400);
    const rows=yield group
      ? query('select event_id,gifts from @loot_receipts where account_id=? and source=? and claimed_at is null',accountId,group)
      : query('select event_id,gifts from @loot_receipts where account_id=? and event_id=? and claimed_at is null',accountId,id);
    if (!rows.length) return failure('Phần thưởng đã nhận hoặc chưa có.');
    gifts=mergeGifts(rows);
    claimedIds=rows.map(({event_id})=>event_id);
  } else {
    exchange=lootExchanges.find(option=>option.id===id);
    if (!exchange) return failure('Món đổi không hợp lệ.',400);
    if (exchange.cost.id==='vay-con-to' && !nearTideExchange(live?.map,live,52)) {
      return failure('Hãy đến quầy đổi Bắc Minh tại Trấn Vọng Triều.');
    }
    if (exchange.unique && player.equipment.materials[exchange.gift.id]) return failure('Bạn đã có phần thưởng này.');
    if ([exchange.cost,exchange.extra].filter(Boolean).some(({id,count})=>(player.equipment.materials[id]??0)<count)) {
      return failure('Bạn chưa đủ nguyên liệu để đổi.');
    }
    if (exchange.requires) {
      const target=getEquipmentItem(exchange.gift.id.slice(5));
      if (!canUseEquipment(player.tier,target)) return failure('Cần đạt Trúc Cơ tầng 1 để nâng đồ Bắc Minh.');
      exchangeSource=player.equipment.inventory.find(itemId=>{
        const item=getEquipmentItem(itemId);
        return item?.blueprintId===exchange.requires;
      });
      if (!exchangeSource) return failure('Cần một món Vọng Triều cùng ô để nâng.');
    }
    gifts=[exchange.gift];
  }
  const sourceIndex=exchangeSource ? player.equipment.inventory.indexOf(exchangeSource) : -1;
  if (sourceIndex>=0) player.equipment.inventory.splice(sourceIndex,1);
  const added=addGifts(player,gifts);
  if (added.status!==200) return added;
  if (exchangeSource) {
    const upgraded=added.items[0];
    const level=player.equipment.enhancements[exchangeSource]??0;
    delete player.equipment.enhancements[exchangeSource];
    if (level>1) player.equipment.enhancements[upgraded.id]=Math.floor(level*.75);
    if (player.equipment.equipped[upgraded.slot]===exchangeSource) player.equipment.equipped[upgraded.slot]=upgraded.id;
  }
  if (exchange) {
    spend(exchange.cost.id,exchange.cost.count);
    if (exchange.extra) spend(exchange.extra.id,exchange.extra.count);
  }
  if (marker) yield query('insert into @loot_receipts values (?,?,?,?,?,?,?)',
    accountId,`${marker}:${now}`,marker,dayAt(now),now,now,'[]');
  for (const event of claimedIds??[]) yield query('update @loot_receipts set claimed_at=? where account_id=? and event_id=?',now,accountId,event);
  return {status:200,progress:snapshotPlayer(player,destination),result:{gifts,items:added.items,action,id,
    ...(action==='use' && {effect:supply.effect})},cultivation:player.cultivation};
}
