import {chapterCampProgress, chapterClues, chapterOneView, recordChapterClue, recordChapterOne} from './chapter-one.js';

// Điểm nhiệm vụ trên bản đồ ngoài Tông Môn: chọn chỗ cần xem, hiện nút tương tác, ghi bước và chỉ đường.
// mainMarks: theo mã bước chính tuyến. workMarks: danh sách việc phụ. Mỗi điểm có thể thêm
//   clues: vị trí từng dấu vết phải xem trước, decoys: chỗ đoán sai kèm lời nhắc,
//   lookout: nơi dẫn đường tới khi người chơi phải tự đoán, act: việc riêng thay cho ghi bước ngay.
// places: hàm trả về các điểm luôn có trên bản đồ theo tình trạng hồ sơ (người đứng đó, lối vào cảnh riêng).
export const interactionRadius = 29;

function setText(element, message) {
  if (element.textContent !== message) element.textContent = message;
}

export function createStoryMarks({hero, hud, canInteract, zone, idleObjective, mainMarks, workMarks = [], camps, places = () => []}) {
  const {player} = hero;
  const {journey, journeyZone, journeyObjective, journeySpeech, interactButton, interactLabel} = hud;
  let speech = '', speechTime = 0;
  let marks = [], nearby, trackedWork, remindedStep;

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

  function marksOf(step, spec) {
    const {clues, decoys, lookout, ...mark} = spec;
    const trail = chapterClues(player, step);
    if (trail && !trail.ready) return trail.next.map(({id}) => ({...clues[id], step, clue:id, main:mark.main}));
    return [campMark(mark), ...(decoys ?? []).map(decoy => ({...decoy, step, main:mark.main}))];
  }

  function openMarks(view) {
    const goal = mainMarks[view.step];
    return [...(goal ? marksOf(view.step, goal) : []),
      ...workMarks.filter(({event}) => view.availableWork.includes(event)).flatMap(mark => marksOf(mark.event, mark)),
      ...places(view)];
  }

  function settle({changed, message}, event) {
    if (changed && trackedWork === event) trackedWork = undefined;
    if (message) say(message, 6 + Math.max(0, message.length - 90) / 24);
    if (changed) hud.onChapterProgress?.();
    return changed;
  }

  const record = event => settle(recordChapterOne(player, event), event);

  function update(dt) {
    const view = chapterOneView(player);
    speechTime = Math.max(0, speechTime - dt);
    marks = openMarks(view);
    // Tới chỗ nhìn được cả vùng: nhắc cách đoán một lần, vì từ đây người chơi phải tự chọn.
    const lookout = marks.length > 1 && !marks[0].clue && mainMarks[view.step]?.lookout;
    if (lookout && remindedStep !== view.step && Math.hypot(hero.x - lookout.x, hero.y - lookout.y) < lookout.radius) {
      remindedStep = view.step;
      say(view.objective, 10);
    }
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
    const {reply, clue, step, act, event} = nearby;
    if (reply) say(reply, 8);
    else if (clue) settle(recordChapterClue(player, step, clue));
    else if (act) act({say, record:() => record(event), view:chapterOneView(player)});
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
    const open = marksOf(id, spec);
    // Phải tự đoán giữa nhiều chỗ: chỉ dẫn tới nơi nhìn được cả vùng, không chỉ thẳng đáp án.
    if (spec.lookout && open.length > 1 && !open[0].clue) return {...spec.lookout};
    const [target] = open.sort((a, b) => Math.hypot(a.x - hero.x, a.y - hero.y) - Math.hypot(b.x - hero.x, b.y - hero.y));
    return {x:target.x, y:target.y, radius:target.requiresCombat ? 22 : 14};
  }

  function chapterWorkProgress(id) {
    const clues = chapterClues(player, id);
    if (clues) return clues.ready ? workMarks.find(mark => mark.event === id)?.label : `${clues.label} · ${clues.count}/${clues.target}`;
    const camp = camps && chapterCampProgress(player, id);
    if (!camp) return;
    const {name, count, target, ready} = camp;
    return ready ? `${count}/${target} · ${workMarks.find(mark => mark.event === id)?.label}` : `Hạ ${name} · ${count}/${target}`;
  }

  return {update, interact, chapterDestination, chapterWorkProgress, say, record,
    trackedChapterWork:() => trackedWork, markers:() => marks};
}
