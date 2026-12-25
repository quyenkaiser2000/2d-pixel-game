import {alchemyMaterials} from '../characters/alchemy.js';
import {actTwoGifts, actTwoRewards} from '../quests/act-two.js';
import {chapterDone, chapterOneView, recordChapterOne} from '../quests/chapter-one.js';
import {brokenPost, vineGate} from '../maps/lien-vu/story-layout.js';
import {createTowerDuel} from '../tower/duel.js';
import {createVineBattle, vineIntro} from './vine-battle.js';
import {canWalk, heroStart, speedAt, stageHeight, stageWidth} from './vine-stage.js';

/* Cảnh riêng của cốt truyện. Mỗi lần vào là một phòng tách khỏi bản đồ chung, máy chủ giữ luật và ghi kết quả.
   Vào được khi: step là bước chính tuyến đang làm, after là việc đã xong. place: đứng gần đây mới vào được.
   Thắng thì ghi bước event, hoặc rơi đồ theo nguồn loot. art: bộ hình của cảnh. seconds: thời hạn.
   ending: số giây diễn nốt khi thắng. texts: lời trên bảng kết quả, farewell: lời thoại cuối theo cách thắng. */
const lake = 'lien-vu';
const vineWorld = {mapWidth:stageWidth, mapHeight:stageHeight, title:'Bãi rễ Liên Vụ', spawn:heroStart, canWalk, movementSpeedAt:speedAt};
const pickVine = (enemy, x, y) => enemy.kind === 'vine'
  ? ((x - enemy.x) / 60) ** 2 + ((y - enemy.y + 58) / 70) ** 2 <= 1
  : ((x - enemy.x) / 22) ** 2 + ((y - enemy.y + 20) / 30) ** 2 <= 1;
const vineStage = (seconds, intro, rescue) => ({practiced}) => ({world:vineWorld, seconds, intro, pick:pickVine,
  battle:({onDamage}) => createVineBattle({onDamage, rescue, practiced})});

export const storyScenes = Object.freeze({
  rescue:{title:'Bãi rễ Liên Vụ', label:'Cứu Mạc Tầm', art:'vine', rescue:true, seconds:300, ending:3.4,
    step:'lake-rescue', event:'rescue', place:{map:lake, ...brokenPost},
    entering:'Đang lội vào bãi rễ…', leaving:'Đang trở ra Liên Vụ Đàm…',
    limitText:'Nước đầm dâng cao, phải lui ra rồi vào lại.', lostText:'Bạn kiệt sức giữa bãi rễ. Mạc Tầm vẫn còn cầm cự được.',
    farewell:{'mo-lach':'Mạc Tầm: Nó theo nước về ổ rồi. Đỡ ta một tay, ống tre vẫn còn trên cọc.', 'danh-ha':'Mạc Tầm: Rễ lỏng ra rồi… Đỡ ta một tay, ống tre vẫn còn trên cọc.'},
    texts:{won:'Đã cứu được Mạc Tầm', lost:'Chưa cứu được Mạc Tầm', keepsake:'Mảnh Ấn Thật',
      story:'Trong ống tre buộc trên cọc lũ là nửa con dấu cũ, vân khuyết còn nguyên góc. Mạc Tầm giấu nó ở đây trước khi rễ siết chân.',
      leaveNote:'Chưa cứu được Mạc Tầm. Vào lại lúc nào cũng được, không mất gì.'},
    stage:vineStage(300, vineIntro, true)},
  hunt:{title:'Bãi rễ Liên Vụ', label:'Đánh lại Thanh Đằng', art:'vine', rescue:false, seconds:240, ending:2.4,
    after:'rescue', loot:'thanh-dang-yeu-tuong', place:{map:lake, ...vineGate},
    entering:'Đang lội vào bãi rễ…', leaving:'Đang trở ra Liên Vụ Đàm…',
    limitText:'Đã hết 4 phút, Thanh Đằng lặn về ổ.', lostText:'Bạn kiệt sức giữa bãi rễ.',
    texts:{won:'Đã hạ Thanh Đằng Yêu Tướng', lost:'Thanh Đằng vẫn trấn bãi rễ', leaveNote:'Rời bây giờ thì trận này không tính.'},
    stage:vineStage(240, 1.2, false)}
});

// Vì sao chưa vào được cảnh, undefined là vào được.
export function storyRefusal(player, scene) {
  const spec = Object.hasOwn(storyScenes, scene ?? '') && storyScenes[scene];
  if (!spec) return 'Không tìm thấy cảnh này.';
  const view = chapterOneView(player);
  if (spec.step ? !view.main || view.step !== spec.step : !view.active || !chapterDone(player, spec.after)) return 'Chưa tới lúc vào cảnh này.';
}

// Thắng cảnh có bước nhiệm vụ: ghi bước, cộng Linh thạch và nguyên liệu như mọi bước chính tuyến.
export const winStory = (player, scene) => recordChapterOne(player, storyScenes[scene].event);

// Thưởng của bước nhiệm vụ gắn với cảnh, cho bảng kết quả.
export function storyRewards(scene) {
  const {event} = storyScenes[scene];
  if (!event) return [];
  return [{id:'linh-thach', name:'Linh thạch', amount:actTwoRewards[event]},
    ...Object.entries(actTwoGifts[event] ?? {}).map(([id, amount]) => ({id:'alchemy:' + id, name:alchemyMaterials[id], amount}))];
}

export function createStoryDuel(player, {scene, ...options}) {
  return createTowerDuel(player, {floor:1, ...options, stage:storyScenes[scene].stage({practiced:chapterDone(player, 'lake-channel')})});
}
