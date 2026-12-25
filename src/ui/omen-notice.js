import {dailyDay} from '../quests/daily-quests.js';
import {canRoam, encounterDraw} from '../quests/encounters.js';
import {omenLine} from '../story/scenes.js';

const shownFor = 10_000, askAgain = 60_000;

/* Điềm báo cơ duyên: một dòng lúc vào game và mỗi khi sang ngày mới, đợi màn hình trống mới hiện.
   player: nhân vật đang chơi. clock: giờ của game. renew: rút lại cho ngày mới. calm: không có bảng nào đang mở, không đang giao tranh. */
export function createOmenNotice(line, {player, clock, renew, calm}) {
  let told, askedAt = -Infinity, hideAt = Infinity;
  return function tick() {
    const now = clock(), hero = player();
    if (now >= hideAt) {
      line.hidden = true;
      hideAt = Infinity;
    }
    if (!hero) return;
    if (encounterDraw(hero)?.day !== dailyDay(now) && now - askedAt >= askAgain && canRoam(hero)) {
      askedAt = now;
      renew();
    }
    const draw = encounterDraw(hero);
    if (draw?.day !== dailyDay(now) || draw.day === told || !calm()) return;
    told = draw.day;
    const parts = omenLine(hero);
    line.replaceChildren(...parts.flatMap(textContent => [Object.assign(document.createElement('span'), {textContent}), ' ']));
    line.hidden = !parts.length;
    hideAt = now + shownFor;
  };
}
