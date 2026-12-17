export const toolsSchema=`
create table if not exists chat_reports (
  reporter integer not null references accounts(id) on delete cascade,
  message_key text not null, sender integer not null references accounts(id) on delete cascade,
  reason text not null, evidence text not null, sent_at integer not null,
  reviewer integer, decision text, reviewed_at integer,
  primary key(reporter,message_key)
);
create index if not exists chat_review on chat_reports(decision,sent_at);
create table if not exists chat_mutes (
  account_id integer primary key references accounts(id) on delete cascade,
  until_ms integer not null, reviewer integer not null
);`;

const query=(sql,...params)=>({sql,params});
const reasons=['Spam','Xúc phạm','Lừa đảo','Nội dung không phù hợp'];
export const moderator=id=>(process.env.GAME_CHAT_MODERATORS??'').split(',').some(s=>s.trim()===String(id));
const letters='àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ';
const accent=letters+letters.toUpperCase();
const plain=accent.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replaceAll('đ','d');
export function registerSearch(db) {
  db.function('translate',{deterministic:true},(s,from,to)=>s.replace(/[^\x00-\x7F]/gu,c=>to[from.indexOf(c)]??c));
}
export function* findPlayers(id,name) {
  const key=typeof name==='string'?name.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replaceAll('đ','d').trim():'';
  if (!/^[\p{L}\p{N} -]{2,24}$/u.test(key)) return {error:'Nhập từ 2 đến 24 ký tự tên nhân vật.'};
  const rows=yield query(`select a.id,coalesce(c.name,a.username) as name from @accounts a
    left join @character_appearances c on c.account_id=a.id
    where a.id<>? and (c.name is not null or exists(select 1 from @characters h where h.account_id=a.id))
    and lower(translate(coalesce(c.name,a.username),?,?)) like ?
    and not exists(select 1 from @social_links l where kind='block' and
      ((l.owner=a.id and l.peer=?) or (l.owner=? and l.peer=a.id)))
    order by length(coalesce(c.name,a.username)),a.id limit 20`,id,accent,plain,'%'+key+'%',id,id);
  return {results:rows.map(r=>({id:Number(r.id),name:r.name}))};
}

// A receipt is taken from this connection's delivered messages, never client-provided text.
export function* review(id,{op,receipt,reason,reporter,key,decision,target},now) {
  if (op==='report') {
    if (!receipt || receipt.from===id || !receipt.from || !reasons.includes(reason)) return {error:'Không thể báo cáo tin này.'};
    yield query('select id from @accounts where id=? @lock',id);
    const [count]=yield query('select count(*) as n from @chat_reports where reporter=? and sent_at>?',id,now-3600000);
    if (Number(count.n)>=10) return {error:'Đã đạt giới hạn 10 báo cáo mỗi giờ.'};
    yield query(`insert into @chat_reports(reporter,message_key,sender,reason,evidence,sent_at)
      values(?,?,?,?,?,?) on conflict do nothing`,id,receipt.key,receipt.from,reason,JSON.stringify(receipt),now);
    return {notice:'Đã gửi báo cáo cho quản trị viên.'};
  }
  if (!moderator(id)) return {error:'Không có quyền kiểm duyệt.'};
  if (op==='resolve') {
    if (!['dismiss','hour','day'].includes(decision) || typeof key!=='string' || !Number.isSafeInteger(reporter)) return {error:'Lựa chọn không hợp lệ.'};
    const [row]=yield query('select sender from @chat_reports where reporter=? and message_key=? and decision is null @lock',reporter,key);
    if (!row || Number(row.sender)===id) return {error:'Báo cáo đã xử lý hoặc cần quản trị viên khác.'};
    yield query('update @chat_reports set reviewer=?,decision=?,reviewed_at=? where reporter=? and message_key=?',id,decision,now,reporter,key);
    if (decision!=='dismiss') {
      const until=now+(decision==='hour'?3600000:86400000);
      yield query(`insert into @chat_mutes(account_id,until_ms,reviewer) values(?,?,?) on conflict(account_id)
        do update set until_ms=excluded.until_ms,reviewer=excluded.reviewer where chat_mutes.until_ms<excluded.until_ms`,row.sender,until,id);
    }
  }
  if (op==='unmute' && target) yield query('delete from @chat_mutes where account_id=?',target);
  const rows=yield query('select reporter,reason,evidence from @chat_reports where decision is null order by sent_at limit 40');
  const muted=yield query(`select m.account_id,m.until_ms,coalesce(c.name,a.username) as name from @chat_mutes m
    join @accounts a on a.id=m.account_id left join @character_appearances c on c.account_id=a.id where until_ms>? order by until_ms`,now);
  return {reports:rows.map(r=>({reporter:Number(r.reporter),reason:r.reason,message:JSON.parse(r.evidence)})),
    muted:muted.map(r=>({id:Number(r.account_id),name:r.name,until:Number(r.until_ms)}))};
}

export function* markRead(id,target,key) {
  // Stop at the last message displayed. A later arrival stays unread.
  const rows=yield query('select id,body from @social_log where inbox=? order by id',id);
  const pending=[];
  for (const row of rows) {
    const m=JSON.parse(row.body);
    if (m.from!==target || m.to!==id) continue;
    if (m.unread) pending.push([row.id,m]);
    if (m.key!==key) continue;
    for (const [index,message] of pending) {
      delete message.unread;
      yield query('update @social_log set body=? where inbox=? and id=?',JSON.stringify(message),id,index);
    }
    return {read:key,target};
  }
  return {refresh:true};
}
