import {recordChapterCampDefeat, rewardText} from '../quests/chapter-one.js';
import {createStoryMarks} from '../quests/story-marks.js';

const mainMarks = {
  'snow-patrol': {event:'bridge', x:293, y:292, label:'Giữ mốc tuần', main:true},
  'snow-ice': {event:'ice', x:177, y:304, label:'Lấy mẫu băng ngược dòng', main:true},
  'snow-camp': {event:'camp', x:1207, y:374, label:'Kiểm tra trạm tuần tắt lửa', main:true}
};
// Lệnh bài dưới tuyết: ba dấu xuôi theo bờ suối rồi tới hộp tuần tra dưới gốc tùng.
const tokenTrail = {
  'vet-ung': {x:276, y:404, label:'Xem vết ủng kéo lê', art:'boot-trail', artX:42, artY:12},
  'vach-vo': {x:522, y:652, label:'Xem vạch khắc trên vỏ tùng', art:'bark-marks', artX:-25, artY:-13},
  'day-bao': {x:730, y:908, label:'Gỡ đoạn dây báo', art:'warning-rope', artX:31, artY:-6}
};
const patrolBox = {x:893, y:936, artX:34, artY:-1};
const digsNeeded = 3;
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
  let digs = 0;

  function openBox({say, record, view}) {
    if (digs < digsNeeded) digs++;
    if (digs < digsNeeded) return say(digs === 1 ? 'Lớp tuyết trên còn xốp, mới đắp chưa lâu. Đào thêm.' : 'Chạm phải nắp gỗ bọc da. Đào thêm một lượt nữa.');
    if (!hud.openQuestDialogue) return record();
    hud.openQuestDialogue({speaker:'Hộp tuần tra', role:'Gốc tùng bên suối', kind:'turn-in', title:view.title,
      text:'Trong hộp có nửa tấm lệnh bài, góc trên bị khuyết, và mảnh giấy còn ướt: “Đừng tin con dấu trong sổ trực. Hỏi Kỷ Tàng nét khắc này nghĩa là gì.”',
      reward:['Lệnh Bài Khuyết', rewardText(view)].filter(Boolean).join(' · '), actionLabel:'Lấy Lệnh Bài Khuyết',
      onConfirm:record});
  }

  const story = createStoryMarks({hero, hud, canInteract, camps:world.chapterCamps, workMarks,
    zone:world.snowLocation, idleObjective:'Tuần tra Rừng Tuyết',
    mainMarks:{...mainMarks,
      'snow-token': {event:'token', ...patrolBox, main:true, clues:tokenTrail, act:openBox,
        get label() { return digs ? `Đào tiếp · ${digs}/${digsNeeded}` : 'Đào chỗ tuyết mới đắp'; },
        get art() { return `patrol-box-${digs}`; }}
    }
  });

  function defeatCampCreature(campId, spawnId) {
    if (!recordChapterCampDefeat(player, campId, spawnId)) return false;
    hud.onChapterProgress?.();
    return true;
  }

  return {...story, defeatCampCreature};
}
