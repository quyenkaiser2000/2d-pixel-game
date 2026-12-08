import {randomUUID} from 'node:crypto';
import {dungeons} from '../src/maps/dungeons.js';
import {admissionDuration,dungeonView,nextDungeonAdmission} from './dungeon-admission.mjs';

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
`;

const query = (sql,...params) => ({sql,params});
const activeRun = (accountId,id,now) => query(`
  select r.id, r.expires_at, r.dungeon_id, m.x, m.y, m.entered_at from @dungeon_run_members m join @dungeon_runs r on r.id=m.run_id
  where m.account_id=? and r.dungeon_id=? and r.expires_at>? and r.completed_at is null and m.eliminated_at is null
  order by r.expires_at desc limit 1`,accountId,id,now);
const admission = (accountId,id) => query(
  'select day,used,admitted_until from @dungeon_admissions where account_id=? and dungeon_id=?',accountId,id);
const failure = message => ({status:409,message});

export function* findDungeonRun(accountId,id,now=Date.now()) {
  const [run]=yield activeRun(accountId,id,now);
  if (run) return {id:run.id,expiresAt:Number(run.expires_at),...(run.entered_at!=null && {enteredAt:Number(run.entered_at)}),
    ...(run.x!=null && run.y!=null && {position:{x:run.x,y:run.y}})};
}

export function* saveDungeonPosition(id,accountId,{x,y}) {
  yield query('update @dungeon_run_members set x=?, y=? where run_id=? and account_id=?',
    Math.round(x),Math.round(y),id,accountId);
}

// Trừ lượt trong ngày của riêng người chơi vào lần đầu bước vào lượt này; vào lại không trừ thêm.
export function* enterDungeonRun(runId,accountId,now=Date.now()) {
  const [member]=yield query(`select m.entered_at, r.dungeon_id from @dungeon_run_members m
    join @dungeon_runs r on r.id=m.run_id
    where m.run_id=? and m.account_id=? and r.expires_at>? and r.completed_at is null and m.eliminated_at is null @lock`,runId,accountId,now);
  if (!member) return false;
  if (member.entered_at!=null) return true;
  const dungeon=dungeons.get(member.dungeon_id);
  if (!dungeon) return false;
  const [row]=yield admission(accountId,member.dungeon_id);
  const next=nextDungeonAdmission(dungeon,{...row,admitted_until:0},now);
  if (!next) return false;
  yield query(`insert into @dungeon_admissions (account_id,dungeon_id,day,used,admitted_until)
    values (?,?,?,?,0) on conflict (account_id,dungeon_id)
    do update set day=excluded.day,used=excluded.used,admitted_until=0`,accountId,member.dungeon_id,next.day,next.used);
  yield query('update @dungeon_run_members set entered_at=? where run_id=? and account_id=?',now,runId,accountId);
  return true;
}

// Chết trong bí cảnh là mất lượt: không vào lại được. Hết người còn trụ thì lượt kết thúc để đội giải tán được.
export function* eliminateDungeonRun(runId,accountId,now=Date.now()) {
  yield query('update @dungeon_run_members set eliminated_at=? where run_id=? and account_id=? and entered_at is not null and eliminated_at is null',
    now,runId,accountId);
  const standing=yield query('select 1 as alive from @dungeon_run_members where run_id=? and eliminated_at is null limit 1',runId);
  if (!standing.length) yield query('update @dungeon_runs set completed_at=? where id=? and completed_at is null',now,runId);
}

export function* finishDungeonRun(id,now) {
  yield query('update @dungeon_runs set completed_at=? where id=? and completed_at is null',now,id);
}

// The account store handles authentication and holds a write transaction around this operation.
export function* managePartyDungeons(accountId,{action,id},now=Date.now()) {
  const [membership]=yield query('select party_id from @party_members where account_id=?',accountId);
  let partyId=membership?.party_id;
  let party;
  if (partyId) {
    // Lock the party before reading readiness or reserving runs. SQLite already holds a write transaction.
    [party]=yield query('select leader_id from @parties where id=? @lock',partyId);
    if (!party) partyId=undefined;
  }
  if (action==='create' && !partyId) {
    partyId=randomUUID();
    yield query('insert into @parties (id,leader_id) values (?,?)',partyId,accountId);
    yield query('insert into @party_members (account_id,party_id) values (?,?)',accountId,partyId);
    party={leader_id:accountId};
  }

  const listed=dungeons.get(id);
  if (action==='enter' && !listed) return {status:400,message:'Bí cảnh không hợp lệ.'};
  if (action==='ready' && !party) return failure('Hãy lập tổ đội trước.');
  const leader=Number(party?.leader_id)===Number(accountId);
  if (action==='ready') {
    yield query('update @party_members set ready_until=? where account_id=? and party_id=?',now+90_000,accountId,partyId);
  }
  if (action==='leave' && party) {
    const [run]=yield query('select id from @dungeon_runs where party_id=? and expires_at>? and completed_at is null',partyId,now);
    if (run) return failure('Đội đang có một lượt bí cảnh mở.');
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

  if (action==='enter' && !(yield* findDungeonRun(accountId,id,now))) {
    if (!party || members.length<1 || members.length>3) return failure('Động Băng Mạch cho tổ đội tối đa 3 người.');
    if (!leader) return failure('Trưởng đội mở lượt bí cảnh.');
    const reservations=[];
    for (const member of members) {
      const memberId=member.account_id;
      const [row]=yield admission(memberId,id);
      const current=dungeonView(listed,row,now);
      if (current.used>=current.limit) return failure(member.name+' đã hết lượt hôm nay.');
      if (yield* findDungeonRun(memberId,id,now)) return failure(member.name+' đang có một lượt bí cảnh mở.');
      if (Number(member.ready_until)<=now) return failure(member.name+' chưa sẵn sàng.');
      reservations.push(memberId);
    }

    const runId=randomUUID();
    yield query('insert into @dungeon_runs (id,party_id,dungeon_id,expires_at) values (?,?,?,?)',
      runId,partyId,id,now+admissionDuration);
    // Chưa trừ lượt: mỗi người chỉ bị trừ khi thật sự bước vào (enterDungeonRun).
    for (const memberId of reservations) {
      yield query('insert into @dungeon_run_members (run_id,account_id) values (?,?)',runId,memberId);
    }
    yield query('update @party_members set ready_until=0 where party_id=?',partyId);
    for (const member of members) member.ready_until=0;
  }

  const items=[];
  for (const dungeon of dungeons.values()) {
    const [row]=yield admission(accountId,dungeon.id);
    const run=yield* findDungeonRun(accountId,dungeon.id,now);
    items.push({...dungeonView(dungeon,row,now),active:Boolean(run)});
  }
  return {status:200,items,party:party ? {leader,members:members.map(member=>({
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
