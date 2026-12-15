// Nhật Vụ Tông Môn phía máy chủ. Bảng việc, sự kiện tiến độ và điểm danh nằm ở bảng riêng,
// không đi qua bản lưu của trình duyệt, nên trình duyệt không tự cộng được tiến độ hay Cống hiến.
import {restorePlayer, snapshotPlayer} from '../src/characters/player-save.js';
import {boardPoints, boardProgress, checkinReward, createDailyBoard, dailyDay, dailyMilestones, dailyMonth,
  dailyUnlocked, dayOfMonth, daysInMonth, milestoneRewards, nextReset, previousDay, rerollCosts, rerollQuest,
  checkinMilestones} from '../src/quests/daily-quests.js';
import {grantGifts} from './loot-store.mjs';

export const sqliteDailySchema = `
  create table if not exists daily_boards (
    account_id integer not null references accounts(id) on delete cascade,
    day text not null,
    band integer not null,
    quests text not null,
    claimed text not null default '[]',
    rerolls integer not null default 0,
    settled integer not null default 0,
    primary key(account_id,day)
  ) strict;
  create table if not exists daily_events (
    account_id integer not null references accounts(id) on delete cascade,
    day text not null,
    event_id text not null,
    kind text not null,
    target text,
    amount integer not null,
    at integer not null,
    primary key(account_id,day,event_id)
  ) strict;
  create table if not exists daily_checkins (
    account_id integer not null references accounts(id) on delete cascade,
    month text not null,
    count integer not null,
    last_day text not null,
    primary key(account_id,month)
  ) strict;
`;

const query = (sql, ...params) => ({sql, params});
const failure = (message, status = 409) => ({status, message});
const keepDays = 8;

function dayBefore(day, count) {
  let result = day;
  for (let index = 0; index < count; index++) result = previousDay(result);
  return result;
}

// Ghi một sự kiện đã được máy chủ xác nhận. Trùng mã sự kiện thì bỏ qua, nên gọi lại không cộng đôi.
export function* recordDaily(accountId, eventId, {kind, target, amount = 1}, now) {
  if (accountId == null || !kind || !(amount > 0)) return;
  const [account] = yield query('select id from @accounts where id=?', accountId);
  if (!account) return;
  yield query(`insert into @daily_events(account_id,day,event_id,kind,target,amount,at) values (?,?,?,?,?,?,?)
    on conflict(account_id,day,event_id) do nothing`,
    accountId, dailyDay(now), eventId, kind, target == null ? null : String(target), Math.floor(amount), now);
}

export function* purgeDaily(now) {
  const cutoff = dayBefore(dailyDay(now), keepDays);
  yield query('delete from @daily_events where day<?', cutoff);
  yield query('delete from @daily_boards where day<?', cutoff);
}

const parseBoard = row => row && {day:row.day, band:Number(row.band), quests:JSON.parse(row.quests),
  claimed:JSON.parse(row.claimed), rerolls:Number(row.rerolls), settled:Number(row.settled)};

function* eventsFor(accountId, day) {
  return yield query('select event_id,kind,target,amount from @daily_events where account_id=? and day=?', accountId, day);
}

// Mốc đã đạt mà quên nhận ở ngày cũ: chuyển vào Thưởng chờ nhận (đăng nhập sẽ tự nhận).
function* settleOldBoards(accountId, today, now) {
  const rows = yield query('select * from @daily_boards where account_id=? and day<? and settled=0', accountId, today);
  for (const row of rows) {
    const board = parseBoard(row);
    const points = boardPoints(board, boardProgress(board, yield* eventsFor(accountId, board.day)));
    const gifts = mergeGifts(dailyMilestones.filter(mark => mark <= points && !board.claimed.includes(mark))
      .flatMap(mark => milestoneRewards(board.band, mark)));
    if (gifts.length) {
      yield query(`insert into @loot_receipts(account_id,event_id,source,window_key,rolled_at,claimed_at,gifts)
        values (?,?,?,?,?,?,?) on conflict(account_id,event_id) do nothing`,
        accountId, 'daily:' + board.day, 'daily-quest', board.day, now, null, JSON.stringify(gifts));
    }
    yield query('update @daily_boards set settled=1 where account_id=? and day=?', accountId, board.day);
  }
}

function mergeGifts(list) {
  const merged = new Map();
  for (const item of list) {
    const existing = merged.get(item.id);
    if (existing) existing.count += item.count;
    else merged.set(item.id, {...item});
  }
  return [...merged.values()];
}

function* loadBoard(accountId, player, now, {create = true} = {}) {
  const today = dailyDay(now);
  yield* settleOldBoards(accountId, today, now);
  const [row] = yield query('select * from @daily_boards where account_id=? and day=?', accountId, today);
  if (row) return parseBoard(row);
  if (!create) return;
  const [before] = yield query('select * from @daily_boards where account_id=? and day=?', accountId, previousDay(today));
  const board = createDailyBoard(player, {accountId, day:today, yesterday:parseBoard(before)});
  yield query(`insert into @daily_boards(account_id,day,band,quests,claimed,rerolls,settled) values (?,?,?,?,?,?,0)
    on conflict(account_id,day) do nothing`, accountId, today, board.band, JSON.stringify(board.quests), '[]', 0);
  return board;
}

function* checkinFor(accountId, now) {
  const [row] = yield query('select count,last_day from @daily_checkins where account_id=? and month=?', accountId, dailyMonth(now));
  return {count:Number(row?.count ?? 0), today:row?.last_day === dailyDay(now)};
}

function describe(board, events, checkin, now) {
  const progress = boardProgress(board, events);
  const points = boardPoints(board, progress);
  const month = dailyMonth(now);
  const total = daysInMonth(month);
  return {
    day:board.day, band:board.band, resetAt:nextReset(now), points,
    quests:board.quests.map((quest, index) => ({...quest, progress:progress[index], done:progress[index] >= quest.goal})),
    milestones:dailyMilestones.map(mark => ({points:mark, gifts:milestoneRewards(board.band, mark),
      claimed:board.claimed.includes(mark), ready:points >= mark && !board.claimed.includes(mark)})),
    rerolls:{used:board.rerolls, left:Math.max(0, rerollCosts.length - board.rerolls), cost:rerollCosts[board.rerolls] ?? null},
    checkin:{month, days:total, today:dayOfMonth(board.day), count:checkin.count, done:checkin.today,
      milestones:checkinMilestones,
      rewards:Array.from({length:total}, (_, index) => checkinReward(index + 1))}
  };
}

export function* dailyView(accountId, saved, now) {
  if (!saved.progress) return failure('Hãy tạo nhân vật trước.');
  const {player} = restorePlayer(saved.progress);
  if (!dailyUnlocked(player)) return failure('Nhật Vụ Tông Môn mở ở nhiệm vụ chính Săn quái và phần thưởng (Luyện Khí tầng 1).', 403);
  const board = yield* loadBoard(accountId, player, now);
  return {status:200, view:describe(board, yield* eventsFor(accountId, board.day), yield* checkinFor(accountId, now), now)};
}

// Bên gọi giữ giao dịch và khóa tài khoản; trả về tiến độ mới để ghi cùng giao dịch.
export function* applyDaily(accountId, saved, {action, id, revision}, now) {
  if (!saved.progress) return failure('Hãy tạo nhân vật trước.');
  if (revision !== saved.revision) return failure('Tiến độ đã thay đổi. Hãy mở lại bảng Hằng ngày.');
  const {player, location} = restorePlayer(saved.progress);
  if (!dailyUnlocked(player)) return failure('Nhật Vụ Tông Môn chưa mở.', 403);
  let board = yield* loadBoard(accountId, player, now);
  let events = yield* eventsFor(accountId, board.day);
  let gifts = [], message;
  if (action === 'checkin') {
    const checkin = yield* checkinFor(accountId, now);
    if (checkin.today) return failure('Hôm nay đã điểm danh.');
    const count = checkin.count + 1;
    if (count > daysInMonth(dailyMonth(now))) return failure('Tháng này đã điểm danh đủ.');
    yield query(`insert into @daily_checkins(account_id,month,count,last_day) values (?,?,?,?)
      on conflict(account_id,month) do update set count=excluded.count,last_day=excluded.last_day`,
      accountId, dailyMonth(now), count, board.day);
    gifts = checkinReward(count);
    message = `Điểm danh lần ${count} trong tháng.`;
  } else if (action === 'claim') {
    const mark = Number(id);
    if (!dailyMilestones.includes(mark)) return failure('Mốc thưởng không hợp lệ.', 400);
    if (board.claimed.includes(mark)) return failure('Mốc này đã nhận.');
    if (boardPoints(board, boardProgress(board, events)) < mark) return failure('Chưa đủ Cống hiến cho mốc này.');
    board = {...board, claimed:[...board.claimed, mark].sort((a, b) => a - b)};
    yield query('update @daily_boards set claimed=? where account_id=? and day=?', JSON.stringify(board.claimed), accountId, board.day);
    gifts = milestoneRewards(board.band, mark);
    message = `Đã nhận mốc ${mark} Cống hiến.`;
  } else if (action === 'reroll') {
    const result = rerollQuest(board, id, player, boardProgress(board, events), accountId);
    if (result.error) return failure(result.error);
    if (result.cost > player.currency.linhThach) return failure(`Cần ${result.cost} Linh thạch để đổi việc.`);
    player.currency.linhThach -= result.cost;
    board = result.board;
    yield query('update @daily_boards set quests=?,rerolls=? where account_id=? and day=?',
      JSON.stringify(board.quests), board.rerolls, accountId, board.day);
    message = result.cost ? `Đã đổi việc (−${result.cost} Linh thạch).` : 'Đã đổi việc (miễn phí).';
  } else if (action === 'turn-in') {
    const quest = board.quests.find(item => item.slot === id);
    if (!quest?.turnIn) return failure('Việc này không cần nộp vật phẩm.', 400);
    if (boardProgress(board, events)[board.quests.indexOf(quest)] >= quest.goal) return failure('Đã nộp rồi.');
    const materials = player.equipment.materials;
    const missing = quest.items.find(item => (materials[item.id] ?? 0) < item.count);
    if (missing) return failure(`Chưa đủ ${missing.count} ${missing.name}.`);
    for (const item of quest.items) materials[item.id] -= item.count;
    yield* recordDaily(accountId, 'turn-in:' + quest.key, {kind:'turn-in', target:quest.key}, now);
    events = yield* eventsFor(accountId, board.day);
    message = 'Đã nộp vật phẩm cho Chấp sự Nhật Vụ.';
  } else return failure('Thao tác không hợp lệ.', 400);
  grantGifts(player, gifts);
  return {status:200, progress:snapshotPlayer(player, location), cultivation:player.cultivation,
    result:{action, id, gifts, message},
    view:describe(board, events, yield* checkinFor(accountId, now), now)};
}

// Sự kiện từ phiên tu luyện: thời gian vận công đã chốt, hái Linh thảo, luyện đan.
export function* recordPlayDaily(accountId, action, result, details, now) {
  if (result.practiced > 0) yield* recordDaily(accountId, `practice:${now}`, {kind:'practice', amount:result.practiced}, now);
  if (!result.view?.changed) return;
  if (action === 'gather') yield* recordDaily(accountId, `herb:${now}`, {kind:'herb'}, now);
  if (action === 'brew') yield* recordDaily(accountId, `pill:${now}`, {kind:'pill', target:details?.recipe}, now);
}
