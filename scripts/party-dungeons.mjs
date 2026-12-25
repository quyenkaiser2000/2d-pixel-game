import {randomUUID} from 'node:crypto';
import {dungeons,difficultyModes,dailyChests,dungeonMinutes} from '../src/maps/dungeons.js';
import {iceVeinMapId,mapHeight as iceHeight} from '../src/maps/dong-bang-mach/layout.js';
import {admissionDuration,dungeonView,dungeonDay} from './dungeon-admission.mjs';

export const sqlitePartySchema = `
  create table if not exists parties (
    id text primary key,
    leader_id integer not null references accounts(id) on delete cascade
  ) strict;
  create table if not exists party_members (
    account_id integer primary key references accounts(id) on delete cascade,
    party_id text not null references parties(id) on delete cascade,
    ready_until integer not null default 0
  ) strict;
  create index if not exists party_members_party_idx on party_members(party_id);
  create table if not exists dungeon_runs (
    id text primary key,
    party_id text references parties(id) on delete set null,
    dungeon_id text not null,
    expires_at integer not null,
    completed_at integer
  ) strict;
  create index if not exists dungeon_runs_party_idx on dungeon_runs(party_id);
  create table if not exists dungeon_run_members (
    run_id text not null references dungeon_runs(id) on delete cascade,
    account_id integer not null references accounts(id) on delete cascade,
    x integer,
    y integer,
    entered_at integer,
    eliminated_at integer,
    check ((x is null) = (y is null)),
    primary key (run_id, account_id)
  ) strict;
  create index if not exists dungeon_run_members_account_idx on dungeon_run_members(account_id);
create table if not exists dungeon_destinations (
  party_id text primary key references parties(id) on delete cascade,
  dungeon_id text not null
) strict;
create table if not exists dungeon_choices (
  party_id text primary key references parties(id) on delete cascade,
  mode integer not null check(mode between 0 and 2)
) strict;
create table if not exists dungeon_rules (
  run_id text primary key references dungeon_runs(id) on delete cascade,
  mode integer not null check(mode between 0 and 2),
  revives integer not null check(revives>=0),
  team_size integer not null check(team_size between 1 and 3)
) strict;
create table if not exists dungeon_clears (
  account_id integer not null references accounts(id) on delete cascade,
  dungeon_id text not null,
  mode integer not null check(mode between 0 and 2),
  primary key(account_id,dungeon_id,mode)
) strict;
`;

const query = (sql,...params) => ({sql,params});
const activeRun = (accountId,id,now) => query(`
  select d.mode,d.revives,d.team_size,r.id, r.expires_at, r.dungeon_id, m.x, m.y, m.entered_at from @dungeon_run_members m join @dungeon_runs r on r.id=m.run_id left join @dungeon_rules d on d.run_id=r.id
  where m.account_id=? and r.dungeon_id=? and r.expires_at>? and r.completed_at is null and m.eliminated_at is null
  order by r.expires_at desc limit 1`,accountId,id,now);
export const chestKey='daily-chests';
export const admission = (accountId) => query(
  'select day,used,admitted_until from @dungeon_admissions where account_id=? and dungeon_id=?',accountId,chestKey);
// Serialize daily spending for both settlement and voluntary exit.
export function* usedChests(id,now){
  yield query('select id from @accounts where id=? @lock',id);
  const [row]=yield admission(id);
  return row?.day===dungeonDay(now)?Number(row.used):0;
}

export function* consumeChest(accountId,now,used){
  yield query(`insert into @dungeon_admissions (account_id,dungeon_id,day,used,admitted_until)
    values (?,?,?,?,0) on conflict(account_id,dungeon_id) do update set day=excluded.day,used=excluded.used`,
    accountId,chestKey,dungeonDay(now),used+1);
}

const failure = message => ({status:409,message});

// Active Băng Mạch runs store distance from the entry side. Keep the legacy
// southbound coordinates on disk so reconnecting near the old entrance cannot
// put a player beside the boss and cause the server to restore both seals.
export function* findDungeonRun(accountId,id,now=Date.now()) {
  const [run]=yield activeRun(accountId,id,now);
  if (run) return {id:run.id,mode:run.mode??0,revives:run.revives??0,size:run.team_size??1,expiresAt:Number(run.expires_at),...(run.entered_at!=null && {enteredAt:Number(run.entered_at)}),
    ...(run.x!=null && run.y!=null && {position:{x:run.x,y:run.dungeon_id===iceVeinMapId?iceHeight-run.y:run.y}})};
}

export function* saveDungeonPosition(id,accountId,{x,y}) {
  const groundY=Math.round(y);
  yield query(`update @dungeon_run_members set x=?,
    y=case when r.dungeon_id=? then cast(? as integer) else cast(? as integer) end
    from @dungeon_runs r where r.id=? and run_id=r.id and account_id=?`,
    Math.round(x),iceVeinMapId,iceHeight-groundY,groundY,id,accountId);
}

// Reserve on entry. Only a chest or an early voluntary exit consumes a daily slot.
export function* enterDungeonRun(runId,accountId,now=Date.now()) {
  const [member]=yield query(`select m.entered_at, r.dungeon_id from @dungeon_run_members m
    join @dungeon_runs r on r.id=m.run_id
    where m.run_id=? and m.account_id=? and r.expires_at>? and r.completed_at is null and m.eliminated_at is null @lock`,runId,accountId,now);
  if (!member) return false;
  if (member.entered_at!=null) return true;
  const dungeon=dungeons.get(member.dungeon_id);
  if (!dungeon) return false;
  yield query('update @dungeon_run_members set entered_at=? where run_id=? and account_id=?',now,runId,accountId);
  return true;
}

// Serialize simultaneous deaths against the shared pool and boss settlement.
export function* eliminateDungeonRun(runId,accountId,now=Date.now(),localAdminId) {
  const [open]=yield query('select id from @dungeon_runs where id=? and completed_at is null @lock',runId);
  if (!open) return;
  const [member]=yield query('select entered_at from @dungeon_run_members where run_id=? and account_id=? and eliminated_at is null',runId,accountId);
  if (member?.entered_at==null) return;
  const [rules]=yield query('select revives from @dungeon_rules where run_id=?',runId);
  if(localAdminId && accountId===localAdminId){
    yield query('update @dungeon_run_members set x=null,y=null where run_id=? and account_id=?',runId,accountId);
    return rules?.revives;
  }
  if (rules?.revives>0) {
    yield query('update @dungeon_rules set revives=revives-1 where run_id=?',runId);
    yield query('update @dungeon_run_members set x=null,y=null where run_id=? and account_id=?',runId,accountId);
    return rules.revives-1;
  }
  return {closed:yield* releaseSeat(runId,accountId,now)};
}

// The party lock precedes the run lock, as in reservation and party changes.
// A disconnect never calls this path. Lượt đã kết toán (thắng hoặc thua) thì rời phòng không mất đội
// và không trừ lượt rương: chỉ tự ý bỏ giữa chừng mới rời đội.
export function* leaveDungeonRun(runId,accountId,now=Date.now(),localAdminId){
  const [party]=yield query(`select p.id,p.leader_id from @parties p
    where p.id=(select party_id from @dungeon_runs where id=?)
    and p.id=(select party_id from @party_members where account_id=?) @lock`,runId,accountId);
  const [run]=yield query('select completed_at,expires_at from @dungeon_runs where id=? @lock',runId);
  if(!run || run.completed_at!=null || Number(run.expires_at)<=now)return false;
  const [seat]=yield query(`select 1 as seated from @dungeon_run_members
    where run_id=? and account_id=? and entered_at is not null and eliminated_at is null`,runId,accountId);
  if(!seat)return false;
  const closed=yield* releaseSeat(runId,accountId,now);
  const used=yield* usedChests(accountId,now);
  if(accountId!==localAdminId && used<dailyChests)yield* consumeChest(accountId,now,used);
  if(!party)return closed;
  // Do not detach a member who has already joined a newer run.
  const [other]=yield query(`select id from @dungeon_runs where party_id=? and id<>?
    and completed_at is null and expires_at>?`,party.id,runId,now);
  if(other)return closed;
  yield query('delete from @party_members where party_id=? and account_id=?',party.id,accountId);
  if(Number(party.leader_id)===Number(accountId)){
    const [next]=yield query(`select m.account_id from @party_members m
      left join @dungeon_run_members d on d.account_id=m.account_id and d.run_id=?
      where m.party_id=? order by case when d.entered_at is not null and d.eliminated_at is null then 0 else 1 end,
      m.account_id limit 1`,runId,party.id);
    if(next)yield query('update @parties set leader_id=? where id=?',next.account_id,party.id);
    else yield query('delete from @parties where id=?',party.id);
  }
  yield query('update @party_members set ready_until=0 where party_id=?',party.id);
  return closed;
}

function* releaseSeat(runId,accountId,now){
  yield query('update @dungeon_run_members set x=null,y=null,eliminated_at=? where run_id=? and account_id=? and entered_at is not null and eliminated_at is null',
    now,runId,accountId);
  const standing=yield query('select 1 as alive from @dungeon_run_members where run_id=? and entered_at is not null and eliminated_at is null limit 1',runId);
  if (!standing.length) yield query('update @dungeon_runs set completed_at=? where id=? and completed_at is null',now,runId);
  return !standing.length;
}

export function* finishDungeonRun(id,now) {
  yield query('update @dungeon_runs set completed_at=? where id=? and completed_at is null',now,id);
}

// The account store handles authentication and holds a write transaction around this operation.
export function* managePartyDungeons(accountId,{action,id,mode:requested,deadline,solo},now) {
  const [membership]=yield query('select party_id from @party_members where account_id=?',accountId);
  let partyId=membership?.party_id;
  let party;
  if (partyId) {
    // Lock the party before reading readiness or reserving runs. SQLite already holds a write transaction.
    [party]=yield query('select leader_id from @parties where id=? @lock',partyId);
    if (!party) partyId=undefined;
  }
  now ??= Date.now();
  if (action==='create' && !partyId) {
    partyId=randomUUID();
    yield query('insert into @parties (id,leader_id) values (?,?)',partyId,accountId);
    yield query('insert into @party_members (account_id,party_id) values (?,?)',accountId,partyId);
    party={leader_id:accountId};
  }

  const listed=dungeons.get(id);
  function* cleared(uid,key,level) {
    const [row]=yield query('select mode from @dungeon_clears where account_id=? and dungeon_id=? and mode=?',uid,key,level);
    return Boolean(row);
  }
  const responding=action==='ready' || action==='decline';
  if ((action==='enter' || action==='open' || responding) && !listed) return {status:400,message:'Bí cảnh không hợp lệ.'};
  const leader=Number(party?.leader_id)===Number(accountId);
  const [choice]=party ? yield query('select mode from @dungeon_choices where party_id=?',partyId) : [];
  const [selection]=party?yield query('select dungeon_id from @dungeon_destinations where party_id=?',partyId):[];
  let destination=selection?.dungeon_id??'dong-bang-mach';
  let mode=choice?.mode??0;
  if (action==='mode') {
    if (!leader || !listed || !Number.isInteger(requested) || !difficultyModes[requested]) return failure('Chỉ trưởng đội được chọn độ khó hợp lệ.');
    const [open]=yield query('select id from @dungeon_runs where party_id=? and expires_at>? and completed_at is null',partyId,now);
    if (open) return failure('Không thể đổi độ khó khi đang có phòng.');
    if (requested && !(yield* cleared(accountId,id,requested-1))) return failure('Hãy vượt độ khó trước.');
    if (!selection || requested!==mode || destination!==id) {
      destination=id;
      yield query('insert into @dungeon_destinations (party_id,dungeon_id) values (?,?) on conflict(party_id) do update set dungeon_id=excluded.dungeon_id',partyId,id);
      yield query('insert into @dungeon_choices (party_id,mode) values (?,?) on conflict(party_id) do update set mode=excluded.mode',partyId,requested);
      yield query('update @party_members set ready_until=0 where party_id=?',partyId);
      mode=requested;
    }
  }
  if ((responding || action==='open' || action==='enter') && requested!==undefined && requested!==mode) return failure('Độ khó vừa thay đổi. Hãy xác nhận lại.');
  if ((responding || action==='open' || action==='enter') && (id??'dong-bang-mach')!==destination)
    return failure('Bí cảnh vừa thay đổi. Hãy xác nhận lại.');
  if (action==='leave' && party) {
    const [run]=yield query('select id from @dungeon_runs where party_id=? and expires_at>? and completed_at is null',partyId,now);
    if (run) return failure('Đội đang có một lượt bí cảnh mở.');
    yield query('update @party_members set ready_until=0 where party_id=?',partyId);
    if (leader) yield query('delete from @parties where id=?',partyId);
    else yield query('delete from @party_members where account_id=? and party_id=?',accountId,partyId);
    party=undefined;
    partyId=undefined;
  }
  const members=party ? yield query(`
    select m.account_id,m.ready_until,coalesce(c.name,a.username) as name
    from @party_members m join @accounts a on a.id=m.account_id
    left join @character_appearances c on c.account_id=m.account_id
    where m.party_id=? order by m.account_id`,partyId) : [];

  // All members share a deadline. Negative means waiting, positive means accepted.
  // Membership and destination changes reset the whole party to zero.
  const until=Math.abs(Number(members[0]?.ready_until));
  const pending=until>now && members.some(m=>Number(m.ready_until)<0) &&
    members.every(m=>Math.abs(Number(m.ready_until))===until);
  const self=members.find(m=>Number(m.account_id)===Number(accountId));
  const entering=action==='enter' && !(yield* findDungeonRun(accountId,id,now));
  let event;
  if (responding && (!pending || !self || deadline!==until))
    return failure('Lượt xác nhận đã hết hạn hoặc tổ đội đã thay đổi.');
  if (entering && !(solo && members.length===1 && !pending))
    return failure('Hãy chờ cả đội xác nhận vào bí cảnh.');
  if (action==='open' || entering || responding) {
    if (!self || members.length>3) return failure('Bí cảnh cho tổ đội tối đa 3 người.');
    if (!responding && !leader) return failure('Trưởng đội mở lượt bí cảnh.');
    if (action==='open' && pending) return failure('Đội đang xác nhận vào bí cảnh.');
    const ids=members.map(m=>Number(m.account_id));
    event={ids,leaderId:Number(party.leader_id),dungeon:id,mode,deadline:responding?until:now+10000};
    if (action==='decline') {
      event.cancelled=self.name+' đã từ chối vào bí cảnh.';
      yield query('update @party_members set ready_until=0 where party_id=?',partyId);
      for (const m of members) m.ready_until=0;
    } else if (action==='open') {
      for (const m of members) m.ready_until=-event.deadline;
    } else if (action==='ready') self.ready_until=until;
  }

  const start=entering || (action==='ready' && members.every(m=>Number(m.ready_until)===until));
  if (action==='open' || start) {
    const [open]=yield query('select id from @dungeon_runs where party_id=? and expires_at>? and completed_at is null',partyId,now);
    if (open) return failure('Đội vẫn đang trong bí cảnh.');
    for (const member of members) {
      if (mode && !(yield* cleared(member.account_id,id,mode-1))) return failure(member.name+' chưa vượt mức '+difficultyModes[mode-1].name+'.');
      if (yield* findDungeonRun(member.account_id,id,now)) return failure(member.name+' đang có một lượt bí cảnh mở.');
    }
  }
  if (action==='open' || (action==='ready' && !start)) {
    if (action==='open') yield query('update @party_members set ready_until=? where party_id=?',-event.deadline,partyId);
    else yield query('update @party_members set ready_until=? where account_id=? and party_id=?',until,accountId,partyId);
    event.members=members.map(m=>({name:m.name,ready:Number(m.ready_until)>now,leader:Number(m.account_id)===event.leaderId}));
  }
  if (start) {
    event.started=true;
    const runId=randomUUID();
    yield query('insert into @dungeon_runs (id,party_id,dungeon_id,expires_at) values (?,?,?,?)',
      runId,partyId,id,now+(listed.minutes?dungeonMinutes(listed,mode)*60000:admissionDuration));
    yield query('insert into @dungeon_rules (run_id,mode,revives,team_size) values (?,?,?,?)',runId,mode,difficultyModes[mode].revives,members.length);
    for (const memberId of event.ids) {
      yield query('insert into @dungeon_run_members (run_id,account_id) values (?,?)',runId,memberId);
    }
    yield query('update @party_members set ready_until=0 where party_id=?',partyId);
    for (const member of members) member.ready_until=0;
  }

  const items=[];
  for (const dungeon of dungeons.values()) {
    const [row]=yield admission(accountId);
    const run=yield* findDungeonRun(accountId,dungeon.id,now);
    const wins=yield query('select mode from @dungeon_clears where account_id=? and dungeon_id=? order by mode',accountId,dungeon.id);
    items.push({...dungeonView(dungeon,row,now),active:Boolean(run),mode:run?.mode??mode,cleared:wins.map(w=>w.mode),
      ...(run && {revives:run.revives})});
  }
  return {status:200,items,event,party:party ? {leader,destination,members:members.map(member=>({
    name:member.name,leader:Number(member.account_id)===Number(party.leader_id),
    self:Number(member.account_id)===Number(accountId),ready:Number(member.ready_until)>now
  }))} : null};
}

export function runSqlite(db,operation) {
  let step=operation.next();
  while (!step.done) {
    const {sql,params}=step.value;
    const stmt=db.prepare(sql.replaceAll('@lock','').replaceAll('@',''));
    step=operation.next(sql.trimStart().startsWith('select') ? stmt.all(...params) : stmt.run(...params));
  }
  return step.value;
}

export async function runPostgres(q,operation) {
  let step=operation.next();
  while (!step.done) {
    const {sql,params}=step.value;
    let position=0;
    const text=sql.replaceAll('@lock','for update').replaceAll('@','game.').replaceAll('?',()=>'$'+ ++position);
    step=operation.next(await q(text,params));
  }
  return step.value;
}
