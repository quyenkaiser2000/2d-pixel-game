import {createLobby,lobbyQuery} from './dungeon-lobby.mjs';
import {fieldAction,createFieldParty} from './field-party.mjs';
import {dropOldPetRanks,rankingSchema,rankingQuery} from './realm-ranking.mjs';
import {randomUUID} from 'node:crypto';
import {findPlayers,moderator,review,markRead,toolsSchema} from './chat-tools.mjs';
import {getEquipmentItem,getEnhancementLevel} from '../src/characters/equipment.js';
import {restorePlayer} from '../src/characters/player-save.js';
import {totalCombatPower} from '../src/characters/character-power.js';

export const sqliteSocialSchema=rankingSchema+toolsSchema+`
create table if not exists social_links (
  owner integer not null references accounts(id) on delete cascade,
  peer integer not null references accounts(id) on delete cascade,
  kind text not null check(kind in ('invite','friend','block')),
  primary key(owner,peer), check(owner<>peer)
);
create index if not exists social_peer on social_links(peer);
create table if not exists social_log (
  id integer primary key,
  inbox integer not null,
  body text not null
);
create index if not exists social_recent on social_log(inbox,id);
`;

const query=(sql,...params)=>({sql,params});
const links=id=>query(`select owner, peer, kind, coalesce(c.name,a.username) as name
  from @social_links l join @accounts a on a.id=case when owner=? then peer else owner end
  left join @character_appearances c on c.account_id=a.id where owner=? or peer=?`,id,id,id);
const unavailable='Không thể liên hệ đạo hữu này.';

export function* socialQuery(id,args) {
  const {op,target,post,now=Date.now()}=args;
  if (op==='lobby') return yield* lobbyQuery(id,args);
  if (op==='field') return yield* fieldAction(id,args);
  if (op==='ranking') return yield* rankingQuery(id,args);
  if (op==='unranked') {
    yield* dropOldPetRanks();
    return yield query('select c.account_id from @characters c left join @realm_rankings r on c.account_id=r.account_id left join @pet_rankings p on c.account_id=p.account_id where r.account_id is null or p.account_id is null limit 25');
  }
  if (op==='search') return yield* findPlayers(id,args.name);
  if (op==='read') return yield* markRead(id,target,args.key);
  if (['report','review','resolve','unmute'].includes(op)) return yield* review(id,args,now);
  if (op==='post') {
    const [mute]=yield query('select until_ms from @chat_mutes where account_id=? and until_ms>?',id,now);
    if (mute) return {error:'Đang bị khóa chat.',until:Number(mute.until_ms)};
  }
  if (op==='news') return yield* append(0,post);
  if (['invite','accept','remove','block','unblock'].includes(op)) {
    if (!target || target===id) return {error:unavailable};
    const pair=yield query('select id from @accounts where id in (?,?) order by id @lock',id,target);
    if (pair.length!==2) return {error:unavailable};
    const rows=yield query('select owner,kind from @social_links where (owner=? and peer=?) or (owner=? and peer=?)',id,target,target,id);
    const own=rows.find(r=>Number(r.owner)===id)?.kind;
    const other=rows.find(r=>Number(r.owner)===target)?.kind;
    if (op==='unblock') {
      yield query("delete from @social_links where owner=? and peer=? and kind='block'",id,target);
    } else {
      if (op!=='block' && [own,other].includes('block')) return {error:unavailable};
      if (op==='accept' && other!=='invite') return {error:'Lời mời đã hết hiệu lực.'};
      if (op==='invite' && rows.length) return {error:'Đã có quan hệ hoặc lời mời.'};
      if (op==='invite') {
        const [count]=yield query("select count(*) as n from @social_links where kind='invite' and (owner=? or peer=?)",id,target);
        if (Number(count.n)>=60) return {error:'Danh sách lời mời đã đầy.'};
      }
      yield query("delete from @social_links where ((owner=? and peer=?) or (owner=? and peer=?)) and kind<>'block'",id,target,target,id);
      if (op!=='remove') yield query('insert into @social_links(owner,peer,kind) values(?,?,?) on conflict do nothing',
        id,target,op==='accept'?'friend':op);
    }
    return {refresh:true};
  }
  const contacts=[],blocked=[];
  for (const row of yield links(id)) {
    const mine=Number(row.owner)===id, peer=Number(mine?row.peer:row.owner);
    if (row.kind==='block') {
      blocked.push(peer);
      if (!mine) continue;
    }
    contacts.push({id:peer,name:row.name,kind:row.kind==='invite'&&!mine?'request':row.kind});
  }
  if (target && blocked.includes(target)) return {error:unavailable};
  if (op==='inspect') return {};
  if (op==='sync') {
    const recent=yield query('select body from @social_log where inbox in (0,?) order by id',id);
    return {contacts,blocked,recent:recent.map(r=>JSON.parse(r.body)).filter(m=>!blocked.includes(m.from) && !blocked.includes(m.to))};
  }
  if (post?.channel==='party') {
    const members=yield query('select account_id from @party_members where party_id=(select party_id from @party_members where account_id=?)',id);
    if (!members.length) return {error:'Bạn chưa có tổ đội.'};
    return {blocked,members:members.map(m=>Number(m.account_id))};
  }
  if (post?.channel==='world') yield* append(0,post);
  if (post?.channel==='dm') {
    yield* append(id,post);
    yield* append(target,{...post,unread:true});
  }
  return {blocked};
}

// World feed and the two private inboxes each retain at most 60 entries.
function* append(inbox,post) {
  yield query('insert into @social_log(inbox,body) values(?,?)',inbox,JSON.stringify(post));
  yield query('delete from @social_log where inbox=? and id <= (select id from @social_log where inbox=? order by id desc limit 1 offset 60)',inbox,inbox);
}

export function createSocial(players,send,roomKey,store) {
  const uid=p=>Number(p.accountId);
  const online=()=>[...players.values()].filter(p=>p.accountId && p.play && !p.disconnectUntil && p.map);
  const tell=(p,data)=>send(p.ws,{t:'social',...data});
  const field=createFieldParty(online,tell,store,roomKey);
  const lobby=createLobby(online,tell,store,field,async(p,text,key,now,dungeon)=>{
    const post={channel:'world',from:uid(p),name:p.name,text,at:now,actor:p.id,key:randomUUID(),recruit:key,dungeon};
    const result=await store.social(uid(p),{op:'post',post,now});
    if(result.error)return result.error;
    for(const peer of online())if(!result.blocked.includes(uid(peer))){
      remember(peer,post);
      tell(peer,{post});
    }
  });
  const rates=new Map(),receipts=new WeakMap();
  function remember(p,m) {
    if (!m.key || m.from===uid(p)) return;
    const log=receipts.get(p)??new Map();
    log.set(m.key,m);
    if (log.size>300) log.delete(log.keys().next().value);
    receipts.set(p,log);
  }
  async function receive(p,input,now) {
    const id=uid(p), {op,channel}=input;
    if (!id || !p.play || !p.map || !store?.social) return;
    const rate=rates.get(id)??{times:[]};
    rate.times=rate.times.filter(t=>t>now-5000);
    if (rate.times.length>=20) return tell(p,{error:'Thao tác quá nhanh.'});
    rate.times.push(now);
    rates.set(id,rate);
    if (rates.size>256) for (const [key,r] of rates) if (r.times.at(-1)<now-60000) rates.delete(key);
    const room=roomKey(p);
    const peer=online().find(a=>input.actor ? a.id===input.actor && roomKey(a)===room : uid(a)===input.target);
    const target=peer?uid(peer):Number.isSafeInteger(input.target)&&input.target>0?input.target:undefined;
    const ask=args=>store.social(id,{...args,now});
    if (op==='lobby') return lobby.receive(p,input,now);
    if (op==='field') return field.handle(p,input,now);
    if (op==='ranking' && store.ranking) {
      const order=['realm','pet'].includes(input.order)?input.order:'power';
      return tell(p,{order,viewer:id,ranking:await store.ranking(id,order)});
    }
    if (op==='search') {
      const result=await ask({op,name:input.name});
      const ids=new Set(online().map(uid));
      for (const row of result.results??[]) row.online=ids.has(row.id);
      return tell(p,result);
    }
    if (op==='read' && target && typeof input.key==='string') return tell(p,await ask({op,target,key:input.key}));
    if (op==='report') return tell(p,await ask({op,receipt:receipts.get(p)?.get(input.key),reason:input.reason}));
    if (['review','resolve','unmute'].includes(op)) {
      return tell(p,await ask({op,target,key:input.key,reporter:input.reporter,decision:input.decision}));
    }
    if (op==='sync') {
      if (p.realmAccess) await field.refresh(p);
      const {contacts,blocked,recent}=await ask({op});
      const all=online();
      for (const c of contacts) c.online=c.kind!=='block' && all.some(a=>uid(a)===c.id);
      const nearby=all.filter(a=>a!==p && roomKey(a)===room && !blocked.includes(uid(a))).map(a=>({id:uid(a),name:a.name,online:true}));
      for (const m of recent) remember(p,m);
      return tell(p,{self:id,moderator:moderator(id),contacts,nearby,recent,blocked,world:p.realmId!=='pham-nhan'});
    }
    if (op==='inspect') {
      // Keep on-map inspection replies separate from chat profiles, even after a new selection.
      const reply=data=>tell(p,Number.isSafeInteger(input.lobbyInspect)
        ? {lobbyInspect:input.lobbyInspect,...data.profile?{member:data.profile}:{memberError:data.error}}
        : Number.isSafeInteger(input.selection)?{...data,selection:input.selection}:data);
      if (!target || target===id) return reply({error:unavailable});
      const result=await ask({op,target});
      if (result.error) return reply(result);
      const account=await store.socialAccount(target);
      if (!account) return reply({error:unavailable});
      const {player}=restorePlayer(account.progress);
      const gear=Object.values(player.equipment.equipped).filter(key=>getEquipmentItem(key)).map(key=>itemView(player.equipment,key));
      return reply({profile:{id:target,name:account.name,appearance:account.appearance,skin:account.skin,online:Boolean(peer),realm:player.tier.label,
        power:totalCombatPower(player),roots:player.spiritRoots.rootIds,gear}});
    }
    if (op!=='post') {
      if (!['invite','accept','remove','block','unblock'].includes(op)) return;
      if (op==='invite' && !peer && (!target || !await store.socialAccount(target))) return tell(p,{error:unavailable});
      const result=await ask({op,target});
      tell(p,result);
      if (peer && result.refresh) tell(peer,{refresh:true});
      return;
    }
    if (!['map','party','world','dm'].includes(channel)) return;
    if (channel==='world' && p.realmId==='pham-nhan') return tell(p,{error:'Kênh thế giới mở từ Luyện Khí 1.'});
    if (channel==='dm' && (!target || target===id)) return tell(p,{error:unavailable});
    const text=typeof input.text==='string'?input.text.replace(/[\p{Cc}\p{Cf}\s]+/gu,' ').trim():'';
    if ((!text && !input.item) || text.length>160) return tell(p,{error:'Tin nhắn cần từ 1 đến 160 ký tự.'});
    if (now-rate.last<1000 || (text===rate.text && input.item===rate.item && now-rate.last<5000))
      return tell(p,{error:'Vui lòng đợi trước khi gửi tiếp.'});
    Object.assign(rate,{last:now,text,item:input.item});
    const post={channel,from:id,name:p.name,text,at:now,actor:p.id,key:randomUUID()};
    if (channel==='dm') {
      const recipient=peer?.name??(await store.socialAccount(target))?.name;
      if (!recipient) return tell(p,{error:unavailable});
      Object.assign(post,{to:target,recipient});
    }
    if (input.item) {
      const equipment=(await store.socialAccount(id))?.progress?.equipment;
      if (!equipment?.inventory.includes(input.item) || !getEquipmentItem(input.item)) return tell(p,{error:'Không tìm thấy trang bị trong túi.'});
      post.item=itemView(equipment,input.item);
    }
    const result=await ask({op,target:post.to,post});
    if (result.error) return tell(p,result);
    for (const a of online()) {
      if (result.blocked.includes(uid(a))) continue;
      if (channel==='map' && roomKey(a)!==room) continue;
      if (channel==='party' && !result.members.includes(uid(a))) continue;
      if (channel==='dm' && ![id,target].includes(uid(a))) continue;
      remember(a,post);
      tell(a,{post:post.to===uid(a)?{...post,unread:true}:post});
    }
  }
  function news(text) {
    if (!store?.social) return;
    const post={channel:'news',text,at:Date.now()};
    for (const a of online()) tell(a,{post});
    Promise.resolve().then(()=>store.social(0,{op:'news',post})).catch(e=>console.error('social news',e));
  }
  return {news,receive,field,lobby};
}
const itemView=(equipment,id)=>({id,level:getEnhancementLevel(equipment,id)});
