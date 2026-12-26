import {realmLevel} from '../characters/realm.js';
import {chapterOneKey, chapterOneView, restoreChapterOne} from './chapter-one.js';
import {dailyDay, seeded} from './daily-quests.js';
import {encounterFlags} from './encounter-flags.js';

/* Cơ duyên: đại yêu, cấm địa và người để luận kiếm có chỗ ở cố định trong thế giới, nhưng mỗi ngày chỉ hiện ra ở vài nơi.
   Không ai giao, không chia theo tầng. Mỗi nơi chỉ ghi một dấu ở lần thắng đầu, để lộ ra phần truyện của nơi đó. */
export const metEncounter = (player, flag) => Boolean(player.journeys?.[chapterOneKey]?.flags?.includes(flag));

// Ra ngoài tìm cơ duyên được từ khi thành tu sĩ Luyện Khí.
export const canRoam = player => chapterOneView(player).active;

// Trả về true ở lần gặp đầu.
export function recordEncounter(player, flag) {
  if (!encounterFlags.includes(flag) || metEncounter(player, flag)) return false;
  ((player.journeys ??= {})[chapterOneKey] ??= restoreChapterOne()).flags.push(flag);
  return true;
}

// Nguyệt Đài chỉ hé cấm chế khi trăng lên: 18 giờ tới 6 giờ sáng, giờ Việt Nam.
export const moonHours = Object.freeze({from:18, to:6});
export function moonRisen(now = Date.now()) {
  const hour = new Date(now + 7 * 3_600_000).getUTCHours();
  return hour >= moonHours.from || hour < moonHours.to;
}

/* Vòng rút mỗi ngày. Mã nơi cũng là mã nguồn đồ rơi của nơi đó.
   fit: bậc tu vi vừa sức, tính như realmLevel (Luyện Khí 1–10, Trúc Cơ từ 11). ready: chưa tới được chỗ đó thì không rút.
   from: dưới bậc này chưa có cửa thắng, rút trúng chỉ phí một lượt trong ngày nên cũng không rút. */
const riverDrained = player => ['bell', 'done'].includes(player.journeys?.['vong-trieu']?.stage);
export const encounterPlaces = Object.freeze({
  'tuyet-lang-vuong':{fit:[4, 6]},
  'thanh-dang-yeu-tuong':{fit:[5, 7]},
  'kiem-tu-an-gia':{fit:[1, 8]},
  'han-khi-tran-uyen':{fit:[6, 8]},
  'ta-hanh':{fit:[1, 99]},
  'trieu-tich-xa-quan':{fit:[8, 10], ready:riverDrained},
  'han-nguyet-tran-linh':{fit:[9, 10]},
  'dong-phu-kiem-tu':{fit:[11, 13], from:11},
  'hoa-quy-ngan-nam':{fit:[14, 16], from:12},
  'hac-giao-do-kiep':{fit:[17, 99], from:15}
});
export const encountersPerDay = 3;

// Bản rút của ngày: {day, places, done}. Chơi có tài khoản thì chỉ máy chủ ghi.
export const encounterJourney = 'co-duyen';
export const encounterDraw = player => player.journeys?.[encounterJourney];

export function restoreEncounterDraw(saved) {
  if (typeof saved?.day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(saved.day)) return;
  const known = list => Object.keys(encounterPlaces).filter(id => Array.isArray(list) && list.includes(id));
  const places = known(saved.places).slice(0, encountersPerDay);
  return {day:saved.day, places, done:known(saved.done).filter(id => places.includes(id))};
}

// 0 giờ Việt Nam mỗi người được rút lại, ít nhất một nơi vừa sức. Trả về true khi vừa rút, hôm nay đã rút rồi thì giữ nguyên.
export function drawEncounters(player, seed, now = Date.now()) {
  const day = dailyDay(now);
  if (encounterDraw(player)?.day === day || !canRoam(player)) return false;
  const random = seeded(`co-duyen:${seed}:${day}`), level = realmLevel(player.tier);
  const pool = Object.keys(encounterPlaces).filter(id => level >= (encounterPlaces[id].from ?? 0) && (encounterPlaces[id].ready?.(player) ?? true));
  const suited = pool.filter(id => level >= encounterPlaces[id].fit[0] && level <= encounterPlaces[id].fit[1]);
  const drawn = [];
  for (let from = suited.length ? suited : pool; drawn.length < encountersPerDay && from.length; from = pool.filter(id => !drawn.includes(id))) {
    drawn.push(from[Math.floor(random() * from.length)]);
  }
  (player.journeys ??= {})[encounterJourney] = {day, places:pool.filter(id => drawn.includes(id)), done:[]};
  return true;
}

/* Hôm nay một nơi đang ra sao: open, done (đã thắng nên cơ duyên tan), quiet (không được rút), stale (bản rút của ngày khác).
   Nơi ngoài vòng rút lúc nào cũng open. now: chỉ truyền khi thật sự bước vào. */
export function encounterState(player, place, now) {
  if (!Object.hasOwn(encounterPlaces, place)) return 'open';
  const draw = encounterDraw(player);
  if (now !== undefined && draw?.day !== dailyDay(now)) return 'stale';
  return draw?.done.includes(place) ? 'done' : draw?.places.includes(place) ? 'open' : 'quiet';
}

// Thắng thì cơ duyên ở đó tan. at: lúc vào trận, trận vào trước 0 giờ thì tính cho ngày cũ.
export function closeEncounter(player, place, at) {
  const draw = encounterDraw(player);
  if (draw?.day === dailyDay(at) && draw.places.includes(place) && !draw.done.includes(place)) draw.done.push(place);
}
