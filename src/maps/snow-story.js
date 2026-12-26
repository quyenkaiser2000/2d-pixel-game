import {recordChapterCampDefeat} from '../quests/chapter-one.js';
import {metEncounter} from '../quests/encounters.js';
import {createStoryMarks} from '../quests/story-marks.js';
import {encounterTalk, openToday} from '../story/scenes.js';
import {patrolBox} from '../story/wolf-stage.js';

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

export function createSnowStory(world, hero, hud, encounter, canInteract) {
  const {player} = hero;

  const faceWolf = () => hud.openQuestDialogue?.(encounterTalk(player, 'wolf-king', () => hud.enterStory?.('wolf-king')));
  // Hôm nào có cơ duyên thì Lang Vương nằm giữ gốc tùng. Hộp của đội tuần chỉ còn tới lần đầu hạ được nó.
  const story = createStoryMarks({hero, hud, canInteract, camps:world.chapterCamps, workMarks, mainMarks,
    zone:world.snowLocation, idleObjective:'Tuần tra Rừng Tuyết',
    places:() => openToday(player, 'wolf-king') ? [{...patrolBox, omen:'wolf', label:'Tới gần Tuyết Lang Vương', act:faceWolf, art:metEncounter(player, 'token') ? undefined : 'patrol-box-0', artX:-4, artY:6, guard:{x:-58, y:16}, lift:4}] : []
  });

  function defeatCampCreature(campId, spawnId) {
    if (!recordChapterCampDefeat(player, campId, spawnId)) return false;
    hud.onChapterProgress?.();
    return true;
  }

  return {...story, defeatCampCreature};
}
