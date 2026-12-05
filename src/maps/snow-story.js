import {chapterOneView, recordChapterOne} from '../quests/chapter-one.js';

const interactionRadius = 29;
const mainMarks = {
  'snow-patrol': {event:'bridge', x:293, y:292, label:'Giữ mốc tuần', main:true},
  'snow-ice': {event:'ice', x:177, y:304, label:'Lấy mẫu băng ngược dòng', main:true},
  'snow-camp': {event:'camp', x:1207, y:374, label:'Kiểm tra trạm tuần tắt lửa', main:true}
};
const workMarks = [
  {event:'snow-tracks', x:347, y:290, label:'Khảo sát dấu chân dưới băng'},
  {event:'snow-lantern', x:446, y:348, label:'Kéo rương tiếp tế'},
  {event:'snow-supply', x:543, y:319, label:'Nhóm bếp giữ ấm'}
];

function setText(element, message) {
  if (element.textContent !== message) element.textContent = message;
}

export function createSnowStory(world, hero, hud, encounter, canInteract) {
  const {player} = hero;
  const {journey, journeyZone, journeyObjective, journeySpeech, interactButton, interactLabel} = hud;
  let speech = '', speechTime = 0;
  let marks = [], nearby, trackedWork;

  function record(event) {
    const {changed, message} = recordChapterOne(player, event);
    if (changed && trackedWork === event) trackedWork = undefined;
    if (message) {
      speech = message;
      speechTime = 6;
    }
    if (changed) hud.onChapterProgress?.();
  }

  function update(dt) {
    let view = chapterOneView(player);
    if (view.step === 'snow-wolf' && encounter.outcome === 'won') {
      record('wolf');
      view = chapterOneView(player);
    }
    speechTime = Math.max(0, speechTime - dt);
    const goal = mainMarks[view.step];
    marks = workMarks.filter(({event}) => view.availableWork?.includes(event));
    if (goal) marks.unshift(goal);
    const active = view.active || Boolean(goal);
    if (journey.hidden === active) journey.hidden = !active;
    nearby = undefined;
    let distance = interactionRadius;
    if (active && canInteract()) {
      for (const mark of marks) {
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
    if(id===view.step && id==='snow-wolf') {
      const {bridgeY:y,riverX,riverHalfWidth}=world;
      return {x:riverX(y)-riverHalfWidth-12,y,radius:7};
    }
    const mark=id===view.step ? mainMarks[id] : view.availableWork.includes(id) &&
      workMarks.find(({event})=>event===id);
    if(mark) {
      if(id!==view.step) trackedWork=id;
      return {x:mark.x,y:mark.y,radius:14};
    }
  }

  return {update, interact, chapterDestination, trackedChapterWork:() => trackedWork, markers:() => marks};
}
