import {randomUUID} from 'node:crypto';
import {dungeons,difficultyModes} from '../src/maps/dungeons.js';
import {pointsLabel} from '../src/skills/skill-grades.js';
import {fieldAction,partyView} from './field-party.mjs';
import {managePartyDungeons} from './party-dungeons.mjs';

const q=(sql,...params)=>({sql,params});
const uid=p=>Number(p.accountId);
const open=p=>p?.realmAccess?.dungeon===true;
const locked='Chưa vượt độ khó trước.';
const validMode=n=>Number.isInteger(n) && Boolean(difficultyModes[n]);
const validGate=(level,power)=>Number.isInteger(level) && level>=5 && level<=11 &&
  Number.isInteger(power) && power>=0 && power<=9999999;

// Membership changes use the same DB transaction and party lock as normal invitations.
export function* lobbyQuery(id,{action,room,now,dungeon,mode}){
  const team=yield* partyView(id);
  const cleared=yield q('select mode from @dungeon_clears where account_id=? and dungeon_id=?',id,dungeon);
  const wins=cleared.map(r=>r.mode);
  if(action==='view'){
    const blocks=yield q("select owner,peer from @social_links where kind='block' and (owner=? or peer=?)",id,id);
    const roster=team?yield q(`select m.account_id,m.ready_until,c.mode from @party_members m
      left join @dungeon_choices c on c.party_id=m.party_id where m.party_id=?`,team.id):[];
    const ready=roster.filter(m=>Number(m.ready_until)>now).map(m=>Number(m.account_id));
    const [active]=team?yield q('select id from @dungeon_runs where party_id=? and expires_at>? and completed_at is null',team.id,now):[];
    return {team,wins,ready,mode:roster[0]?.mode??0,active:!!active,blocks:blocks.map(b=>Number(b.owner)===id?Number(b.peer):Number(b.owner))};
  }
  if(mode && !wins.includes(mode-1))return {error:locked};
  if(action==='host'){
    if(team && team.leader!==id)return {error:'Chỉ trưởng đội được đăng tuyển.'};
    if(!team){
      const result=yield* managePartyDungeons(id,{action:'create'},now);
      if(result.status!==200)return {error:result.message};
    }
    const result=yield* managePartyDungeons(id,{action:'mode',id:dungeon,mode},now);
    if(result.status!==200)return {error:result.message};
    return {team:yield* partyView(id)};
  }
  if(action==='join'){
    if(team)return {error:'Bạn đã có tổ đội.'};
    yield q('select id from @accounts where id=? @lock',id);
    yield q('select id from @parties where id=? @lock',room.team);
    const [dest]=yield q('select dungeon_id from @dungeon_destinations where party_id=?',room.team);
    if((dest?.dungeon_id??'dong-bang-mach')!==dungeon)return {error:'Phòng đã đổi bí cảnh.'};
    const [choice]=yield q('select mode from @dungeon_choices where party_id=?',room.team);
    if((choice?.mode??0)!==mode)return {error:'Phòng đã đổi độ khó.'};
    const blocked=yield q(`select 1 from @social_links where kind='block' and
      ((owner=? and peer in (select account_id from @party_members where party_id=?)) or
       (peer=? and owner in (select account_id from @party_members where party_id=?))) limit 1`,id,room.team,id,room.team);
    if(blocked.length)return {error:'Không thể tham gia tổ đội này.'};
    return yield* fieldAction(id,{action:'join',team:room.team,target:room.leader,now});
  }
}

const card=p=>({id:uid(p),name:p.name,realm:p.realm,power:p.power,appearance:p.appearance,skin:p.skin,online:true});
const qualifies=(p,r)=>open(p) && p.points>=r.level && p.power>=r.power;
const unavailable='Phòng đã đóng hoặc không còn chỗ.';

// Listings are short-lived. The party, readiness and dungeon run remain in persistent storage.
export function createLobby(online,tell,store,field,announce){
  const rooms=new Map(),requests=new Map(),lastPost=new Map();
  const ask=(id,action,dungeon,now,extra)=>store.social(id,{op:'lobby',action,dungeon,now,...extra});
  const notify=(p,notice)=>p && tell(p,{lobbyNotice:notice});
  function close(key){
    rooms.delete(key);
    for(const [id,r] of requests)if(r.key===key)requests.delete(id);
  }
  function invalidate(id){
    for(const [key,r] of rooms)if(r.leader===Number(id))close(key);
  }
  function prune(all,now){
    for(const [key,r] of rooms){
      const owner=all.get(r.leader);
      if(r.until<=now || owner?.teamRevision!=null && (owner.fieldTeam?.id!==r.team || owner.fieldTeam.leader!==r.leader || owner.dungeonRoom))close(key);
    }
    for(const [id,r] of requests)if(r.until<=now || all.get(id)?.fieldTeam)requests.delete(id);
    for(const [id,time] of lastPost)if(now-time>=30000)lastPost.delete(id);
  }
  async function handle(p,input,now){
    const id=uid(p),{action,dungeon,mode,key,target}=input;
    const reply=data=>tell(p,{lobby:data});
    const fail=error=>reply({error});
    if(!open(p) || !dungeons.has(dungeon))return fail('Bí cảnh mở từ Luyện Khí tầng 5.');
    const minLevel=dungeons.get(dungeon).level??5;
    if(p.points<minLevel && action!=='view')return fail('Chưa đủ cảnh giới.');
    const all=new Map(online().map(a=>[uid(a),a]));
    if(all.get(id)!==p)return;
    const state=await ask(id,'view',dungeon,now);
    if(state.team?.id!==p.fieldTeam?.id)await field.changed(id);
    prune(all,now);
    const members=t=>t.members.map(m=>all.has(m.id)?card(all.get(m.id)):{...m,online:false});
    const available=r=>{
      const host=all.get(r.leader);
      return r.dungeon===dungeon && open(host) && host.fieldTeam?.id===r.team &&
        host.fieldTeam.members.length<3 && !host.fieldTeam.members.some(m=>state.blocks.includes(m.id));
    };
    const own=()=>[...rooms.values()].find(r=>r.team===p.fieldTeam?.id);
    const view=async notice=>{
      const team=p.fieldTeam;
      const listing=own();
      const list=[...rooms.values()].filter(available).map(r=>{
        const party=all.get(r.leader).fieldTeam;
        return {...r,members:members(party),pending:requests.get(id)?.key===r.key,
          eligible:qualifies(p,r) && (!r.mode || state.wins.includes(r.mode-1))};
      });
      const waiting=[];
      if(listing?.leader===id && listing)for(const [guest,req] of requests){
        if(req.key===listing.key && all.has(guest))waiting.push(card(all.get(guest)));
      }
      reply({viewer:id,list,waiting,notice,wins:state.wins,active:state.active,mode:listing?.mode??state.mode,
        dungeon,mine:team?{leader:team.leader,members:members(team).map(m=>({...m,ready:state.team?.id===team.id && state.ready.includes(m.id)})),listing}:null});
    };
    if(action==='view')return view();
    if(state.active || p.dungeonRoom)return fail('Đội đã mở bí cảnh.');
    if(action==='cancel'){requests.delete(id);return view('Đã rút đơn.');}
    async function join(guest,r){
      if(!qualifies(guest,r))return 'Chưa đủ cảnh giới hoặc chiến lực.';
      const result=await ask(uid(guest),'join',dungeon,now,{room:r,mode:r.mode});
      if(result.error)return result.error;
      requests.delete(uid(guest));
      await field.changed(uid(guest));
      if(result.team.members.length===3)close(r.key);
      notify(guest,'Đã gia nhập đội. Chờ trưởng đội mở bí cảnh.');
      notify(all.get(r.leader),guest.name+' đã gia nhập đội.');
    }
    if(action==='apply'){
      const r=rooms.get(key);
      if(state.team || !r || !available(r))return fail(unavailable);
      if(!qualifies(p,r))return fail('Chưa đủ cảnh giới hoặc chiến lực.');
      if(r.mode && !state.wins.includes(r.mode-1))return fail(locked);
      if(r.auto){
        const error=await join(p,r);
        return error?fail(error):view('Đã vào đội.');
      }
      if(now-(p.appliedAt??-Infinity)<3000)return fail('Vui lòng đợi 3 giây trước khi gửi lại.');
      p.appliedAt=now;
      requests.set(id,{key,until:now+90000});
      notify(all.get(r.leader),p.name+' xin vào đội.');
      return view('Đã gửi đơn. Đơn có hiệu lực 90 giây.');
    }
    if(action==='host' || action==='match'){
      const match=action==='match';
      if(!validMode(mode) || (mode && !state.wins.includes(mode-1)))return fail(locked);
      if(match && state.team)return fail('Bạn đã có tổ đội.');
      if(match){
        const candidates=[...rooms.values()].filter(r=>available(r) && r.auto && r.mode===mode && qualifies(p,r))
          .sort((a,b)=>all.get(b.leader).fieldTeam.members.length-all.get(a.leader).fieldTeam.members.length);
        for(const r of candidates){
          if(!await join(p,r))return view('Đã ghép đội.');
        }
      }
      const level=match?minLevel:Math.max(minLevel,input.level),power=match?0:input.power;
      if(!validGate(level,power))return fail('Điều kiện tuyển không hợp lệ.');
      const result=await ask(id,'host',dungeon,now,{mode});
      if(result.error)return fail(result.error);
      await field.changed(id);
      invalidate(id);
      requests.delete(id);
      state.mode=mode;
      if(!match && input.private===true)return view('Phòng riêng chỉ nhận người được mời.');
      const token=randomUUID();
      rooms.set(token,{key:token,team:result.team.id,leader:id,dungeon,mode,level,power,auto:match || input.auto===true,until:now+900000});
      return view(match?'Đang ghép đội. Người phù hợp sẽ tự vào phòng.':'Đã mở tuyển trong 15 phút.');
    }
    const r=rooms.get(key);
    if(!r || r.dungeon!==dungeon || r.leader!==id || r.team!==state.team?.id)return fail(unavailable);
    if(action==='close'){close(key);return view('Đã ngừng tuyển. Đội chuyển sang riêng tư.');}
    if(action==='post'){
      if(!available(r))return fail(unavailable);
      if(lastPost.has(id))return fail('Mỗi 30 giây chỉ đăng tuyển một lần.');
      const text=`Tuyển đội · ${dungeons.get(dungeon).name} · ${difficultyModes[r.mode].name} · ${state.team.members.length}/3 · ${pointsLabel(r.level)} trở lên${r.power?' · '+r.power+' CL':''}`;
      const error=await announce(p,text,key,now,dungeon);
      if(error)return fail(error);
      lastPost.set(id,now);
      return view('Đã đăng lên kênh Thế giới.');
    }
    if(action==='accept' || action==='reject'){
      if(requests.get(target)?.key!==key)return fail('Đơn đã hết hạn.');
      const guest=all.get(target);
      if(action==='reject'){
        requests.delete(target);
        notify(guest,'Trưởng đội đã từ chối đơn.');
        return view('Đã từ chối đơn.');
      }
      if(!guest || !available(r))return fail(unavailable);
      const error=await join(guest,r);
      return error?fail(error):view('Đã nhận thành viên.');
    }
    return fail('Thao tác không hợp lệ.');
  }
  // Two simultaneous quick matches must not both create empty teams.
  let tail=Promise.resolve();
  function receive(p,input,now){
    const task=tail.then(()=>handle(p,input,now));
    tail=task.catch(()=>{});
    return task;
  }
  return {receive,invalidate};
}
