import {chapterOneKey, chapterOneView, restoreChapterOne} from './chapter-one.js';
import {encounterFlags} from './encounter-flags.js';

/* Cơ duyên: đại yêu, cấm địa và người để luận kiếm nằm sẵn trong thế giới. Không ai giao, không chia theo tầng.
   Mỗi nơi chỉ ghi một dấu ở lần thắng đầu, để lộ ra phần truyện của nơi đó. */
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
