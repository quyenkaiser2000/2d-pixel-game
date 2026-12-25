import {chapterDone, rewardText} from '../../quests/chapter-one.js';
import {createStoryMarks} from '../../quests/story-marks.js';
import {zoneAt} from './layout.js';
import {brokenPost, floodPosts, lookout, northStump, patrolSpot, vineGate, westPool} from './story-layout.js';

const patrol = {speaker:'Mạc Tầm', role:'Đệ tử tuần tra', portrait:'patrol'};

export function createLakeStory(hero, hud) {
  const {player} = hero;

  function callPatrol({view}) {
    hud.openQuestDialogue?.({...patrol, kind:'offer', title:view.title,
      text:'Ai ngoài đó? Đừng bước tới, rễ dưới nước đang giữ chân ta. Nó bám theo chỗ nước chảy mạnh. Ống tre ta buộc trên cọc vẫn còn, bên trong là thứ kẻ sửa sổ trực muốn tìm.',
      objective:'Đánh tan Thanh Đằng Yêu Tướng, hoặc mở lạch nước dụ nó về ổ. Bãi rễ là cảnh riêng của bạn, người khác không vào được.',
      reward:['Mảnh Ấn Thật', rewardText(view)].join(' · '), actionLabel:'Lội vào bãi rễ',
      onConfirm:() => hud.enterStory?.('rescue')});
  }
  function talkToPatrol() {
    hud.openQuestDialogue?.({...patrol, kind:'talk',
      text:'Chân ta còn tê, nhưng đi được. Vân khuyết này ta khắc hồi còn học việc: một nửa ở dưới tuyết, một nửa ở tay ngươi. Bản đóng trong sổ lại còn nguyên cả góc, nên bản đó là giả.'});
  }
  function returnToRoots() {
    hud.openQuestDialogue?.({speaker:'Bãi rễ Liên Vụ', role:'Cảnh riêng', kind:'talk', title:'Đánh lại Thanh Đằng Yêu Tướng',
      text:'Rễ đã mọc lại quanh ổ. Lần này không có ai bị giữ, chỉ có bạn và nó.',
      objective:'Hạ Thanh Đằng Yêu Tướng trong 4 phút. Mỗi ngày nhận thưởng 2 lần, thua thì không mất gì.',
      reward:'Thanh Liên Tử, Linh Thạch. Có thể rơi Linh thảo, Hàn Tinh Dược, Liên Tâm Châu, Mảnh Linh Căn.', actionLabel:'Lội vào bãi rễ',
      onConfirm:() => hud.enterStory?.('hunt')});
  }

  const mainMarks = {
    'lake-posts':{event:'posts', x:brokenPost.x, y:brokenPost.y + 13, lift:14, label:'Tìm giữa ba tảng đá', main:true, lookout,
      clues:Object.fromEntries(Object.entries(floodPosts).map(([id, {x, y}]) => [id, {x, y:y + 9, lift:58, label:'Đọc chữ khắc trên cọc lũ'}])),
      decoys:[
        {x:westPool.x, y:westPool.y + 8, label:'Tìm quanh vũng bè dồn',
          reply:'Bè sen dồn hết về đây, vậy đây là cuối dòng. Cọc thứ ba đứng ở đầu dòng, phía bè trôi tới.'},
        {x:northStump.x, y:northStump.y + 11, lift:14, label:'Tìm quanh gốc cây mục',
          reply:'Chỉ là gốc liễu mục, không có vạch sơn đo nước. Bè sen cũng không trôi qua chỗ này.'}
      ]},
    'lake-rescue':{event:'rescue', x:brokenPost.x, y:brokenPost.y + 13, lift:14, label:'Gọi người bên cọc gãy', main:true, act:callPatrol}
  };

  // Nhiệm vụ đã tới đâu thì cảnh vật quanh cọc gãy đổi theo.
  const scenery = () => ({
    roots:chapterDone(player, 'posts'),
    rescued:chapterDone(player, 'rescue'),
    waiting:chapterDone(player, 'rescue')
  });
  const story = createStoryMarks({hero, hud, zone:zoneAt, idleObjective:'Dạo quanh Liên Vụ Đàm', mainMarks,
    canInteract:() => hero.hp > 0,
    places() {
      const {rescued, waiting} = scenery();
      return [
        ...(waiting ? [{x:patrolSpot.x, y:patrolSpot.y + 10, lift:46, label:'Nói chuyện với Mạc Tầm', act:talkToPatrol}] : []),
        ...(rescued ? [{x:vineGate.x, y:vineGate.y, label:'Lội vào bãi rễ', act:returnToRoots}] : [])
      ];
    }
  });
  return {...story, scenery};
}
