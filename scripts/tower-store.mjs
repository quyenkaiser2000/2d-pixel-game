import {restorePlayer,snapshotPlayer} from '../src/characters/player-save.js';
import {applyTower,restoreTower,setTowerChampion,towerProfile,weekKey} from '../src/tower/progress.js';
import {domainTrial,openDomainTrial,tuyetHocJourney,winDomainTrial} from '../src/skills/tuyet-hoc.js';
import {daoCoOf,heartTrial,winHeartTrial} from '../src/characters/dao-co.js';
import {chapterOneKey} from '../src/quests/chapter-one.js';
import {encounterDraw} from '../src/quests/encounters.js';
import {entryRefusal,storyRefusal,storyScenes,winStory} from '../src/story/scenes.js';
import {gainInsight} from '../src/skills/sword-study.js';
import {comprehensionJourney} from '../src/skills/comprehension.js';
import {recordDaily} from './daily-store.mjs';
import {dayAt,putLoot} from './loot-store.mjs';

export const sqliteTowerSchema=`
  create table if not exists tower_scores (
    account_id integer not null references accounts(id) on delete cascade,
    mode text not null check (mode in ('permanent','weekly')),
    period text not null,
    floor integer not null check (floor between 1 and 100),
    elapsed integer not null check (elapsed between 1 and 180000),
    reached_at integer not null,
    profile text not null,
    primary key (account_id,mode)
  ) strict;
  create index if not exists tower_board on tower_scores
    (mode,period,floor desc,elapsed,reached_at,account_id);
  create table if not exists tower_pioneers (
    floor integer primary key,
    account_id integer,
    profile text
  ) strict;
  insert or ignore into tower_pioneers(floor) values (10);
`;

export const towerSaveKey='thong-thien-thap';
export function readTower(quests) {
  const row=quests.find(item=>item.map===towerSaveKey);
  if(!row) return {};
  return {tower:restoreTower(JSON.parse(row.objective))};
}

const query=(sql,...params)=>({sql,params});
const ordered=`order by floor desc, elapsed, reached_at, account_id`;
const score=(mode,period)=>query(`select account_id,profile,floor,elapsed from @tower_scores
  where mode=? and period=? ${ordered} limit 100`,mode,period);

function entry(row,accountId) {
  return {...JSON.parse(row.profile),mine:String(row.account_id)===String(accountId)};
}

// The caller locks the account and commits the progress, inventory and score together.
export function* settleTower(accountId,saved,command,now) {
  const {type,weekly,floor,ms,revision}=command??{};
  const {player,location}=restorePlayer(saved.progress);
  const profile=saved.character;
  if(profile) {
    player.name=profile.legacy?saved.username:profile.name;
    player.appearance=profile.appearance;
    player.skin=profile.skin;
  }
  // Tâm Ma trước cửa ải Trúc Cơ. rank của lệnh là bậc sắp lên, rank trả về là độ khôn của bóng.
  if(type==='heart' || type==='heart-win') {
    const trial=heartTrial(player);
    if(!trial || trial.level!==command.rank) return {ok:false,message:'Hiện không có Tâm Ma cần vượt qua.',progress:saved.progress,revision:saved.revision};
    if(type==='heart') return {ok:true,rank:trial.rank,progress:saved.progress,revision:saved.revision};
    winHeartTrial(player,trial.level);
    return {ok:true,rank:trial.rank,daoCo:daoCoOf(player),progress:snapshotPlayer(player,location),revision:saved.revision+1};
  }
  // Cơ duyên: dấu đã gặp, đồ rơi và cảm ngộ chỉ được ghi khi phòng trên máy chủ báo thắng.
  // startedAt: lúc vào trận. Trận vào trước 0 giờ, thắng sau 0 giờ thì vẫn là lượt của ngày cũ.
  if(type==='story' || type==='story-win') {
    const {scene,runId,startedAt=now}=command,keep={progress:saved.progress,revision:saved.revision};
    const refusal=type==='story'?entryRefusal(player,scene,now):storyRefusal(player,scene);
    if(refusal) return {ok:false,closed:true,message:refusal,...keep};
    if(type==='story') return {ok:true,...keep};
    const {loot,insight:odds}=storyScenes[scene],event=loot+':'+runId;
    const gifts=yield* putLoot(accountId,event,loot,now,dayAt(startedAt));
    const first=winStory(player,scene,startedAt),insight=gifts && odds?gainInsight(player,odds):undefined;
    return {ok:true,first,insight,loot:gifts && {event,gifts:gifts.map(({id,name,count})=>({id,name,count}))},
      chapter:player.journeys[chapterOneKey],study:player.journeys[comprehensionJourney],encounters:encounterDraw(player),
      progress:snapshotPlayer(player,location),revision:saved.revision+1};
  }
  // Truyền thừa Kiếm Vực dùng chung khóa nhân vật và phòng đấu với tháp, không đụng tới bảng xếp hạng.
  if(type==='trial-open' || type==='trial' || type==='trial-win') {
    const trial=domainTrial(player);
    const refuse=message=>({ok:false,message,progress:saved.progress,revision:saved.revision});
    if(!trial) return refuse('Kiếm Vực đã đạt bậc Thượng.');
    if(type==='trial') return trial.ready && trial.rank===command.rank
      ? {ok:true,progress:saved.progress,revision:saved.revision}
      : refuse(trial.opened?'Cần '+trial.gateLabel+' mới được vào truyền thừa.':'Cần ghép bí tịch trước.');
    if(type==='trial-open' && !openDomainTrial(player)) return refuse('Chưa đủ tàn quyển.');
    if(type==='trial-win' && !winDomainTrial(player,command.rank)) return refuse('Trận truyền thừa này không còn hiệu lực.');
    return {ok:true,rank:command.rank,arts:player.journeys[tuyetHocJourney],progress:snapshotPlayer(player,location),revision:saved.revision+1};
  }
  // Serialize record announcements across accounts, including a simultaneous first clear.
  const lock=type==='clear'?' @lock':'';
  const [pioneer]=yield query('select account_id,profile from @tower_pioneers where floor=10'+lock);
  const week=weekKey(now);
  const board={
    permanent:(yield score('permanent','')).map(row=>entry(row,accountId)),
    weekly:(yield score('weekly',week)).map(row=>entry(row,accountId)),
    first:pioneer?.profile?entry(pioneer,accountId):null
  };
  const stale=revision!==undefined && revision!==saved.revision && ['buy','claim','equip'].includes(type);
  const result=applyTower(player,stale?{type:'view'}:command,now,board);
  if(stale) return {...result,ok:false,message:'Tiến độ đã thay đổi. Hãy mở lại Thông Thiên Tháp.'};
  if(!result.ok || type==='start' || type==='view') {
    return {...result,progress:saved.progress,revision:saved.revision};
  }
  // Nhật Vụ: mỗi lần vượt tầng do phòng tháp trên máy chủ báo về.
  if(type==='clear' && result.ok && Number.isSafeInteger(floor)) yield* recordDaily(accountId,`tower:${floor}:${now}`,{kind:'tower',target:floor},now);
  if(type==='clear' && result.record) {
    const mode=weekly?'weekly':'permanent';
    const period=weekly?week:'';
    const previous=board[mode][0];
    const record={...towerProfile(player),floor,ms};
    const serialized=JSON.stringify(record);
    yield query(`insert into @tower_scores(account_id,mode,period,floor,elapsed,reached_at,profile)
      values(?,?,?,?,?,?,?) on conflict(account_id,mode) do update set
      period=excluded.period,floor=excluded.floor,elapsed=excluded.elapsed,
      reached_at=excluded.reached_at,profile=excluded.profile`,
      accountId,mode,period,floor,ms,now,serialized);
    if(!weekly && floor===10 && !board.first) {
      yield query('update @tower_pioneers set account_id=?,profile=? where floor=10 and profile is null',accountId,serialized);
      board.first={...record,mine:true};
    }
    board[mode]=(yield score(mode,period)).map(row=>entry(row,accountId));
    result.record=!previous || floor>previous.floor || floor===previous.floor && ms<previous.ms;
    if(weekly) setTowerChampion(player.tower,board.weekly[0].mine);
  }
  return {...result,progress:snapshotPlayer(player,location),revision:saved.revision+1};
}
