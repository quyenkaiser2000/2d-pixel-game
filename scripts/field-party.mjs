import {randomUUID} from 'node:crypto';
import {managePartyDungeons} from './party-dungeons.mjs';

const q=(sql,...params)=>({sql,params});
const failed=error=>({error});
const locked='Tổ đội mở từ Luyện Khí tầng 5.';
const busy='Đội đang có một lượt bí cảnh mở.';
const teamOf=id=>q('select party_id from @party_members where account_id=?',id);
const active=(team,now)=>q('select id from @dungeon_runs where party_id=? and expires_at>? and completed_at is null',team,now);
export function* partyView(id) {
  const rows=yield q(`select m.party_id,m.account_id,p.leader_id,coalesce(c.name,a.username) as name
    from @party_members m join @parties p on p.id=m.party_id join @accounts a on a.id=m.account_id
    left join @character_appearances c on c.account_id=m.account_id
    where m.party_id=(select party_id from @party_members where account_id=?) order by m.account_id`,id);
  return rows.length?{id:rows[0].party_id,leader:Number(rows[0].leader_id),
    members:rows.map(r=>({id:Number(r.account_id),name:r.name}))}:null;
}

// Serialise membership with dungeon reservations. Only the server can supply a live invitation.
export function* fieldAction(id,{action,target,team,now}) {
  if (action==='view') return {team:yield* partyView(id)};
  if (action==='invite') {
    yield q('select id from @accounts where id in (?,?) order by id @lock',id,target);
  } else yield q('select id from @accounts where id=? @lock',id);
  const before=yield* partyView(id);
  if (action==='leave' || action==='create') {
    if (action==='leave'&&!before) return failed('Bạn chưa có tổ đội.');
    const result=yield* managePartyDungeons(id,{action},now);
    if (result.status!==200) return failed(result.message);
    if (action==='leave' && before.leader!==id) {
      yield q('update @party_members set ready_until=0 where party_id=?',before.id);
      return {before,team:yield* partyView(before.leader)};
    }
  } else {
    const joining=action==='join';
    const leader=joining?target:id, guest=joining?id:target;
    if (!guest || !leader || guest===leader) return failed('Lời mời không hợp lệ.');
    if (action==='invite') team=before?.id;
    if (action==='invite' || joining) {
      const [block]=yield q(`select owner from @social_links where kind='block' and
        ((owner=? and peer=?) or (owner=? and peer=?))`,leader,guest,guest,leader);
      if (block) return failed('Không thể mời đạo hữu này.');
      if ((yield teamOf(guest)).length) return failed('Đạo hữu đã có tổ đội.');
      // Create a solo party only after validating the guest in this transaction.
      if (!team && !joining) {
        const created=yield* managePartyDungeons(id,{action:'create'},now);
        if (created.status!==200) return failed(created.message);
        return {before,team:yield* partyView(id)};
      }
    }
    const [party]=yield q('select leader_id from @parties where id=? @lock',team);
    if (Number(party?.leader_id)!==leader) return failed('Chỉ trưởng đội có thể quản lý đội.');
    if ((yield active(team,now)).length) return failed(busy);
    if (action==='transfer' || action==='kick') {
      if (!(yield q('select account_id from @party_members where party_id=? and account_id=?',team,target)).length) return failed('Đạo hữu không còn trong đội.');
      if (action==='transfer') yield q('update @parties set leader_id=? where id=?',target,team);
      else yield q('delete from @party_members where party_id=? and account_id=?',team,target);
    } else {
      const members=yield q('select account_id from @party_members where party_id=?',team);
      if (members.length>=3) return failed('Tổ đội đã đủ 3 người.');
      if (joining) yield q('insert into @party_members(account_id,party_id) values(?,?)',guest,team);
    }
    if (joining || action==='kick' || action==='transfer') yield q('update @party_members set ready_until=0 where party_id=?',team);
  }
  if (action==='invite') {
    const [activity]=yield q(`select d.dungeon_id as dungeon,c.mode from @dungeon_destinations d
      left join @dungeon_choices c on c.party_id=d.party_id where d.party_id=?`,team);
    return {before,team:yield* partyView(id),activity};
  }
  return {before,team:yield* partyView(id)};
}

export function createFieldParty(online,tell,store,roomKey) {
  const uid=p=>Number(p.accountId);
  const allowed=p=>p?.realmAccess?.dungeon===true;
  const invitations=new Map();
  const ask=(actor,action,now,target,team)=>store.social(uid(actor),{op:'field',action,now,target,team});
  function snapshot(p,all) {
    const team=p.fieldTeam;
    if (!team) return null;
    return {...team,members:team.members.map(m=>{
      const a=all.get(m.id);
      if (!a) return {...m,online:false};
      const same=roomKey(p)===roomKey(a);
      return {...m,name:a.name,appearance:a.appearance,skin:a.skin,online:true,map:a.map,hp:Math.ceil(a.health.hp),max:a.stats.maxHp,
        actor:same?a.id:undefined,...(same && a.state && {inDungeon:!!a.dungeonRoom,x:Math.round(a.state.x),y:Math.round(a.state.y)})};
    })};
  }
  const index=()=>new Map(online().map(p=>[uid(p),p]));
  function publish(p,all) {
    const team=snapshot(p,all);
    const signature=JSON.stringify(team);
    if (signature===p.teamSignature) return;
    p.teamSignature=signature;
    tell(p,{team,canParty:allowed(p)});
  }
  function tick(now) {
    const all=index();
    for (const p of all.values()) if (p.fieldTeam) publish(p,all);
    for (const [key,invite] of invitations) if (invite.expires<=now) invitations.delete(key);
  }
  function assign(p,team) {
    p.teamRevision=(p.teamRevision??0)+1;
    if (p.fieldTeam?.id!==team?.id) p.membership=Symbol();
    p.fieldTeam=team;
    p.teamSignature=undefined;
  }
  async function refresh(p) {
    if (!p?.play || !store?.social) return;
    const revision=p.teamRevision;
    const {team}=await ask(p,'view');
    if (revision!==p.teamRevision) return;
    assign(p,team);
    publish(p,index());
  }
  function update({before,team},actor) {
    const all=index();
    for (const [key,invite] of invitations) {
      const invalid=(invite.team===before?.id || invite.team===team?.id) &&
        (team?.id!==invite.team || team.leader!==invite.leader || team.members.length>=3);
      if (invalid || team?.members.some(m=>m.id===invite.guest)) {
        invitations.delete(key);
        const guest=all.get(invite.guest);
        const full=team?.id===invite.team && team.members.length>=3;
        if (guest) tell(guest,{cancelInvite:key,...(full && {reason:'Tổ đội đã đủ 3 người.'})});
      } else if (invite.team===team?.id && invite.size!==team.members.length) {
        invite.size=team.members.length;
        const guest=all.get(invite.guest);
        if (guest) tell(guest,{inviteSize:{token:key,size:invite.size}});
      }
    }
    const ids=new Set([uid(actor),...(before?.members??[]).map(m=>m.id),...(team?.members??[]).map(m=>m.id)]);
    for (const id of ids) {
      const a=all.get(id);
      if (!a) continue;
      assign(a,team?.members.some(m=>m.id===id)?team:null);
      publish(a,all);
    }
  }
  async function changed(id) {
    const actor=index().get(Number(id));
    if (!actor) return;
    const before=actor.fieldTeam;
    let {team}=await ask(actor,'view');
    if (!team && before) {
      const other=before.members.find(m=>m.id!==uid(actor));
      if(!other)return update({before,team},actor);
      const remaining=await store.social(other.id,{op:'field',action:'view'});
      if (remaining.team?.id===before.id) team=remaining.team;
    }
    update({before,team},actor);
  }
  async function handle(p,input,now) {
    const {action,token}=input;
    const id=uid(p),target=Number.isSafeInteger(input.target)?input.target:undefined;
    const error=error=>tell(p,{error});
    const notice=notice=>tell(p,{partyNote:notice});
    if (!allowed(p) && action!=='leave') return error(locked);
    const all=index();
    if (action==='join'||action==='decline') {
      const invite=invitations.get(token);
      if (!invite || invite.guest!==id || invite.expires<=now) return error('Lời mời đã hết hạn.');
      invitations.delete(token);
      const leader=all.get(invite.leader);
      if (!leader) return tell(p,{cancelInvite:token,reason:'Trưởng đội đã ngoại tuyến.'});
      if (action==='decline') {
        tell(p,{cancelInvite:token});
        return tell(leader,{partyNote:p.name+' đã từ chối lời mời.'});
      }
      const result=await ask(p,'join',now,invite.leader,invite.team);
      if (result.error) return tell(p,{cancelInvite:token,reason:result.error,error:result.error});
      update(result,p);
      tell(leader,{partyNote:p.name+' đã gia nhập đội.'});
      return notice('Đã gia nhập đội của '+leader.name+'.');
    }
    if (action==='invite') {
      const guest=all.get(target);
      if (!guest || guest===p) return error('Hãy chọn đạo hữu đang trực tuyến.');
      if (!allowed(guest)) return error('Đạo hữu chưa mở tổ đội.');
      if (now-p.invitedAt<2000) return error('Vui lòng đợi trước khi mời tiếp.');
      p.invitedAt=now;
      const result=await ask(p,'invite',now,target);
      if (result.error) return error(result.error);
      update(result,p);
      for (const inv of invitations.values()) if (inv.guest===target && inv.leader===id && inv.expires>now)
        return error('Đã gửi lời mời, đang chờ phản hồi.');
      const key=randomUUID();
      const size=result.team.members.length;
      invitations.set(key,{guest:target,leader:id,team:result.team.id,size,expires:now+60000});
      const activity=result.activity ?? (input.fromDungeon===true ? {dungeon:'dong-bang-mach',mode:0} : {map:p.map});
      tell(guest,{partyInvite:{token:key,name:p.name,size,...activity}});
      return notice('Đã mời '+guest.name+' · chờ 60 giây.');
    }
    if (!['create','leave','kick','transfer'].includes(action)) return;
    if (action==='transfer' && !all.has(target)) return error('Đạo hữu đang ngoại tuyến.');
    const result=await ask(p,action,now,target,p.fieldTeam?.id??'');
    if (result.error) return error(result.error);
    update(result,p);
    if (action==='transfer') {
      for (const m of result.team.members) {
        const actor=all.get(m.id);
        if (actor) tell(actor,{partyNote:all.get(target).name+' đã trở thành trưởng đội.'});
      }
      return;
    }
    notice(action==='create'?'Đã lập đội.':action==='kick'?'Đã mời thành viên rời đội.':'Đã rời đội.');
  }
  // Đội trưởng vừa mở bí cảnh: báo cho đội viên đang trực tuyến để máy họ tự vào theo.
  function started(id,dungeon,mode) {
    const all=index(),actor=all.get(Number(id)),team=actor?.fieldTeam;
    if (!team || team.leader!==uid(actor)) return 0;
    let told=0;
    for (const member of team.members) {
      const peer=member.id!==uid(actor) && all.get(member.id);
      if (!peer) continue;
      tell(peer,{dungeonStart:{dungeon,mode,leader:actor.name}});
      told++;
    }
    return told;
  }
  return {refresh,changed,started,tick,handle};
}

// Damage counts only if it was dealt while in this team, during this monster life.
export function recordTeamHit(log,p,damage) {
  const team=p.fieldTeam?.id;
  if (!team) return;
  const id=Number(p.accountId),old=log.get(id);
  log.set(id,{team,player:p,membership:p.membership,
    total:damage+(old?.team===team && old.membership===p.membership?old.total:0)});
}
export function allies(log,killer,hp) {
  const team=killer.fieldTeam;
  if (!team || !killer.state) return [];
  const result=[];
  for (const {id} of team.members) {
    const hit=log.get(id),p=hit?.player;
    if (hit?.team!==team.id || hit.membership!==p.membership || hit.total<hp*.1 || p===killer || p.fieldTeam?.id!==team.id ||
        !p.state || p.fieldDisconnected || p.disconnectUntil || p.health.deadUntil>Date.now() || p.health.hp<=0 || p.map!==killer.map || p.dungeonRoom!==killer.dungeonRoom ||
        Math.hypot(p.state.x-killer.state.x,p.state.y-killer.state.y)>480) continue;
    result.push(p);
  }
  return result;
}
