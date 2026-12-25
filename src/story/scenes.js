import {alchemyMaterials} from '../characters/alchemy.js';
import {actTwoGifts, actTwoRewards} from '../quests/act-two.js';
import {chapterDone, chapterOneView, recordChapterOne} from '../quests/chapter-one.js';
import {brokenPost, patrolSpot, vineGate} from '../maps/lien-vu/story-layout.js';
import {guides} from '../maps/tong-mon/layout.js';
import {createTowerDuel} from '../tower/duel.js';
import {createShadowMirror, createShadowTrial} from '../tower/shadow.js';
import {createVineBattle, vineIntro} from './vine-battle.js';
import {canWalk, heroStart, speedAt, stageHeight, stageWidth} from './vine-stage.js';
import {createWolfBattle, patrolBox, pickWolf, wolfWorld} from './wolf-stage.js';
import {createEscortBattle, escortWorld} from './escort-stage.js';
import {createWindBattle, windWorld} from './wind-stage.js';
import {pickBeast} from './pick.js';

/* Cảnh riêng của cốt truyện. Mỗi lần vào là một phòng tách khỏi bản đồ chung, máy chủ giữ luật và ghi kết quả.
   Vào được khi: step là bước chính tuyến đang làm, after là việc đã xong. place: đứng gần đây mới vào được.
   Thắng thì ghi bước event, hoặc rơi đồ theo nguồn loot. art: bộ hình của cảnh. seconds: thời hạn, back: tên nơi trở ra.
   stage: sân và luật của trận. foe: thay cho stage khi đối thủ là một kiếm tu mang hình bóng người chơi.
   ending: số giây diễn nốt khi thắng. texts: lời trên bảng kết quả, farewell: lời cuối khi thắng.
   limitText, lostText, fallText: lý do thua khi hết giờ, khi người chơi gục, khi người đi cùng gục. */
const lake = 'lien-vu', sect = 'tong-mon', forest = 'rung-tuyet';
const vineWorld = {mapWidth:stageWidth, mapHeight:stageHeight, title:'Bãi rễ Liên Vụ', spawn:heroStart, canWalk, movementSpeedAt:speedAt};
const pickVine = (enemy, x, y) => enemy.kind === 'vine'
  ? ((x - enemy.x) / 60) ** 2 + ((y - enemy.y + 58) / 70) ** 2 <= 1
  : ((x - enemy.x) / 22) ** 2 + ((y - enemy.y + 20) / 30) ** 2 <= 1;
const vineStage = (seconds, intro, rescue) => ({weakened}) => ({world:vineWorld, seconds, intro, pick:pickVine,
  battle:({onDamage}) => createVineBattle({onDamage, rescue, weakened})});
const beside = id => { const {x, y} = guides.find(guide => guide.id === id); return {map:sect, x, y}; };
// Kiếm tu ấn giả mượn dáng người đối diện, nhưng sức chỉ tới mức Luyện Khí: người đã lên cao bị nó đánh nhẹ hơn.
const sealForce = player => .4 * Math.min(1, 420 / player.stats.maxHp);
const sealVigor = player => 2.2 * Math.min(1, 620 / player.stats.maxHp) ** .5;

export const storyScenes = Object.freeze({
  'wolf-king':{title:'Gốc tùng bên suối', label:'Tuyết Lang Vương', art:'wolf', seconds:240, ending:3,
    step:'snow-token', event:'token', place:{map:forest, ...patrolBox}, back:'Rừng Tuyết',
    entering:'Đang tiến vào gốc tùng của Lang Vương…', leaving:'Đang trở ra Rừng Tuyết…',
    limitText:'Gió tuyết nổi lên, phải lui ra rồi vào lại.', lostText:'Bạn kiệt sức dưới gốc tùng. Lang Vương vẫn nằm giữ chỗ cũ.',
    farewell:'Dưới lớp tuyết sói nằm là một chiếc hộp gỗ bọc da của đội tuần.',
    texts:{won:'Đã hạ Tuyết Lang Vương', lost:'Tuyết Lang Vương vẫn giữ chỗ', keepsake:'Lệnh Bài Khuyết', icon:'token',
      story:'Trong hộp có nửa tấm lệnh bài khuyết góc trên, phủ kín hàn khí của Lang Vương, và mảnh giấy còn ướt: “Đừng tin con dấu trong sổ trực. Hỏi Kỷ Tàng.”',
      leaveNote:'Chưa lấy được hộp tuần tra. Vào lại lúc nào cũng được, không mất gì.'},
    stage:() => ({world:wolfWorld, seconds:240, intro:1.4, pick:pickWolf, battle:createWolfBattle})},
  rescue:{title:'Bãi rễ Liên Vụ', label:'Cứu Mạc Tầm', art:'vine', rescue:true, seconds:300, ending:3.4,
    step:'lake-rescue', event:'rescue', place:{map:lake, ...brokenPost}, back:'Liên Vụ Đàm',
    entering:'Đang lội vào bãi rễ…', leaving:'Đang trở ra Liên Vụ Đàm…',
    limitText:'Nước đầm dâng cao, phải lui ra rồi vào lại.', lostText:'Bạn kiệt sức giữa bãi rễ. Mạc Tầm vẫn còn cầm cự được.',
    farewell:'Mạc Tầm: Rễ lỏng ra rồi… Đỡ ta một tay, ống tre vẫn còn trên cọc.',
    texts:{won:'Đã cứu được Mạc Tầm', lost:'Chưa cứu được Mạc Tầm', keepsake:'Mảnh Ấn Thật', icon:'seal',
      story:'Trong ống tre buộc trên cọc lũ là nửa con dấu cũ, vân khuyết còn nguyên góc. Mạc Tầm giấu nó ở đây trước khi rễ siết chân.',
      leaveNote:'Chưa cứu được Mạc Tầm. Vào lại lúc nào cũng được, không mất gì.'},
    stage:vineStage(300, vineIntro, true)},
  hunt:{title:'Bãi rễ Liên Vụ', label:'Đánh lại Thanh Đằng', art:'vine', rescue:false, seconds:240, ending:2.4,
    after:'rescue', loot:'thanh-dang-yeu-tuong', place:{map:lake, ...vineGate}, back:'Liên Vụ Đàm',
    entering:'Đang lội vào bãi rễ…', leaving:'Đang trở ra Liên Vụ Đàm…',
    limitText:'Đã hết 4 phút, Thanh Đằng lặn về ổ.', lostText:'Bạn kiệt sức giữa bãi rễ.',
    texts:{won:'Đã hạ Thanh Đằng Yêu Tướng', lost:'Thanh Đằng vẫn trấn bãi rễ', leaveNote:'Rời bây giờ thì trận này không tính.'},
    stage:vineStage(240, 1.2, false)},
  escort:{title:'Bến vắng Liên Vụ', label:'Hộ tống Mạc Tầm', art:'escort', seconds:300, ending:2.6,
    step:'lake-escort', event:'escort', place:{map:lake, ...patrolSpot}, back:'Liên Vụ Đàm',
    entering:'Đang dìu Mạc Tầm qua bến…', leaving:'Đang trở ra Liên Vụ Đàm…',
    limitText:'Trời tối hẳn, phải lui về cọc lũ rồi đi lại.', lostText:'Bạn kiệt sức giữa bến. Mạc Tầm kéo được bạn về lại cọc lũ.',
    fallText:'Mạc Tầm trúng đòn quá nặng, phải lui về cọc lũ nghỉ lấy sức.',
    farewell:'Mạc Tầm: Tới đường khô rồi. Từ đây ta tự về Tông Môn được, ngươi cầm Mảnh Ấn Thật đi trước.',
    texts:{won:'Đã đưa Mạc Tầm qua bến', lost:'Chưa qua được bến', keepsake:'Lời chứng của Mạc Tầm', icon:'note',
      story:'Mạc Tầm kể lại đêm đổi ca: trong sổ trực có hai lượt ký cùng một giờ, lượt sau đóng con dấu còn nguyên góc.',
      leaveNote:'Mạc Tầm sẽ quay lại nghỉ bên cọc lũ. Vào lại lúc nào cũng được, không mất gì.'},
    stage:() => ({world:escortWorld, seconds:300, intro:1.2, pick:pickBeast, battle:createEscortBattle})},
  ledger:{title:'Mực cảnh sổ trực', label:'Kiếm tu ấn giả', art:'ledger', seconds:180, ending:1.5,
    step:'sect-ledger', event:'ledger', place:beside('librarian'), back:'Tàng Vân Các',
    entering:'Mực trong sổ trực loang ra, kéo bạn vào…', leaving:'Đang trở ra Tàng Vân Các…',
    limitText:'Mực đã khô, trang sổ đẩy bạn ra ngoài.', lostText:'Kiếm tu ấn giả đã thắng, trang sổ đẩy bạn ra ngoài.',
    texts:{won:'Ấn giả đã tan', lost:'Ấn giả vẫn còn trong sổ', keepsake:'Bản Sao Sổ Lệnh', icon:'ledger',
      story:'Mực giả bong khỏi trang giấy, lộ ra dòng giao ca bị cạo. Kỷ Tàng chép lại nguyên văn: kẻ sửa sổ là người trong tông.',
      leaveNote:'Ấn giả vẫn còn trong sổ. Vào lại lúc nào cũng được, không mất gì.'},
    foe:{name:'Kiếm tu ấn giả', force:sealForce, vigor:sealVigor}},
  wind:{title:'Hàn khí Trấn Uyên', label:'Trụ giữa hàn khí', art:'wind', seconds:270, ending:2.4,
    step:'sect-wind', event:'wind', place:beside('warden'), back:'Trấn Uyên',
    entering:'Yến Thạch đang hé ấn môn…', leaving:'Đang trở ra Trấn Uyên…',
    limitText:'Ấn môn phải khép lại, lần này chưa trụ hết.', lostText:'Hàn khí ngấm vào kinh mạch, Yến Thạch đã kéo bạn ra.',
    farewell:'Yến Thạch: Kinh mạch đã chịu được lạnh. Từ nay ngươi vào sâu trong tuyết không cần ai dìu.',
    texts:{won:'Đã trụ qua hàn khí', lost:'Kinh mạch chưa chịu nổi', keepsake:'Hàn khí nhập mạch', icon:'frost',
      story:'Năm đợt hàn linh đã tan. Khí lạnh đi một vòng kinh mạch rồi lắng xuống đan điền, hơi thở không còn đứt quãng.',
      leaveNote:'Chưa trụ hết năm đợt. Vào lại lúc nào cũng được, không mất gì.'},
    stage:() => ({world:windWorld, seconds:270, intro:1.2, pick:pickBeast, battle:createWindBattle})}
});

// Vì sao chưa vào được cảnh, undefined là vào được.
export function storyRefusal(player, scene) {
  const spec = Object.hasOwn(storyScenes, scene ?? '') && storyScenes[scene];
  if (!spec) return 'Không tìm thấy cảnh này.';
  const view = chapterOneView(player);
  if (spec.step ? !view.main || view.step !== spec.step : !view.active || !chapterDone(player, spec.after)) return 'Chưa tới lúc vào cảnh này.';
}

// Lý do thua để hiện trên bảng kết quả.
export const storyFailure = ({limitText, lostText, fallText}, hero, {lost}) => !hero.hp ? lostText : lost ? fallText : limitText;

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
  const {foe, stage} = storyScenes[scene];
  if (foe) return (options.send ? createShadowMirror : createShadowTrial)(player, {...options, rank:1, heart:true, force:foe.force(player), vigor:foe.vigor(player)});
  return createTowerDuel(player, {floor:1, ...options, stage:stage({weakened:chapterDone(player, 'lake-channel')})});
}
