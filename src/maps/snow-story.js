import {chapterCampProgress, chapterOneView, recordChapterCampDefeat, recordChapterOne} from '../quests/chapter-one.js';

const interactionRadius = 29;
const mainMarks = {
  'snow-patrol': {event:'bridge', x:293, y:292, label:'Giữ mốc tuần', main:true},
  'snow-ice': {event:'ice', x:177, y:304, label:'Lấy mẫu băng ngược dòng', main:true},
  'snow-camp': {event:'camp', x:1207, y:374, label:'Kiểm tra trạm tuần tắt lửa', main:true}
};
const workMarks = [
  {event:'snow-tracks', x:702, y:189, label:'Khảo sát vệt chân ven hồ'},
  {event:'snow-lantern', x:446, y:348, label:'Kéo rương tiếp tế'},
  {event:'snow-supply', x:543, y:319, label:'Nhóm bếp giữ ấm'},
  {event:'snow-shrine', x:600, y:112, label:'Thắp hương Miếu đá'},
  {event:'snow-spring', x:2020, y:1048, label:'Múc nước Ngọc Tuyền'},
  {event:'snow-pass', x:1570, y:960, label:'Dựng cờ hiệu Thiên Tuyết Quan'},
  {event:'snow-fox', x:431, y:1300, label:'Nhặt Tuyết Liên Tử'},
  {event:'snow-silk', x:1700, y:1640, label:'Gỡ kén băng'},
  {event:'snow-bear', x:2150, y:500, label:'Xem vết nanh trước hang'}
];

function setText(element, message) {
  if (element.textContent !== message) element.textContent = message;
}

export function createSnowStory(world, hero, hud, encounter, canInteract, {serverWolf = false} = {}) {
  const {player} = hero;
  const {journey, journeyZone, journeyObjective, journeySpeech, interactButton, interactLabel} = hud;
  let speech = '', speechTime = 0;
  let marks = [], nearby, trackedWork;

  function activeMark(mark) {
    const camp = chapterCampProgress(player, mark.event);
    const center = camp && !camp.ready && world.chapterCamps?.[camp.id];
    if (!center) return mark;
    const {x, y} = center;
    return {...mark, x, y, label:`${camp.name} · ${camp.count}/${camp.target}`, requiresCombat:true};
  }

  function record(event) {
    const {changed, message} = recordChapterOne(player, event);
    if (changed && trackedWork === event) trackedWork = undefined;
    if (message) {
      speech = message;
      speechTime = 6;
    }
    if (changed) hud.onChapterProgress?.();
  }

  function defeatCampCreature(campId, spawnId) {
    if (!recordChapterCampDefeat(player, campId, spawnId)) return false;
    hud.onChapterProgress?.();
    return true;
  }

  function update(dt) {
    let view = chapterOneView(player);
    speechTime = Math.max(0, speechTime - dt);
    const goal = mainMarks[view.step];
    marks = workMarks.filter(({event}) => view.availableWork.includes(event)).map(activeMark);
    if (goal) marks.unshift(activeMark(goal));
    const active = view.active || Boolean(goal);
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
    setText(journeyZone, world.snowLocation(hero.x, hero.y));
    setText(journeyObjective, view.objective ?? 'Tuần tra Rừng Tuyết');
    const context = speechTime > 0 ? speech : '';
    setText(journeySpeech, context);
    journeySpeech.hidden = !context;
  }

  function interact() {
    if (!nearby || !canInteract() || Math.hypot(hero.x - nearby.x, hero.y - nearby.y) >= interactionRadius) return;
    record(nearby.event);
    update(0);
  }

  function chapterDestination(id) {
    const view=chapterOneView(player);
    if(id===view.step) trackedWork=undefined;
    const mark=id===view.step ? mainMarks[id] : view.availableWork.includes(id) &&
      workMarks.find(({event})=>event===id);
    if(mark) {
      if(id!==view.step) trackedWork=id;
      const target=activeMark(mark);
      return {x:target.x,y:target.y,radius:target.requiresCombat ? 22 : 14};
    }
  }

  function chapterWorkProgress(id) {
    const camp = chapterCampProgress(player, id);
    if (!camp) return;
    const {name, count, target, ready} = camp;
    return ready ? `${count}/${target} · ${workMarks.find(mark => mark.event === id)?.label}` : `Hạ ${name} · ${count}/${target}`;
  }

  return {update, interact, chapterDestination, chapterWorkProgress, defeatCampCreature,
    trackedChapterWork:() => trackedWork, markers:() => marks};
}
