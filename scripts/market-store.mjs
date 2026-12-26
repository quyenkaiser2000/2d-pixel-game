import {randomUUID} from 'node:crypto';
import {restorePlayer,snapshotPlayer} from '../src/characters/player-save.js';
import {dailyUnits,allowance,marketFamily,pillPairLimit,marketBag,marketItem,marketSlots,marketStock,marketTax,listingDuration as day} from '../src/characters/market.js';
import {getEquipmentItem,bagFreeSlots,newItemInstanceId,getEnhancementLevel} from '../src/characters/equipment.js';
import {realmLevel} from '../src/characters/realm.js';
import {checkinReward} from '../src/quests/daily-quests.js';

export const marketSchema=`
create table if not exists market_locks (
 account_id integer primary key references accounts(id) on delete cascade, items text not null
);
create table if not exists market_lots (
 id text primary key, seller integer not null references accounts(id) on delete cascade,
 item text not null, remaining integer not null check(remaining>=0), price integer not null check(price>0),
 expires integer not null, gross integer not null default 0, payout integer not null default 0 check(payout>=0)
);
create index if not exists market_seller on market_lots(seller);
create index if not exists market_active on market_lots(expires,item) where remaining>0;
create table if not exists market_log (
 id text primary key, actor integer not null, peer integer not null, action text not null,
 lot text not null, item text not null, amount integer not null, stones integer not null, tax integer not null,
 at_ms integer not null, flag text not null
);
create index if not exists market_lot_log on market_log(lot);
create index if not exists market_actor on market_log(actor,at_ms);
create table if not exists mail_reads (
 account_id integer not null references accounts(id) on delete cascade,
 event_id text not null references market_log(id) on delete cascade,
 primary key(account_id,event_id)
);
create index if not exists market_peer on market_log(peer,at_ms);
`;
const q=(sql,...params)=>({sql,params});
const fail=(message,status=409)=>({status,message});
const positive=n=>Number.isSafeInteger(n)&&n>0;
const readLocks=id=>q('select items from @market_locks where account_id=?',id);
const saveLocks=(id,locks)=>q('insert into @market_locks(account_id,items) values(?,?) on conflict(account_id) do update set items=excluded.items',id,JSON.stringify(locks));

// Private, server-owned provenance. Reserve the bound portion until spent. An item keeps its lock
// even if its enhancement is transferred or reduced to zero.
export function* syncMarketLocks(id,player,gifts=[]) {
  const [row]=yield readLocks(id);
  const locks=JSON.parse(row?.items??'{}');
  const stock=marketStock(player);
  if (!row) {
    // Existing characters predate stack provenance. Reserve at most the stock still held.
    const months=yield q('select count from @daily_checkins where account_id=?',id);
    gifts=months.flatMap(m=>Array.from({length:Number(m.count)},(_,i)=>checkinReward(i+1)).flat());
    for(const r of yield q('select item from @equipment where account_id=? and enhancement>0',id)) locks[r.item]=1;
  }
  for (const gift of gifts) if (stock.has(gift.id)) locks[gift.id]=(locks[gift.id]??0)+gift.count;
  for (const key of Object.keys(locks)) {
    const count=stock.get(key)?.count;
    if (!count) delete locks[key];
    else locks[key]=Math.min(count,locks[key]);
  }
  for (const key of player.equipment.inventory) {
    if (getEnhancementLevel(player.equipment,key) || ['hoang-ha-weapon','hoang-ha-armor'].includes(key)) locks[key]=1;
  }
  const json=JSON.stringify(locks);
  if (row?.items!==json) yield saveLocks(id,locks);
  return locks;
}
const owned=id=>q('select * from @market_lots where seller=? order by id @lock',id);
const publicLot=r=>({id:r.id,item:r.item,qty:Number(r.remaining),price:Number(r.price),expires:Number(r.expires)});
// A sale converts a reserved unit into a sold unit. Cancelling or expiring
// releases only the unsold balance. Claims never affect today's count.
export function* dailyQuota(id,level,now) {
  const start=Math.floor((now+7*3600000)/day)*day-7*3600000;
  const quota={limit:dailyUnits(level),used:0,sold:0,listed:0,gearLimit:level>=9?3:2,gearUsed:0,items:{},reset:start+day};
  const rows=yield q(`select item,remaining as amount,'listed' as kind from @market_lots
    where seller=? and remaining>0 and expires>?
    union all select item,amount,'sold' as kind from @market_log
    where peer=? and action='buy' and at_ms>=? and at_ms<?`,id,now,id,start,start+day);
  for (const r of rows) {
    const n=Number(r.amount);
    quota.used+=n;
    quota[r.kind]+=n;
    if (getEquipmentItem(r.item)) quota.gearUsed+=n;
    const key=marketFamily(r.item);
    quota.items[key]=(quota.items[key]??0)+n;
  }
  return quota;
}
// Món đã bỏ khỏi game thì gỡ khỏi sạp, tiền đã bán được vẫn giữ cho người bán.
function* liveLots(id,now) {
  const lots=yield q('select * from @market_lots where seller=? or (expires>? and remaining>0) order by expires desc,id',id,now);
  const gone=lots.filter(r=>r.remaining>0 && !marketItem(r.item));
  for (const r of gone) {
    yield q('update @market_lots set remaining=0 where id=?',r.id);
    yield q('delete from @market_lots where id=? and payout=0',r.id);
  }
  return lots.filter(r=>!gone.includes(r));
}
function* view(id,player,locks,now) {
  const lots=yield* liveLots(id,now);
  const mine=lots.filter(r=>Number(r.seller)===id);
  const history=yield q('select * from @market_log where (actor=? or peer=?) and at_ms>=? order by at_ms desc,id',id,id,now-30*day);
  const bought=new Map();
  for (const r of history) {
    if (r.action==='buy' && Number(r.actor)===id && r.at_ms>now-day && r.item.startsWith('pill:')) {
      const seller=Number(r.peer);
      bought.set(seller,(bought.get(seller)??0)+Number(r.amount));
    }
  }
  return {now,quota:yield* dailyQuota(id,realmLevel(player.tier),now),slots:marketSlots(realmLevel(player.tier)),balance:player.currency.linhThach,
    bag:marketBag(player,locks).filter(entry=>entry.free>0).map(entry=>({...entry,count:entry.free})),lots:lots.map(r=>{
      const seller=Number(r.seller),lot={...publicLot(r),mine:seller===id};
      if (!lot.mine && r.item.startsWith('pill:')) lot.buyLeft=Math.max(0,pillPairLimit-(bought.get(seller)??0));
      return lot;
    }),
    payout:mine.reduce((sum,l)=>sum+Number(l.payout),0),
    history:history.map(r=>({action:Number(r.peer)===id?'sold':r.action,item:r.item,qty:Number(r.amount),
      stones:Number(r.stones),tax:Number(r.tax),at:Number(r.at_ms)}))};
}
// A single completed purchase is the receipt for both participants.
// Read state is private to the recipient and never touches the character save.
const inboxFrom=`from @market_log m left join @mail_reads r on r.event_id=m.id and r.account_id=?
  where m.action='buy' and (m.actor=? or m.peer=?) and m.at_ms>=?`;
const inboxArgs=(id,now)=>[id,id,id,now-30*day];
export function* marketMail(id,now,read) {
  const args=inboxArgs(id,now);
  if (read!==undefined) {
    if (typeof read!=='string'||!read||read.length>64) return fail('Thư không hợp lệ.',400);
    const all=read==='all';
    yield q(`insert into @mail_reads(account_id,event_id)
      select ?,m.id ${inboxFrom} and r.event_id is null ${all?'':'and m.id=?'}
      on conflict(account_id,event_id) do nothing`,id,...args,...(all?[]:[read]));
  }
  const rows=yield q(`select m.id,m.actor,m.item,m.amount,m.stones,m.tax,m.at_ms,r.event_id
    ${inboxFrom} order by m.at_ms desc,m.id`,...args);
  const messages=rows.map(r=>{
    const sold=Number(r.actor)!==Number(id);
    return {id:r.id,sold,item:r.item,qty:Number(r.amount),total:Number(r.stones),
      tax:sold?Number(r.tax):0,at:Number(r.at_ms),unread:r.event_id==null};
  });
  return {status:200,messages,unread:messages.filter(m=>m.unread).length};
}
export function* marketNotice(id,now) {
  const [mail]=yield q(`select count(*) as n ${inboxFrom} and r.event_id is null`,...inboxArgs(id,now));
  const [row]=yield q('select count(*) as n from @market_lots where seller=? and (payout>0 or (remaining>0 and expires<=?))',id,now);
  return {status:200,pending:Number(row.n),unread:Number(mail.n)};
}
function deliver(player,item,qty) {
  const e=player.equipment;
  if (getEquipmentItem(item)) {
    if (qty!==1 || !bagFreeSlots(e)) return false;
    e.inventory.push(newItemInstanceId(e.inventory,item));
  } else {
    const stack=marketStock(player).get(item);
    if (!stack || (stack.total??stack.count)+qty>2147483647) return false;
    stack.count+=qty;
  }
  return true;
}
function log(id,action,lot,item,amount,stones,now,peer=0,tax=0,flag='') {
  return q('insert into @market_log(id,actor,peer,action,lot,item,amount,stones,tax,at_ms,flag) values(?,?,?,?,?,?,?,?,?,?,?)',
    randomUUID(),id,peer,action,lot,item,amount,stones,tax,now,flag);
}

// Called under the actor's account lock and the same transaction as writeProgress.
// Earnings stay in escrow until claimed, so purchases never write a seller's live save.
export function* market(id,saved,command,now) {
  id=Number(id);
  if (!saved.progress) return fail('Hãy tạo nhân vật trước.',403);
  const {player,location}=restorePlayer(saved.progress);
  const level=realmLevel(player.tier),slots=marketSlots(level);
  if (level<3) return fail('Phường Thị mở từ Luyện Khí tầng 3.',403);
  const locks=yield* syncMarketLocks(id,player);
  if (!command) return {status:200,view:yield* view(id,player,locks,now)};
  const {action,qty,price,key,lot}=command;
  if (command.revision!==saved.revision) return fail('Tiến độ đã thay đổi. Hãy tải lại game.');
  const currency=player.currency;
  let message;
  if (action==='sell'||action==='relist') {
    if (!slots) return fail('Đăng bán mở từ Luyện Khí tầng 5.',403);
    const rows=yield owned(id);
    if (rows.filter(l=>l.expires>now && l.remaining>0).length>=slots) return fail('Đã hết ô đăng bán.');
    const old=rows.find(l=>l.id===lot);
    let item,amount;
    if (action==='sell') {
      const entry=marketBag(player,locks).find(e=>e.id===key);
      if (!entry || !positive(qty) || qty>entry.free || qty>999) return fail(entry?.reason||'Số lượng không hợp lệ.');
      item=marketItem(key);
      amount=qty;
    } else {
      if (!old || old.expires>now || !Number(old.remaining)) return fail('Không thể đăng lại món này.');
      item=marketItem(old.item);
      amount=Number(old.remaining);
    }
    if (!item || !positive(price) || price<item.min || price>item.max) return fail('Đơn giá ngoài giới hạn.');
    const quota=yield* dailyQuota(id,level,now);
    if (amount>allowance(quota,item)) return fail('Vượt hạn mức bán hôm nay. Đặt lại lúc 0h Việt Nam.');
    const uuid=randomUUID();
    if (action==='relist') {
      yield q('update @market_lots set remaining=0 where id=?',lot);
    } else if (item.gear) {
      const e=player.equipment;
      e.inventory.splice(e.inventory.indexOf(key),1);
      delete e.enhancements[key];
    } else marketStock(player).get(key).count-=amount;
    yield q('insert into @market_lots(id,seller,item,remaining,price,expires) values(?,?,?,?,?,?)',uuid,id,item.id,amount,price,now+day);
    yield log(id,action,uuid,item.id,amount,price*amount,now);
    message='Đã ký gửi trong 24 giờ.';
  } else if (action==='buy') {
    if (typeof lot!=='string' || !positive(qty)) return fail('Giao dịch không hợp lệ.',400);
    const [row]=yield q('select * from @market_lots where id=? @lock',lot);
    if (!row || row.expires<=now || row.remaining<qty || Number(row.price)!==price) return fail('Món đã bán, hết hạn hoặc thay đổi. Hãy làm mới.');
    const seller=Number(row.seller);
    if (seller===id) return fail('Không thể tự mua vật phẩm.');
    const cost=qty*price,gross=Number(row.gross);
    const tax=marketTax(gross+cost)-marketTax(gross);
    if (!positive(cost) || currency.linhThach<cost) return fail('Không đủ linh thạch.');
    if ((row.item.startsWith('alchemy:')||row.item.startsWith('pill:')) && !player.cultivation.initiation.learned)
      return fail('Cần học tu luyện trước khi nhận vật phẩm Đan Phòng.');
    const item=marketItem(row.item);
    if (!item) return fail('Món này không còn trong game.');
    if (item.pill) {
      const [recent]=yield q(`select coalesce(sum(amount),0) as units from @market_log
        where actor=? and peer=? and action='buy' and item like 'pill:%' and at_ms>?`,id,seller,now-day);
      if (Number(recent.units)+qty>pillPairLimit)
        return fail('Chỉ được mua '+pillPairLimit+' viên đan từ cùng một người bán trong 24 giờ.');
    }
    if (!deliver(player,row.item,qty)) return fail('Túi đầy. Hãy dọn chỗ trước.');
    if (item.pill) {
      locks[row.item]=(locks[row.item]??0)+qty;
      yield saveLocks(id,locks);
    }
    const [pair]=yield q("select count(*) as n from @market_log where actor=? and peer=? and action='buy' and at_ms>?",id,seller,now-day);
    const flag=Number(pair.n)>=4?'repeat-pair':price===marketItem(row.item).max?'price-ceiling':'';
    currency.linhThach-=cost;
    yield q('update @market_lots set remaining=remaining-?,gross=gross+?,payout=payout+? where id=?',qty,cost,cost-tax,lot);
    yield log(id,action,lot,row.item,qty,cost,now,seller,tax,flag);
    message='Đã mua '+qty+' × '+item.name+(item.pill?' · '+item.grade:'')+'.';
  } else if (action==='cancel') {
    const row=(yield owned(id)).find(l=>l.id===lot && l.remaining>0 && l.expires>now);
    if (!row) return fail('Không thể thu hồi món này.');
    yield q('update @market_lots set expires=0 where id=?',lot);
    yield log(id,action,lot,row.item,Number(row.remaining),0,now);
    message='Đã thu hồi vào kho. Bấm Nhận tất cả để chuyển về túi.';
  } else if (action==='claim') {
    const rows=yield owned(id);
    let paid=0,returned=0,full=false;
    for (const r of rows) {
      paid+=Number(r.payout);
      if (r.expires<=now && r.remaining>0) {
        if (deliver(player,r.item,Number(r.remaining))) {returned++;r.returning=true;}
        else full=true;
      }
    }
    if (!paid && !returned) return fail(full?'Túi đầy, vật phẩm vẫn trong kho.':'Không có gì để nhận.');
    if (!Number.isSafeInteger(currency.linhThach+paid)) return fail('Ví đã đầy.');
    currency.linhThach+=paid;
    for (const r of rows) if (r.returning || Number(r.payout)) {
      yield log(id,action,r.id,r.item,r.returning?Number(r.remaining):0,Number(r.payout),now);
      yield q('update @market_lots set remaining=?,payout=0 where id=?',r.returning?0:r.remaining,r.id);
    }
    message='Đã nhận '+paid+' linh thạch và '+returned+' lô hàng.'+(full?' Túi đầy, phần còn lại vẫn trong kho.':'');
  } else return fail('Thao tác không hợp lệ.',400);
  yield q('delete from @market_lots where seller=? and remaining=0 and payout=0',id);
  return {status:200,progress:snapshotPlayer(player,location),result:{message}};
}
