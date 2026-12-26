import {trialById,trialModes} from '../src/maps/trials.js';
import {difficultyModes,dailyChests} from '../src/maps/dungeons.js';
import {managePet} from './linh-thu.mjs';
import {isCraneProof,recordCraneHunt,findCraneProof,retireCraneProofs} from './crane-proof-store.mjs';
import {kheDrillSite,nearKheDrill} from '../src/maps/khe-truc-drill.js';
import {sharedPveMaps} from '../src/maps/shared-pve.js';
import {smithSupplies} from '../src/characters/smith-supplies.js';
import {huntLookById,huntCosmetics,huntLookKey} from '../src/characters/hunt-cosmetics.js';
import {craneSites,craneJourney,activeCraneRecord,wildCraneSite} from '../src/characters/crane.js';
import {applyCraneAction} from './crane-progress.mjs';
import {applyGroundAction} from './ground-progress.mjs';
import {groundByKind,groundBranches} from '../src/characters/mount-stable.js';
import {rollPet} from '../src/characters/pet-eggs.js';
import {practiceCultivation} from '../src/characters/intro-cultivation.js';
import {harvestSites,nearTideExchange,isNearItemPoint,relicCounter,relicCounterRange} from '../src/maps/harvest-sites.js';
import {fieldSupplyById,supplyEffectBase} from '../src/characters/field-supplies.js';
import {learnedPlanKey,relicIds,studyPlans} from '../src/characters/collections.js';
import {realmAllows} from '../src/characters/realm.js';
import {cultivationTiers} from '../src/characters/cultivation-tiers.js';
import {lootExchanges, lootSources, rollLoot, foundationDrops, foundationGifts} from '../src/characters/loot-catalog.js';
import {alchemyMaterials, failureRefund, fieldBrewChance} from '../src/characters/alchemy.js';
import {getEnhancementLevel, equipmentMaterials, getEquipmentItem} from '../src/characters/equipment.js';
import {decomposeEquipment,forgeBoosters} from '../src/characters/equipment-crafting.js';
import {restorePlayer,snapshotPlayer} from '../src/characters/player-save.js';
import {randomInt} from 'node:crypto';
import {comprehendSwordSkill} from '../src/skills/sword-study.js';
import {domainScroll,drawScrolls,scrollRules} from '../src/skills/tuyet-hoc.js';
import {comprehensionJourney} from '../src/skills/comprehension.js';
import {addWorldBossDamage,loadWorldBossResult,saveWorldBossResult,saveWorldBoss,worldBossContributions} from './world-boss.mjs';
import {dungeonDay} from './dungeon-admission.mjs';
import {admission,usedChests,consumeChest,finishDungeonRun,saveDungeonPosition} from './party-dungeons.mjs';
import {purgeDaily,recordDaily} from './daily-store.mjs';
import {lootDailyEvent} from '../src/quests/daily-quests.js';
import {chapterOneKey,finishPetQuest} from '../src/quests/chapter-one.js';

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
  create index if not exists loot_receipts_claimed on loot_receipts(claimed_at) where claimed_at is not null;
  create unique index if not exists loot_pvp_pair on loot_receipts(event_id) where source='pvp-victory' and event_id like 'pvp-pair:%';
  create table if not exists loot_action_clock (
    account_id integer not null references accounts(id) on delete cascade,
    source text not null,
    used_at integer not null,
    primary key(account_id,source)
  ) strict;
  insert into loot_action_clock(account_id,source,used_at)
    select account_id,source,max(rolled_at) from loot_receipts
    where source like 'harvest:%' or source like 'collection:%' or source like 'use:%'
    group by account_id,source
    on conflict(account_id,source) do update set used_at=max(excluded.used_at,loot_action_clock.used_at);
  delete from loot_receipts where source like 'harvest:%' or source like 'collection:%' or source like 'use:%';
`;

const query=(sql,...params)=>({sql,params});
// Tinh ngũ hành và Lôi Tủy chỉ rơi cho người đã Trúc Cơ.
const foundationTiers=new Set(cultivationTiers.filter(tier=>tier.realmId==='truc-co').map(tier=>tier.id));
const materialIds=new Set([...equipmentMaterials,...forgeBoosters].map(({id})=>id));
const retiredPlans=new Set(studyPlans.filter(plan=>plan.retired).map(plan=>plan.id));
// Quà chờ nhận từ trước có thể chứa món đã bỏ khỏi game, ví dụ nguyên liệu linh thú cũ.
const grantable=id=>id==='linh-thach' || id==='root-fragment' || materialIds.has(id) || id.startsWith('alchemy:') && Object.hasOwn(alchemyMaterials,id.slice(8));
const availableGifts=row=>JSON.parse(row.gifts).filter(({id})=>grantable(id) && !retiredPlans.has(id));

export const dayAt=now=>new Date(now+7*60*60*1000).toISOString().slice(0,10);
function mergeGifts(rows) {
  const result=new Map();
  for (const row of rows) for (const gift of availableGifts(row)) {
    const existing=result.get(gift.id);
    if (existing) existing.count+=gift.count;
    else result.set(gift.id,{...gift});
  }
  return [...result.values()];
}

function displayReceipts(rows) {
  const grouped=new Map(), separate=[];
  for (const row of rows) {
    const gifts=availableGifts(row);
    if (!gifts.length) continue;
    if (!lootSources[row.source]?.separate) {
      separate.push({id:row.event_id,source:row.source,gifts,at:Number(row.rolled_at)});
      continue;
    }
    if (!grouped.has(row.source)) grouped.set(row.source,[]);
    grouped.get(row.source).push(row);
  }
  for (const [source,entries] of grouped) separate.push({id:'group:'+source,source,gifts:mergeGifts(entries),at:Number(entries[0].rolled_at)});
  return separate.sort((a,b)=>a.at-b.at);
}

export function* putLoot(accountId,eventId,sourceId,now,windowKey,{markerOnly=false,mutant=false,table,mode=0}={}) {
  const source=lootSources[sourceId];
  if (!source || accountId==null) return;
  windowKey??=source.window==='hour' ? 'hour:'+Math.floor(now/3_600_000) : dayAt(now);
  const [account]=yield query('select id from @accounts where id=? @lock',accountId);
  if (!account) return;
  const [prior]=yield query('select event_id from @loot_receipts where account_id=? and event_id=?',accountId,eventId);
  if (prior) return;
  if (source.limit) {
    const [row]=yield query('select count(*) as total from @loot_receipts where account_id=? and source=? and window_key=?',
      accountId,sourceId,windowKey);
    if (Number(row.total)>=source.limit) return;
  }
  const gifts=markerOnly?[]:rollLoot(table??source).map(gift=>mutant ? {...gift,count:gift.count*2} : gift);
  if (!markerOnly && foundationDrops(source).length) {
    const [character]=yield query('select tier from @characters where account_id=?',accountId);
    if (foundationTiers.has(character?.tier)) gifts.push(...foundationGifts(source,mode));
  }
  yield query('insert into @loot_receipts (account_id,event_id,source,window_key,rolled_at,claimed_at,gifts) values (?,?,?,?,?,?,?)',
    accountId,eventId,sourceId,windowKey,now,gifts.length?null:now,JSON.stringify(gifts));
  // Nhật Vụ: chỉ phần thưởng máy chủ vừa ghi mới được tính tiến độ (đúng một lần cho mỗi sự kiện).
  const daily=lootDailyEvent(sourceId);
  if (daily) yield* recordDaily(accountId,'loot:'+eventId,daily,now);
  // Danh sách đồ vừa quay (có thể rỗng). undefined nghĩa là không ghi: đã ghi trước đó hoặc hết lượt.
  return gifts;
}

export function* purgeLoot(now=Date.now()) {
  const cutoff=now-30*24*60*60_000;
  yield query('delete from @loot_receipts where claimed_at<?',cutoff);
  yield* purgeDaily(now);
}

// Tàn Quyển Kiếm Vực: máy chủ xếp hạng, lọc người còn lượt trong ngày rồi mới quay.
// Ai được tính cũng ghi một dòng, kể cả không trúng, để đếm đủ số trận mỗi ngày.
export function* rewardTideScrolls(event,ranked,now,roll=Math.random) {
  const ids=[...new Set(ranked)], left=new Set();
  for (const id of ids.slice().sort((a,b)=>a-b)) {
    const [account]=yield query('select id from @accounts where id=? @lock',id);
    if (!account) continue;
    const [row]=yield query('select count(*) as total from @loot_receipts where account_id=? and source=? and window_key=?',id,'tide-scroll',dayAt(now));
    const [prior]=yield query('select event_id from @loot_receipts where account_id=? and event_id=?',id,event);
    if (!prior && Number(row.total)<scrollRules.daily) left.add(id);
  }
  const entrants=ids.filter(id=>left.has(id)), winners=new Set(drawScrolls(entrants,roll));
  const table={guaranteed:[{id:domainScroll,name:'Tàn Quyển Kiếm Vực',count:1}]};
  const results=[];
  for (const id of ids.slice().sort((a,b)=>a-b)) {
    const won=winners.has(id);
    const gifts=left.has(id) ? yield* putLoot(id,event,'tide-scroll',now,undefined,won ? {table} : {markerOnly:true}) : undefined;
    results.push({accountId:id,source:'tide-scroll',event,gifts:gifts??null});
  }
  return results;
}

export function* rewardPvpVictory(winner,loser,now) {
  const lower=Math.min(winner,loser),upper=Math.max(winner,loser);
  if (lower===upper) return;
  const [account]=yield query('select id from @accounts where id=? @lock',lower);
  if (!account) return;
  const event='pvp-pair:'+dayAt(now)+':'+lower+':'+upper;
  const [prior]=yield query("select 1 as found from @loot_receipts where source='pvp-victory' and (event_id=? or (account_id=? and event_id=?) or (account_id=? and event_id=?))",
    event,lower,'pvp:'+dayAt(now)+':'+upper,upper,'pvp:'+dayAt(now)+':'+lower);
  if (!prior) yield* putLoot(winner,event,'pvp-victory',now);
}

export function* lootView(accountId,now=Date.now()) {
  const rows=yield query(`select event_id,source,gifts,rolled_at from @loot_receipts
    where account_id=? and claimed_at is null and source not like 'crane-proof:%' order by rolled_at,event_id`,accountId);
  const hour='hour:'+Math.floor(now/3600000),day=dayAt(now);
  const totals=yield query(`select source,window_key,count(*) as n from @loot_receipts
    where account_id=? and window_key in (?,?) group by source,window_key`,accountId,hour,day);
  const remaining={};
  for(const [key,{limit,window}] of Object.entries(lootSources)){
    if(!limit||window==='run')continue;
    const row=totals.find(r=>r.source===key&&r.window_key===(window==='hour'?hour:day));
    remaining[key]={limit,left:Math.max(0,limit-Number(row?.n??0))};
  }
  const [record]=yield admission(accountId);
  const chestsLeft=dailyChests-(record?.day===dungeonDay(now)?Number(record.used):0);
  return {receipts:displayReceipts(rows),kunLeft:remaining['kun-boss'].left,remaining,chestsLeft};
}

function* dungeonRecipients(runId,ids) {
  const entered=yield query('select account_id from @dungeon_run_members where run_id=? and entered_at is not null and eliminated_at is null',runId);
  const eligible=new Set(entered.map(({account_id})=>Number(account_id)));
  return [...new Set(ids)].filter(id=>eligible.has(id)).sort((a,b)=>a-b);
}

// Ghi thưởng cho từng người và trả về đồ vừa rơi để báo họ:
// {accountId,source,event,gifts}; gifts null là đã hết lượt thưởng trong khung giờ hoặc ngày.
function* rewardEach(ids,source,event,now,windowKey,mutant=false) {
  const results=[];
  for (const id of ids) {
    const gifts=yield* putLoot(id,event,source,now,windowKey,{mutant});
    if (!gifts) {
      const [existing]=yield query('select event_id from @loot_receipts where account_id=? and event_id=?',id,event);
      if (existing) continue;
    }
    results.push({accountId:id,source,event,gifts:gifts??null});
  }
  return results;
}

export function* rewardHuntDefeat(source,event,ids,now,crane,mutant=false) {
  const results=yield* rewardEach([...new Set(ids)].sort((a,b)=>a-b),source,event,now,undefined,mutant);
  if (crane) yield* recordCraneHunt(crane,event,now);
  return results;
}

export function* rewardBatDefeat(runId,encounter,ids,now) {
  const eligible=[];
  const start=Date.parse(dayAt(now)+'T00:00:00+07:00');
  for (const id of yield* dungeonRecipients(runId,ids)) {
    if ((yield* usedChests(id,now))>=dailyChests) continue;
    // Free retries must not turn a failed room into unlimited bat drops.
    const [row]=yield query("select count(*) as n from @loot_receipts where account_id=? and source='ice-bat' and rolled_at>=? and rolled_at<?",id,start,start+86400000);
    if (Number(row.n)<dailyChests*lootSources['ice-bat'].limit) eligible.push(id);
  }
  return yield* rewardEach(eligible,'ice-bat',`bat:${runId}:${encounter}`,now,runId);
}

export function* settleIceDungeon(runId,ids,now,localAdminId) {
  const [run]=yield query('select dungeon_id from @dungeon_runs where id=? and completed_at is null @lock',runId);
  if (!run) return [];
  const [rules]=yield query('select mode from @dungeon_rules where run_id=?',runId);
  const mode=rules?.mode??0, config=difficultyModes[mode];
  const trial=trialById.has(run.dungeon_id);
  const results=[],source=trial?run.dungeon_id:'ice-boss',event='clear:'+runId,base=lootSources[source];
  for (const accountId of yield* dungeonRecipients(runId,ids)) {
    const used=yield* usedChests(accountId,now);
    let gifts=null, first=false;
    if (accountId===localAdminId || used<dailyChests) {
      const [prior]=yield query('select mode from @dungeon_clears where account_id=? and dungeon_id=? and mode=?',accountId,run.dungeon_id,mode);
      const table={...base,
        guaranteed:base.guaranteed.map(g=>!prior && g.id==='linh-thach'?{...g,count:g.count+config.first}:g),
        bonus:base.bonus.map(g=>g.flat?g:({...g,odds:g.odds*(trial?trialModes[mode].rare:config.rare)}))};
      gifts=yield* putLoot(accountId,event,source,now,runId,{table,mode});
      if (!gifts) continue;
      first=!prior;
      if (!prior) yield query('insert into @dungeon_clears (account_id,dungeon_id,mode) values (?,?,?)',accountId,run.dungeon_id,mode);
      if(accountId!==localAdminId)yield* consumeChest(accountId,now,used);
    }
    // Số rương còn lại trong ngày và thưởng lần đầu, để bảng kết toán nói rõ.
    results.push({accountId,source,event,gifts,first,left:Math.max(0,dailyChests-used-(gifts && accountId!==localAdminId?1:0))});
  }
  yield* finishDungeonRun(runId,now);
  return results;
}

export function* persistBossLoot(bossId,state,batches,defeats,now) {
  const rewards=[];
  for (const {lifeId,entries} of batches) yield* addWorldBossDamage(bossId,lifeId,entries);
  for (const {lifeId,at} of defeats) {
    const contributions=yield* worldBossContributions(bossId,lifeId,{names:true});
    yield* saveWorldBossResult(bossId,{lifeId,at,entries:contributions});
    const threshold=lootSources['kun-boss'].minDamage;
    const damageByAccount=new Map(contributions.map(({accountId,damage})=>[accountId,Math.floor(damage)]));
    const event=`boss:${bossId}:${lifeId}`;
    const ids=contributions.filter(({damage})=>damage>=threshold)
      .map(({accountId})=>accountId).sort((a,b)=>a-b);
    const rewarded=yield* rewardEach(ids,'kun-boss',event,at);
    rewards.push(...rewarded.map(result=>({...result,damage:damageByAccount.get(result.accountId)})));
    for (const {accountId,damage} of contributions) {
      if (damage<threshold) rewards.push({accountId,source:'kun-boss',event,gifts:[],damage:Math.floor(damage),ineligible:true});
    }
  }
  yield* saveWorldBoss(bossId,state,now);
  return {rewards,result:defeats.length ? yield* loadWorldBossResult(bossId) : undefined};
}

const failure=(message,status=409)=>({status,message});

class LootContextChanged extends Error {}

export function verifyLootCommit(command) {
  if ((command.validateUse && !command.validateUse()) || (command.validateCapture && !command.validateCapture())) {
    throw new LootContextChanged();
  }
}

export function lootTransactionError(error) {
  if (error instanceof LootContextChanged) return failure('Trạng thái đã đổi. Hãy thử lại.');
  throw error;
}

export function grantGifts(player,gifts) {
  for (const {id,count} of gifts) {
    if (id==='linh-thach') player.currency.linhThach+=count;
    else if (id.startsWith('alchemy:') && Object.hasOwn(alchemyMaterials,id.slice(8))) {
      const materials=player.cultivation.initiation.alchemy.materials;
      materials[id.slice(8)]=(materials[id.slice(8)]??0)+count;
    }
    else if (id==='root-fragment') player.cultivation.initiation.rootFragments=(player.cultivation.initiation.rootFragments??0)+count;
    else {
      if (!materialIds.has(id)) throw new Error('Vật phẩm thưởng không tồn tại: '+id);
      player.equipment.materials[id]=(player.equipment.materials[id]??0)+count;
    }
  }
}

// The account store owns the transaction and the account write lock.
export function* applyLoot(accountId,saved,{action,id,ids,revision,live,targetId,birdId,validateUse,validateCapture,captureProfile,getLive,amount,allocations},now) {
  if (!saved.progress) return failure('Hãy tạo nhân vật trước.');
  if (revision!==saved.revision) return failure('Tiến độ đã thay đổi. Hãy tải lại game.');
  if (getLive) live=getLive();
  const {player,location}=restorePlayer(saved.progress);
  const branch=groundByKind(action);
  if ((branch || action==='crane') && !realmAllows(player,'mounts')) return failure('Linh thú mở từ Luyện Khí 4.',403);
  let destination=location;
  let gifts,claimedIds,marker,supply,message,training,released,comprehension,brewed,born;
  const spend=(id,count)=>{ player.equipment.materials[id]-=count; };
  if ((action==='crane'||branch) && id.startsWith('pet-')) {
    if(id==='pet-revive' && live?.restingPet!==birdId) return failure('Chỉ dùng đan khi linh thú đang hồi phục.');
    const result=managePet(player,branch,id.slice(4),birdId,targetId);
    if(result.error) return failure(result.error);
    message=result.message;
    gifts=[];
  } else if (action==='crane') {
    const site=craneSites.find(point=>point.id===id);
    if (site && !isNearItemPoint(site,live?.map,live)) return failure('Hãy đến đúng điểm tương tác ở Khe Trúc.');
    if (wildCraneSite(id) && !validateCapture?.()) return failure('Đã hủy thuần hóa Hạc.');
    if (id==='hac-bai-lau') {
      marker='crane:forage';
      const [prior]=yield query('select used_at as last from @loot_action_clock where account_id=? and source=?',accountId,marker);
      if (prior && Number(prior.last)+20_000>now) return failure('Bãi lau đang hồi lại.');
    }
    const active=activeCraneRecord(player);
    if (birdId!==undefined && birdId!==active?.id) return failure('Bạn đã đổi Hạc. Hãy thao tác lại.');
    const pending=active && isCraneProof(id)?yield* findCraneProof(accountId,id,active.id):undefined;
    const result=applyCraneAction(player,{id,live,targetId,proof:pending?.proof,captureProfile,amount,allocations});
    if (result.error) return failure(result.error);
    ({gifts,message,training,released}=result);
    claimedIds=pending?.events;
  } else if (branch) {
    if (id==='hatch') captureProfile=rollPet(randomInt);
    else if (birdId!==undefined && birdId!==branch.activeRecord(player)?.id) return failure(`Bạn đã đổi ${branch.label}. Hãy thao tác lại.`);
    const result=applyGroundAction(branch,player,{id,live,targetId,captureProfile,amount,allocations});
    if (result.error) return failure(result.error);
    ({gifts,message,born}=result);
  } else if (action==='harvest') {
    const site=harvestSites.find(site=>site.id===id);
    const drill=id===kheDrillSite;
    const near=drill ? nearKheDrill(live?.map,live) :
      site && isNearItemPoint(site,live?.map,live);
    if (!near) return failure('Hãy đến gần điểm thu thập.');
    // Alchemy inventory is persisted only after learning the introductory art.
    if (!player.cultivation.initiation.learned && site.gifts.some(gift=>gift.id.startsWith('alchemy:'))) {
      return failure('Hãy học pháp quyết trước khi hái dược liệu.');
    }
    if (drill && !live.kheDrillPassed) {
      return failure('Hãy lướt né đường kiếm rồi chém phản kích vào bia.');
    }
    if (id==='truc-vot' && player.journeys['vong-trieu']?.stage!=='done') {
      return failure('Hãy giúp người giữ đập và khảo sát Chuông Trấn Triều trước.');
    }
    const [prior]=yield query('select used_at as last from @loot_action_clock where account_id=? and source=?',accountId,'harvest:'+id);
    if (prior && Number(prior.last)+site.cooldown>now) {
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
    const success=Math.random()<fieldBrewChance(player,supply), refund={};
    for (const [key,num] of Object.entries(supply.costs)) {
      const back=success?0:Math.floor(num*failureRefund);
      if (back) refund[key]=back;
      if (key==='herb') materials.herb-=num-back;
      else spend(key,num-back);
    }
    brewed={success,count:success?1:0,refund};
    gifts=success?[{id:supply.id,name:supply.name,count:1}]:[];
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
      const dismantled=decomposeEquipment(player,id);
      if (!dismantled) return failure('Món này không thể phân rã.');
      gifts=[];
      return {status:200,progress:snapshotPlayer(player,location),result:{action,id,items:[],
        gifts:Object.entries(dismantled.refunds).map(([id,count])=>({id,count,name:equipmentMaterials.find(m=>m.id===id)?.label??id}))}};
    }
  } else if (action==='comprehend') {
    // Tham Ngộ: máy chủ gieo kết quả bằng số ngẫu nhiên của mình, trừ Linh thạch và ghi Tâm Đắc vào bản lưu.
    const outcome=comprehendSwordSkill(player,id,{roll:()=>randomInt(1_000_000)/1_000_000,now});
    if (!outcome.ok) return failure(outcome.reason??'Chưa thể tham ngộ bí kíp này.');
    comprehension={...outcome,state:player.journeys[comprehensionJourney]??null};
    gifts=[];
  } else if (action==='study') {
    const plan=studyPlans.find(plan=>plan.id===id);
    if (plan?.retired) return failure('Bản vẽ này đã ngừng sử dụng.');
    if (!plan || !player.equipment.materials[id]) return failure('Bạn chưa có bản vẽ này.');
    const key=learnedPlanKey(id);
    if (player.equipment.materials[key]) return failure('Bạn đã học bản vẽ này.');
    player.equipment.materials[key]=1;
    spend(id,1);
    gifts=[];
  } else if (action==='collection') {
    if (id!=='tang-van-cac' || !isNearItemPoint(relicCounter,live?.map,live,relicCounterRange) ||
        !relicIds.every(relic=>player.equipment.materials[relic])) return failure('Mang đủ bốn di vật tới Thủ các tại Tàng Vân Các.');
    marker='collection:'+id;
    const [prior]=yield query('select 1 as found from @loot_action_clock where account_id=? and source=?',accountId,marker);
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
    const kind=['hp','qi','stamina','bleed','cold','heat','poison'].includes(supplyEffectBase(supply.effect))?'combat':'utility';
    marker='use:'+kind;
    const [prior]=yield query('select used_at as last from @loot_action_clock where account_id=? and source=?',accountId,marker);
    const cooldown=kind==='combat'?30_000:45_000;
    if (prior && Number(prior.last)+cooldown>now) return failure('Vật phẩm đang hồi chiêu.');
    if (validateUse && !validateUse()) return failure('Trạng thái đã đổi. Hãy thử lại.');
    if (supply.effect==='cultivation' && !practiceCultivation(player,12,true)) return failure('Tu vi đã đầy hoặc chưa thể tĩnh tu.');
    if (supply.effect==='home') destination={map:'tong-mon',x:1700,y:1095};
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
    // Nhận nhiều gói rơi đồ trong một lần (ids): một lần đọc, một lần lưu tiến độ thay vì mỗi gói một lần.
    const events=!group && Array.isArray(ids) ? [...new Set([id,...ids])] : [id];
    const rows=yield group
      ? query('select event_id,gifts from @loot_receipts where account_id=? and source=? and claimed_at is null',accountId,group)
      : query(`select event_id,gifts from @loot_receipts where account_id=? and event_id in (${events.map(()=>'?').join(',')})
          and claimed_at is null and source not like 'crane-proof:%' order by rolled_at,event_id`,accountId,...events);
    if (!rows.length) return failure('Phần thưởng đã nhận hoặc chưa có.');
    gifts=mergeGifts(rows);
    claimedIds=rows.map(({event_id})=>event_id);
  } else {
    const exchange=lootExchanges.find(option=>option.id===id);
    if (!exchange) return failure('Món đổi không hợp lệ.',400);
    if (exchange.counter==='tide' && !nearTideExchange(live?.map,live)) {
      return failure('Hãy đến quầy đổi Bắc Minh tại Trấn Vọng Triều.');
    }
    if (player.equipment.materials[exchange.gift.id]) return failure('Bạn đã có phần thưởng này.');
    if ((player.equipment.materials[exchange.cost.id]??0)<exchange.cost.count) {
      return failure('Bạn chưa đủ nguyên liệu để đổi.');
    }
    gifts=[exchange.gift];
    spend(exchange.cost.id,exchange.cost.count);
  }
  const questGifts=(action==='crane' || branch) ? finishPetQuest(player) : undefined;
  if (questGifts) {
    gifts=[...gifts,...questGifts];
    message+=` Hoàn thành nhiệm vụ: ${questGifts.map(({name,count})=>`+${count} ${name}`).join(', ')}.`;
  }
  grantGifts(player,gifts);
  if (getLive && (['harvest','collection','exchange'].includes(action) || action==='crane' && craneSites.some(site=>site.id===id))) {
    const latest=getLive();
    if (live?.map!==latest?.map || live && (!latest || Math.hypot(latest.x-live.x,latest.y-live.y)>12)) {
      return failure('Vị trí đã đổi. Hãy thử lại.');
    }
  }
  if (getLive && (action==='crane' && ['select-crane','release-crane','deploy'].includes(id) ||
      branch && ['select-'+action,'release-'+action,'deploy'].includes(id))) {
    const latest=getLive();
    if (!latest || latest.mounted!==live?.mounted || latest.mountId!==live?.mountId) return failure('Thú đang cưỡi đã thay đổi. Hãy thử lại.');
  }
  if (validateCapture && !validateCapture()) return failure('Đã hủy thuần hóa.');
  if (released) yield* retireCraneProofs(accountId,released,now);
  if (marker) yield query(`insert into @loot_action_clock(account_id,source,used_at) values (?,?,?)
    on conflict(account_id,source) do update set used_at=excluded.used_at`,accountId,marker,now);
  if (claimedIds?.length) yield query(`update @loot_receipts set claimed_at=? where account_id=? and event_id in (${claimedIds.map(()=>'?').join(',')})`,
    now,accountId,...claimedIds);
  if (['harvest','brew','smith'].includes(action)) yield* recordDaily(accountId,`${action}:${id}:${now}`,{kind:action,target:id},now);
  return {status:200,progress:snapshotPlayer(player,destination),result:{gifts,items:[],action,id,
    ...(questGifts && {chapter:player.journeys[chapterOneKey]}),
    ...((action==='crane' || branch) && {message,training,born,crane:player.journeys[craneJourney],
      ...Object.fromEntries(groundBranches.map(({kind,journey})=>[kind,player.journeys[journey]]))}),
    ...(action==='use' && {effect:supply.effect}),
    ...(action==='comprehend' && {comprehension}),
    ...(brewed && {brewed}),
    ...(action==='claim' && {claimed:claimedIds})},cultivation:player.cultivation};
}
