import {recordChapterCampDefeat, rewardText} from '../quests/chapter-one.js';
import {createStoryMarks} from '../quests/story-marks.js';
import {patrolBox} from '../story/wolf-stage.js';
import {sealRuin, snowElite} from './snow-camp-layout.js';

// Ngân Tuyết Hoa mọc cạnh chỗ con thú canh nằm.
const silverBloom = {x:snowElite.x + 66, y:snowElite.y + 8};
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
  {event:'snow-bear', x:2150, y:500, label:'Xem vết nanh trước hang'},
  {event:'snow-silver', ...silverBloom, bloom:silverBloom, label:'Hái Ngân Tuyết Hoa', lift:18},
  {event:'seal-layers', x:sealRuin.x, y:sealRuin.y, label:'Gom tàn phù'}
];
const spots = {[snowElite.id]:snowElite, [sealRuin.id]:sealRuin};

export function createSnowStory(world, hero, hud, encounter, canInteract) {
  const {player} = hero;

  function faceWolf({view}) {
    const enter = () => hud.enterStory?.('wolf-king');
    if (!hud.openQuestDialogue) return enter();
    hud.openQuestDialogue({speaker:'Tuyết Lang Vương', role:'Gốc tùng bên suối', kind:'offer', title:view.title,
      text:'Tuyết quanh gốc tùng bị giẫm nát, lông trắng vương trên dây báo của đội tuần. Con sói đầu đàn nằm đè lên chỗ đất mới đắp, thấy bạn thì đứng dậy.',
      objective:'Hạ Tuyết Lang Vương để lấy hộp tuần tra. Đây là trận riêng của bạn, thua thì vào lại, không mất gì.',
      reward:['Lệnh Bài Khuyết', rewardText(view)].filter(Boolean).join(' · '), actionLabel:'Rút kiếm', onConfirm:enter});
  }

  const story = createStoryMarks({hero, hud, canInteract, camps:world.chapterCamps, workMarks, spots,
    zone:world.snowLocation, idleObjective:'Tuần tra Rừng Tuyết',
    mainMarks:{...mainMarks,
      'snow-token':{event:'token', ...patrolBox, main:true, label:'Tới gần Tuyết Lang Vương', act:faceWolf, art:'patrol-box-0', artX:-4, artY:6, guard:{x:-58, y:16}, lift:4}
    }
  });

  function defeatCampCreature(campId, spawnId) {
    const hunted = story.defeat(campId);
    if (!recordChapterCampDefeat(player, campId, spawnId)) return hunted;
    hud.onChapterProgress?.();
    return true;
  }

  return {...story, defeatCampCreature};
}
