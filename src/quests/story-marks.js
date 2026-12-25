import {chapterCampProgress, chapterHunt, chapterOneView, recordChapterHunt, recordChapterOne} from './chapter-one.js';

// Điểm nhiệm vụ trên bản đồ ngoài Tông Môn: chọn chỗ cần xem, hiện nút tương tác, ghi bước và chỉ đường.
// mainMarks: theo mã bước chính tuyến. workMarks: danh sách việc phụ. act: việc riêng thay cho ghi bước ngay.
// spots: chỗ ở của từng loài trong các chuyến săn, theo mã loài. Chưa săn đủ thì điểm nhiệm vụ nằm ở đó.
// places: hàm trả về các điểm luôn có trên bản đồ theo tình trạng hồ sơ (người đứng đó, lối vào cảnh riêng).
export const interactionRadius = 29;

function setText(element, message) {
  if (element.textContent !== message) element.textContent = message;
}

export function createStoryMarks({hero, hud, canInteract, zone, idleObjective, mainMarks, workMarks = [], camps, spots = {}, places = () => []}) {
  const {player} = hero;
  const {journey, journeyZone, journeyObjective, journeySpeech, interactButton, interactLabel} = hud;
  let speech = '', speechTime = 0;
  let marks = [], nearby, trackedWork;

  function say(message, seconds = 6) {
    speech = message;
    speechTime = seconds;
  }

  function campMark(mark) {
    const camp = camps && chapterCampProgress(player, mark.event);
    const center = camp && !camp.ready && camps[camp.id];
    if (!center) return mark;
    const {x, y} = center;
    return {...mark, x, y, label:`${camp.name} · ${camp.count}/${camp.target}`, requiresCombat:true};
  }

  // Chuyến săn còn dở: dấu nằm ở bầy đang phải hạ.
  function markOf(task, mark) {
    const current = chapterHunt(player, task)?.current;
    if (!current) return campMark(mark);
    const {species, name, killed, count} = current;
    return {...mark, art:undefined, ...spots[species], label:`${name} · ${killed}/${count}`, requiresCombat:true};
  }

  function openMarks(view) {
    const goal = mainMarks[view.step];
    return [...(goal ? [markOf(view.step, goal)] : []),
      ...workMarks.filter(({event}) => view.availableWork.includes(event)).map(mark => markOf(mark.event, mark)),
      ...places(view)];
  }

  function settle({changed, message}, event) {
    if (changed && trackedWork === event) trackedWork = undefined;
    if (message) say(message, 6 + Math.max(0, message.length - 90) / 24);
    if (changed) hud.onChapterProgress?.();
    return changed;
  }

  const record = event => settle(recordChapterOne(player, event), event);

  // Hạ một con yêu thú: đếm cho các chuyến săn đang mở, đủ số thì ghi luôn những việc tự hoàn thành.
  function defeat(species) {
    const {changed, finished, message} = recordChapterHunt(player, species);
    if (!changed) return false;
    // Xong cả việc: lời báo của bầy cuối đi trước phần thưởng.
    if (finished.map(record).some(Boolean)) say(`${message} ${speech}`, 11);
    else {
      if (message) say(message, 8);
      hud.onChapterProgress?.();
    }
    return true;
  }

  function update(dt) {
    const view = chapterOneView(player);
    speechTime = Math.max(0, speechTime - dt);
    marks = openMarks(view);
    const active = view.active || Boolean(mainMarks[view.step]);
    if (journey.hidden === active) journey.hidden = !active;
    nearby = undefined;
    let distance = interactionRadius;
    if (active && canInteract()) {
      for (const mark of marks) {
        if (mark.requiresCombat) continue;
        const gap = Math.hypot(hero.x - mark.x, hero.y - mark.y);
        if (gap >= distance) continue;
        distance = gap;
        nearby = mark;
      }
    }
    if (interactButton.hidden === Boolean(nearby)) interactButton.hidden = !nearby;
    if (nearby) setText(interactLabel, nearby.label);
    if (!active) return;
    setText(journeyZone, zone(hero.x, hero.y));
    setText(journeyObjective, view.objective ?? idleObjective);
    const context = speechTime > 0 ? speech : '';
    setText(journeySpeech, context);
    journeySpeech.hidden = !context;
  }

  function interact() {
    if (!nearby || !canInteract() || Math.hypot(hero.x - nearby.x, hero.y - nearby.y) >= interactionRadius) return;
    const {act, event} = nearby;
    if (act) act({say, record:() => record(event), view:chapterOneView(player)});
    else record(event);
    update(0);
  }

  function chapterDestination(id) {
    const view = chapterOneView(player);
    const main = id === view.step;
    if (main) trackedWork = undefined;
    const spec = main ? mainMarks[id] : view.availableWork.includes(id) && workMarks.find(({event}) => event === id);
    if (!spec) return;
    if (!main) trackedWork = id;
    const target = markOf(id, spec);
    return {x:target.x, y:target.y, radius:target.requiresCombat ? 22 : 14};
  }

  function chapterWorkProgress(id) {
    const hunt = chapterHunt(player, id);
    if (hunt) return hunt.ready ? workMarks.find(mark => mark.event === id)?.label : `Hạ ${hunt.current.name} · ${hunt.current.killed}/${hunt.current.count}`;
    const camp = camps && chapterCampProgress(player, id);
    if (!camp) return;
    const {name, count, target, ready} = camp;
    return ready ? `${count}/${target} · ${workMarks.find(mark => mark.event === id)?.label}` : `Hạ ${name} · ${count}/${target}`;
  }

  return {update, interact, chapterDestination, chapterWorkProgress, say, record, defeat,
    trackedChapterWork:() => trackedWork, markers:() => marks};
}
