import {presence} from '../../net/presence.js';
import {chapterDone, chapterOneView, rewardText} from '../../quests/chapter-one.js';
import {createStoryMarks} from '../../quests/story-marks.js';
import {zoneAt} from './layout.js';
import {brokenPost, floodPosts, patrolSpot, vineGate, wormNest} from './story-layout.js';

const patrol = {speaker:'Mạc Tầm', role:'Đệ tử tuần tra', portrait:'patrol'};
const near = ({x, y}, dy = 12) => ({x, y:y + dy, lift:58});
const spots = {'thuy-tuc-oa':near(floodPosts[0]), 'vu-lan-ngu':near(floodPosts[1]), 'lien-dam-yeu-ngu':near(floodPosts[2]),
  'thanh-dang-trung':{x:wormNest.x, y:wormNest.y + 12}};

export function createLakeStory(hero, hud) {
  const {player} = hero;

  function callPatrol({view}) {
    hud.openQuestDialogue?.({...patrol, kind:'offer', title:view.title,
      text:'Ai ngoài đó? Đừng bước tới, rễ dưới nước đang giữ chân ta. Con Thanh Đằng này sống nhờ nước đầm, cạn nước là nó choáng. Ống tre ta buộc trên cọc vẫn còn, bên trong là thứ kẻ sửa sổ trực muốn tìm.',
      objective:'Hạ Thanh Đằng Yêu Tướng. Giữa trận có thể rút then cửa lạch xả nước để làm nó choáng. Bãi rễ là cảnh riêng của bạn, thua thì vào lại.',
      reward:['Mảnh Ấn Thật', rewardText(view)].join(' · '), actionLabel:'Lội vào bãi rễ',
      onConfirm:() => hud.enterStory?.('rescue')});
  }
  function escortPatrol({view}) {
    hud.openQuestDialogue?.({...patrol, kind:'offer', title:view.title,
      text:'Ta đi được rồi, chỉ là còn chậm. Bến vắng phía tây gần đường về nhất, nhưng yêu thú trong đầm đã đánh hơi thấy máu. Ngươi đi cùng ta một đoạn.',
      objective:'Giữ Mạc Tầm sống qua ba đợt yêu thú chặn đường. Chém trúng con nào thì con đó quay sang bạn. Đây là cảnh riêng, thua thì đi lại.',
      reward:['Lời chứng của Mạc Tầm', rewardText(view)].join(' · '), actionLabel:'Dìu Mạc Tầm đi',
      onConfirm:() => hud.enterStory?.('escort')});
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
    'lake-posts':{event:'posts', ...near(floodPosts[2]), label:'Xem dây báo trên cọc', main:true},
    'lake-rescue':{event:'rescue', x:brokenPost.x, y:brokenPost.y + 13, lift:14, label:'Gọi người bên cọc gãy', main:true, act:callPatrol},
    'lake-escort':{event:'escort', x:patrolSpot.x, y:patrolSpot.y + 10, lift:46, label:'Dìu Mạc Tầm qua bến', main:true, act:escortPatrol}
  };
  const workMarks = [{event:'lake-channel', ...spots['thanh-dang-trung'], label:'Xem ổ trùng'}];

  // Nhiệm vụ đã tới đâu thì cảnh vật quanh cọc gãy đổi theo. Mạc Tầm ngồi bên cọc tới khi được dìu qua bến.
  const scenery = () => {
    const rescued = chapterDone(player, 'rescue');
    return {roots:chapterDone(player, 'posts'), rescued, waiting:rescued && !chapterDone(player, 'escort')};
  };
  const story = createStoryMarks({hero, hud, zone:zoneAt, idleObjective:'Dạo quanh Liên Vụ Đàm', mainMarks, workMarks, spots,
    canInteract:() => hero.hp > 0,
    places() {
      const {rescued, waiting} = scenery();
      return [
        ...(waiting && chapterOneView(player).step !== 'lake-escort' ? [{x:patrolSpot.x, y:patrolSpot.y + 10, lift:46, label:'Nói chuyện với Mạc Tầm', act:talkToPatrol}] : []),
        ...(rescued ? [{x:vineGate.x, y:vineGate.y, label:'Lội vào bãi rễ', act:returnToRoots}] : [])
      ];
    }
  });
  const offHuntDefeat = presence.onHuntDefeat(({t, kind}) => { if (t === 'hunt-defeat') story.defeat(kind); });
  return {...story, scenery, dispose:offHuntDefeat};
}
