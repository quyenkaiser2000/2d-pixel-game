import {foundationDrops, lootSources} from '../characters/loot-catalog.js';
import {foundationRealmLevel, realmLevel} from '../characters/realm.js';
import {caveStairs} from '../maps/sa-mac/layout.js';
import {swordsmanSpot} from '../maps/vong-trieu/layout.js';
import {brokenPost, patrolSpot, vineGate} from '../maps/lien-vu/story-layout.js';
import {guides} from '../maps/tong-mon/layout.js';
import {canRoam, closeEncounter, encounterDraw, encounterPlaces, encounterState, metEncounter, moonHours, moonRisen, recordEncounter} from '../quests/encounters.js';
import {createTowerDuel} from '../tower/duel.js';
import {createShadowMirror, createShadowTrial} from '../tower/shadow.js';
import {createVineBattle, vineIntro} from './vine-battle.js';
import {canWalk, heroStart, speedAt, stageHeight, stageWidth} from './vine-stage.js';
import {createWolfBattle, patrolBox, pickWolf, wolfWorld} from './wolf-stage.js';
import {createEscortBattle, escortWorld} from './escort-stage.js';
import {createWindBattle, windWorld} from './wind-stage.js';
import {createSerpentBattle, serpentGate, serpentWorld} from './serpent-stage.js';
import {createMoonBattle, moonGate, moonWorld} from './moon-stage.js';
import {caveWorld, createCaveBattle} from './cave-stage.js';
import {createMagmaBattle, magmaWorld, turtleBank} from './magma-stage.js';
import {createStormBattle, stormShoal, stormWorld} from './storm-stage.js';
import {pickBeast, pickLord} from './pick.js';

/* Cơ duyên: trận riêng ở một nơi có thật trên bản đồ, máy chủ giữ luật và ghi kết quả. Ai cũng vào được, tự lượng sức.
   Mỗi ngày mỗi người chỉ gặp vài nơi (encounterPlaces trong quests/encounters.js), thắng thì cơ duyên ở đó tan.
   place: đứng gần đây mới vào được. need: phải gặp chuyện này trước. once: chỉ xảy ra một lần. night: chỉ lúc trăng lên.
   flag: dấu ghi ở lần thắng đầu, texts.story và keepsake là phần truyện lộ ra lúc đó.
   loot: nguồn đồ rơi, cũng là mã nơi trong vòng rút mỗi ngày. omen: điềm báo, gồm tên nơi và dấu lạ ở đó. insight: phần trăm cảm ngộ võ kỹ, cả hai chỉ tính trong lượt đồ của ngày.
   meet: lời gặp trên bản đồ, might là khí tức để người chơi tự lượng sức, again là lời gặp từ lần sau.
   quiet, rest: lời của người đứng sẵn ở đó khi hôm nay không có cơ duyên, và khi vừa thắng xong trong ngày.
   art: bộ hình của cảnh. seconds: thời hạn, back: tên nơi trở ra. stage: sân và luật của trận.
   foe: thay cho stage khi đối thủ là một kiếm tu mang hình bóng người chơi.
   ending: số giây diễn nốt khi thắng. farewell: lời cuối ở lần thắng đầu.
   limitText, lostText, fallText: lý do thua khi hết giờ, khi người chơi gục, khi người đi cùng gục. */
const lake = 'lien-vu', sect = 'tong-mon', forest = 'rung-tuyet', town = 'vong-trieu', desert = 'sa-mac', crater = 'dung-nham';
const vineWorld = {mapWidth:stageWidth, mapHeight:stageHeight, title:'Bãi rễ Liên Vụ', spawn:heroStart, canWalk, movementSpeedAt:speedAt};
const pickVine = (enemy, x, y) => enemy.kind === 'vine'
  ? ((x - enemy.x) / 60) ** 2 + ((y - enemy.y + 58) / 70) ** 2 <= 1
  : ((x - enemy.x) / 22) ** 2 + ((y - enemy.y + 20) / 30) ** 2 <= 1;
const vineStage = (seconds, intro, rescue) => () => ({world:vineWorld, seconds, intro, pick:pickVine,
  battle:({onDamage}) => createVineBattle({onDamage, rescue})});
const patrol = {speaker:'Mạc Tầm', role:'Đệ tử tuần tra', portrait:'patrol'};
const beside = id => { const {x, y} = guides.find(guide => guide.id === id); return {map:sect, x, y}; };
// Kiếm tu ấn giả mượn dáng người đối diện, nhưng sức chỉ tới mức Luyện Khí: người đã lên cao bị nó đánh nhẹ hơn.
const sealForce = player => .4 * Math.min(1, 420 / player.stats.maxHp);
const sealVigor = player => 2.2 * Math.min(1, 620 / player.stats.maxHp) ** .5;
// Tạ Hành ép tu vi xuống ngang người đối diện nên trận này lúc nào cũng cân sức.
const duelForce = () => .42;
const duelVigor = () => 2.4;

export const storyScenes = Object.freeze({
  'wolf-king':{title:'Gốc tùng bên suối', label:'Tuyết Lang Vương', art:'wolf', seconds:240, ending:3,
    flag:'token', loot:'tuyet-lang-vuong', omen:['Rừng Tuyết', 'có yêu khí'],
    meet:{speaker:'Tuyết Lang Vương', role:'Gốc tùng bên suối', might:'Luyện Khí tầng 4–5', action:'Rút kiếm',
      text:'Tuyết quanh gốc tùng bị giẫm nát, lông trắng vương trên dây báo của một đội tuần. Con sói đầu đàn nằm đè lên chỗ đất mới đắp, thấy bạn thì đứng dậy.',
      again:'Lang Vương đã quay lại gốc tùng cũ. Nó nhận ra mùi kiếm của bạn, lông gáy dựng lên.'},
    place:{map:forest, ...patrolBox}, back:'Rừng Tuyết',
    entering:'Đang tiến vào gốc tùng của Lang Vương…', leaving:'Đang trở ra Rừng Tuyết…',
    limitText:'Gió tuyết nổi lên, phải lui ra rồi vào lại.', lostText:'Bạn kiệt sức dưới gốc tùng. Lang Vương vẫn nằm giữ chỗ cũ.',
    farewell:'Dưới lớp tuyết sói nằm là một chiếc hộp gỗ bọc da của đội tuần.',
    texts:{won:'Đã hạ Tuyết Lang Vương', lost:'Tuyết Lang Vương vẫn giữ chỗ', keepsake:'Lệnh Bài Khuyết', icon:'token',
      story:'Trong hộp có nửa tấm lệnh bài khuyết góc trên, phủ kín hàn khí của Lang Vương, và mảnh giấy còn ướt: “Đừng tin con dấu trong sổ trực. Hỏi Kỷ Tàng.”',
      leaveNote:'Chưa lấy được hộp tuần tra. Hôm nay vào lại lúc nào cũng được, không mất gì.'},
    stage:() => ({world:wolfWorld, seconds:240, intro:1.4, pick:pickWolf, battle:createWolfBattle})},
  rescue:{title:'Bãi rễ Liên Vụ', label:'Thanh Đằng Yêu Tướng', art:'vine', rescue:true, seconds:300, ending:3.4,
    flag:'rescue', once:true, loot:'thanh-dang-yeu-tuong', omen:['Liên Vụ Đàm', 'có tiếng người gọi trong sương'],
    meet:{...patrol, role:'Người bị rễ giữ chân', might:'Luyện Khí tầng 5–6', action:'Lội vào bãi rễ',
      text:'Ai ngoài đó? Đừng bước tới, rễ dưới nước đang giữ chân ta. Con Thanh Đằng này sống nhờ nước đầm, rút then cửa lạch cho cạn nước là nó choáng. Không đủ sức thì đi đi, ta còn cầm cự được.'},
    place:{map:lake, ...brokenPost}, back:'Liên Vụ Đàm',
    entering:'Đang lội vào bãi rễ…', leaving:'Đang trở ra Liên Vụ Đàm…',
    limitText:'Nước đầm dâng cao, phải lui ra rồi vào lại.', lostText:'Bạn kiệt sức giữa bãi rễ. Mạc Tầm vẫn còn cầm cự được.',
    farewell:'Mạc Tầm: Rễ lỏng ra rồi… Đỡ ta một tay, ống tre vẫn còn trên cọc.',
    texts:{won:'Đã cứu được Mạc Tầm', lost:'Chưa cứu được Mạc Tầm', keepsake:'Mảnh Ấn Thật', icon:'seal',
      story:'Trong ống tre buộc trên cọc lũ là nửa con dấu cũ, vân khuyết còn nguyên góc. Mạc Tầm giấu nó ở đây trước khi rễ siết chân.',
      leaveNote:'Chưa cứu được Mạc Tầm. Hôm nay vào lại lúc nào cũng được, không mất gì.'},
    stage:vineStage(300, vineIntro, true)},
  hunt:{title:'Bãi rễ Liên Vụ', label:'Thanh Đằng Yêu Tướng', art:'vine', rescue:false, seconds:240, ending:2.4,
    need:'rescue', loot:'thanh-dang-yeu-tuong', omen:['Liên Vụ Đàm', 'có rễ động dưới nước'],
    meet:{speaker:'Bãi rễ Liên Vụ', role:'Ổ của Thanh Đằng Yêu Tướng', might:'Luyện Khí tầng 5–6', action:'Lội vào bãi rễ',
      text:'Rễ đã mọc lại quanh ổ. Lần này không có ai bị giữ, chỉ có bạn và nó.'},
    place:{map:lake, ...vineGate}, back:'Liên Vụ Đàm',
    entering:'Đang lội vào bãi rễ…', leaving:'Đang trở ra Liên Vụ Đàm…',
    limitText:'Đã hết 4 phút, Thanh Đằng lặn về ổ.', lostText:'Bạn kiệt sức giữa bãi rễ.',
    texts:{won:'Đã hạ Thanh Đằng Yêu Tướng', lost:'Thanh Đằng vẫn trấn bãi rễ', leaveNote:'Rời bây giờ thì trận này không tính.'},
    stage:vineStage(240, 1.2, false)},
  escort:{title:'Bến vắng Liên Vụ', label:'Hộ tống Mạc Tầm', art:'escort', seconds:300, ending:2.6,
    flag:'escort', need:'rescue', once:true, loot:'mac-tam', insight:50,
    meet:{...patrol, might:'Luyện Khí tầng 6', action:'Dìu Mạc Tầm đi',
      text:'Ta đi được rồi, chỉ là còn chậm. Bến vắng phía tây gần đường về nhất, nhưng yêu thú trong đầm đã đánh hơi thấy máu, chắc sẽ chặn ba đợt. Ngươi đi cùng ta một đoạn thì ta truyền lại vài đường kiếm của đội tuần.'},
    place:{map:lake, ...patrolSpot}, back:'Liên Vụ Đàm',
    entering:'Đang dìu Mạc Tầm qua bến…', leaving:'Đang trở ra Liên Vụ Đàm…',
    limitText:'Trời tối hẳn, phải lui về cọc lũ rồi đi lại.', lostText:'Bạn kiệt sức giữa bến. Mạc Tầm kéo được bạn về lại cọc lũ.',
    fallText:'Mạc Tầm trúng đòn quá nặng, phải lui về cọc lũ nghỉ lấy sức.',
    farewell:'Mạc Tầm: Tới đường khô rồi. Từ đây ta tự về Tông Môn được, ngươi cầm Mảnh Ấn Thật đi trước.',
    texts:{won:'Đã đưa Mạc Tầm qua bến', lost:'Chưa qua được bến', keepsake:'Lời chứng của Mạc Tầm', icon:'note',
      story:'Mạc Tầm kể lại đêm đổi ca: trong sổ trực có hai lượt ký cùng một giờ, lượt sau đóng con dấu còn nguyên góc.',
      leaveNote:'Mạc Tầm sẽ quay lại nghỉ bên cọc lũ. Vào lại lúc nào cũng được, không mất gì.'},
    stage:() => ({world:escortWorld, seconds:300, intro:1.2, pick:pickBeast, battle:createEscortBattle})},
  ledger:{title:'Mực cảnh sổ trực', label:'Kiếm tu ấn giả', art:'ledger', seconds:180, ending:1.5,
    flag:'ledger', loot:'kiem-tu-an-gia', omen:['Tàng Vân Các', 'mực chảy ngược'], insight:35,
    meet:{speaker:'Thủ các Kỷ Tàng', role:'Tàng Vân Các', portrait:'librarian', might:'ngang với bạn, cao nhất Luyện Khí tầng 6', action:'Bước vào mực cảnh',
      text:'Trong sổ trực có một trang bị cạo, đêm nào mực cũng chảy ngược, con dấu đứng dậy thành một kiếm tu giữ dòng chữ ấy. Nó nhìn ai thì học kiếm của người đó. Muốn soi lại kiếm lộ của mình thì cứ vào.',
      again:'Mực lại đọng trên trang cũ. Nó vẫn học theo kiếm của ngươi, vào soi thêm lần nữa cũng tốt.'},
    place:beside('librarian'), back:'Tàng Vân Các',
    entering:'Mực trong sổ trực loang ra, kéo bạn vào…', leaving:'Đang trở ra Tàng Vân Các…',
    limitText:'Mực đã khô, trang sổ đẩy bạn ra ngoài.', lostText:'Kiếm tu ấn giả đã thắng, trang sổ đẩy bạn ra ngoài.',
    texts:{won:'Ấn giả đã tan', lost:'Ấn giả vẫn còn trong sổ', keepsake:'Bản Sao Sổ Lệnh', icon:'ledger',
      story:'Mực giả bong khỏi trang giấy, lộ ra dòng giao ca bị cạo. Kỷ Tàng chép lại nguyên văn: kẻ sửa sổ là người trong tông.',
      leaveNote:'Ấn giả vẫn còn trong sổ. Hôm nay vào lại lúc nào cũng được, không mất gì.'},
    foe:{name:'Kiếm tu ấn giả', force:sealForce, vigor:sealVigor}},
  wind:{title:'Hàn khí Trấn Uyên', label:'Trụ giữa hàn khí', art:'wind', seconds:270, ending:2.4,
    flag:'wind', loot:'han-khi-tran-uyen', omen:['Trấn Uyên', 'hàn khí dâng cao'], insight:20,
    meet:{speaker:'Hộ pháp Yến Thạch', role:'Trấn Uyên', portrait:'warden', might:'Luyện Khí tầng 6–7', action:'Bước qua ấn môn',
      text:'Sau ấn môn là hàn khí dưới Trấn Uyên. Có người vào để rèn kinh mạch, có người vào rồi phải khiêng ra. Ta hé cửa cho ngươi đúng năm đợt hàn linh, vào hay không tùy ngươi.',
      again:'Muốn vào chịu lạnh nữa à? Vẫn năm đợt như trước.'},
    place:beside('warden'), back:'Trấn Uyên',
    entering:'Yến Thạch đang hé ấn môn…', leaving:'Đang trở ra Trấn Uyên…',
    limitText:'Ấn môn phải khép lại, lần này chưa trụ hết.', lostText:'Hàn khí ngấm vào kinh mạch, Yến Thạch đã kéo bạn ra.',
    farewell:'Yến Thạch: Kinh mạch đã chịu được lạnh. Từ nay ngươi vào sâu trong tuyết không cần ai dìu.',
    texts:{won:'Đã trụ qua hàn khí', lost:'Kinh mạch chưa chịu nổi', keepsake:'Băng ấn Trấn Uyên', icon:'frost',
      story:'Năm đợt hàn linh đã tan. Khí lạnh đi một vòng kinh mạch rồi lắng xuống đan điền, hơi thở không còn đứt quãng.',
      leaveNote:'Chưa trụ hết năm đợt. Hôm nay vào lại lúc nào cũng được, không mất gì.'},
    stage:() => ({world:windWorld, seconds:270, intro:1.2, pick:pickBeast, battle:createWindBattle})},
  'ta-hanh':{title:'Mặt đập Vọng Triều', label:'Luận kiếm Tạ Hành', art:'dyke', seconds:180, ending:1.5,
    flag:'ta-hanh', loot:'ta-hanh', omen:['Lầu Tây Vọng Triều', 'có kiếm ý'], insight:45,
    meet:{speaker:'Tạ Hành', role:'Người canh Lầu Tây', portrait:'ta-hanh', might:'ngang với bạn', action:'Xin luận kiếm',
      text:'Ngươi nhìn thanh kiếm của ta hơi lâu đấy. Ta chỉ là người canh nước, nhưng tay ngứa cũng nhiều năm rồi. Ta không động thủ với hậu bối, để kiếm ý của ta ép ngang tu vi ngươi, đi vài chiêu xem sao.',
      again:'Lại tới à? Được, mặt đập còn khô. Kiếm ý của ta vẫn chờ.',
      quiet:'Nước hôm nay êm, tay ta cũng không ngứa. Muốn uống trà thì ngồi, còn kiếm thì để hôm khác.',
      rest:'Mỗi ngày một trận là đủ, kiếm ý của ta cũng phải nghỉ. Hôm nào tay lại ngứa thì ra mặt đập tiếp.'},
    place:{map:town, ...swordsmanSpot}, back:'Trấn Vọng Triều',
    entering:'Tạ Hành đi trước ra mặt đập…', leaving:'Đang trở về Lầu Canh Tây…',
    limitText:'Nước lên tới chân đập, Tạ Hành thu kiếm ý về.', lostText:'Kiếm ý dừng cách cổ bạn một tấc. Tạ Hành thu tay.',
    texts:{won:'Tạ Hành chịu thua một chiêu', lost:'Kiếm ý của Tạ Hành còn đó', keepsake:'Nửa Vân Ấn Chép Tay', icon:'rubbing',
      story:'Tạ Hành rót trà rồi kể: đêm đập sắp vỡ, ông mở van phụ cứu cả tốp thợ, nước lạnh từ đó chảy ngược về phía Nguyệt Đài. Sợ đội thợ bị tội, ông chép con dấu và cạo một dòng trong sổ trực. “Người trông coi Nguyệt Đài chịu lạnh thay ta tới giờ.”',
      leaveNote:'Tạ Hành vẫn chờ ở Lầu Canh Tây tới hết ngày.'},
    foe:{name:'Kiếm ý Tạ Hành', force:duelForce, vigor:duelVigor}},
  'xa-quan':{title:'Cửa van Vọng Triều', label:'Triều Tịch Xà Quân', art:'serpent', seconds:300, ending:3,
    flag:'xa-quan', loot:'trieu-tich-xa-quan', omen:['đáy sông Vọng Triều', 'nước cuộn xoáy'],
    meet:{speaker:'Cửa van phụ', role:'Đáy sông Vọng Triều', might:'Luyện Khí tầng 8', action:'Bước xuống cửa van',
      text:'Dưới bậc đá, một cửa van cũ bị kẹt hé. Nước rút từ lâu mà chỗ này vẫn cuộn xoáy, vảy to bằng bàn tay vương trên then sắt. Có thứ gì đó rất dài đang quấn quanh trục van.',
      again:'Vảy mới lại vương trên then sắt. Xà Quân tìm về mạch nước cũ rồi.'},
    place:{map:town, ...serpentGate}, back:'lòng sông Vọng Triều',
    entering:'Nước lạnh kéo bạn qua cửa van…', leaving:'Đang trở lên lòng sông…',
    limitText:'Nước dâng ngập bệ đá, phải lui lên rồi xuống lại.', lostText:'Bạn kiệt sức, dòng nước đẩy bạn dạt lên bậc đá.',
    farewell:'Thân rắn tuột khỏi trục van. Cửa van khép lại một nửa, tiếng nước nhỏ dần.',
    texts:{won:'Đã hạ Triều Tịch Xà Quân', lost:'Xà Quân vẫn giữ cửa van', keepsake:'Then Sắt Cửa Van', icon:'bolt',
      story:'Mặt trong cửa van khắc tên từng người thợ được cứu đêm đó, dòng cuối chỉ có hai chữ “Tạ Hành”. Van đã khép, nhưng nước lạnh dồn nhiều năm vẫn còn đọng ở đầu kia, dưới chân Nguyệt Đài.',
      leaveNote:'Xà Quân vẫn quấn quanh trục van. Hôm nay vào lại lúc nào cũng được, không mất gì.'},
    stage:() => ({world:serpentWorld, seconds:300, intro:1.4, pick:pickLord, battle:createSerpentBattle})},
  'tran-linh':{title:'Nguyệt Đài', label:'Hàn Nguyệt Trấn Linh', art:'moon', seconds:360, ending:3.4, night:true,
    flag:'tran-linh', loot:'han-nguyet-tran-linh', omen:['Nguyệt Đài', 'hé cấm chế khi trăng lên'], insight:35,
    meet:{speaker:'Cấm chế Nguyệt Đài', role:'Chỉ hé khi trăng lên', might:'Luyện Khí tầng 9 tới Viên Mãn', action:'Bước vào cấm chế',
      text:'Trăng vừa chạm mái lầu thì mặt đá nứt ra một khe sáng. Bên trong lạnh hơn cả Rừng Tuyết, có tiếng bước chân rất nặng đi vòng quanh ba trụ ấn, vòng này sang vòng khác.',
      again:'Khe sáng lại mở. Trấn Linh vẫn đi vòng quanh ba trụ, bước chân đã nhẹ hơn trước.',
      closed:'Ban ngày mặt đá kín như chưa từng có khe nứt. Cấm chế chỉ hé khi trăng lên, từ '+moonHours.from+' giờ tới '+moonHours.to+' giờ sáng.'},
    place:{map:sect, ...moonGate}, back:'Nguyệt Đài',
    entering:'Khe sáng khép lại sau lưng bạn…', leaving:'Đang trở ra dưới trăng…',
    limitText:'Trăng khuất sau mây, cấm chế đẩy bạn ra ngoài.', lostText:'Hàn khí quật ngã bạn, cấm chế đẩy bạn ra ngoài.',
    farewell:'Hàn Nguyệt Trấn Linh: Ấm rồi… Hóa ra trăng đêm nay… sáng như vậy…',
    texts:{won:'Trấn Linh đã tan băng', lost:'Trấn Linh vẫn giữ ba trụ', keepsake:'Mảnh Nguyệt Ấn', icon:'moon-seal',
      story:'Lớp băng rơi khỏi mặt Trấn Linh. Nó đứng giữ ba trụ ấn suốt những năm nước lạnh chảy ngược, đông cứng mà không rời một bước. Trước khi ngồi xuống nghỉ, nó đặt vào tay bạn mảnh ấn mang đúng vân khuyết trong sổ trực.',
      leaveNote:'Trấn Linh vẫn đi vòng quanh ba trụ. Vào lại lúc trăng còn trên trời.'},
    stage:() => ({world:moonWorld, seconds:360, intro:1.6, pick:pickLord, battle:createMoonBattle})},
  'dong-phu':{title:'Động phủ dưới cát', label:'Thủ Môn Kiếm Ý', art:'cave', seconds:300, ending:3,
    flag:'dong-phu', loot:'dong-phu-kiem-tu', omen:['Cổng cổ Xích Phong', 'lộ bậc đá dưới cát'], insight:40,
    meet:{speaker:'Bậc đá dưới cát', role:'Cổng cổ Xích Phong', might:'Trúc Cơ tầng 1–3', action:'Bước xuống bậc đá',
      text:'Gió cuốn cát đi, để lộ mấy bậc đá dẫn xuống lòng đất. Dưới đó có một kiếm tu ngồi xếp bằng, tọa hóa đã mấy trăm năm. Người thì hóa đá, còn kiếm ý vẫn đứng chắn ngay cửa.',
      again:'Cát lại trôi khỏi bậc đá. Kiếm ý nhận ra bạn, nó nâng kiếm lên ngang mày như chào khách quen.'},
    place:{map:desert, ...caveStairs}, back:'Xích Phong Sa Mạc',
    entering:'Đang bước xuống bậc đá…', leaving:'Đang trở lên mặt cát…',
    limitText:'Cát tràn xuống bậc đá, phải lui ra rồi xuống lại.', lostText:'Mũi kiếm dừng trước ngực bạn. Kiếm ý đẩy bạn ra khỏi cửa động.',
    farewell:'Thủ Môn Kiếm Ý: Ba trăm năm… cuối cùng cũng có người xem hết đường kiếm này.',
    texts:{won:'Kiếm ý đã nhường đường', lost:'Kiếm ý vẫn giữ cửa', keepsake:'Kiếm Phổ Khắc Đá', icon:'sword-relief',
      story:'Bốn dáng người múa kiếm khắc quanh đài tọa hóa, không thấy tên người khắc. Dưới cùng chỉ có một câu: “Ai xuống được tới đây thì cứ xem, kiếm không có chủ.” Bạn chép lại một đường, rồi lạy một lạy trước khi lên.',
      leaveNote:'Kiếm ý vẫn đứng chắn cửa động. Hôm nay vào lại lúc nào cũng được, không mất gì.'},
    stage:() => ({world:caveWorld, seconds:300, intro:1.6, pick:pickLord, battle:createCaveBattle})},
  'hoa-quy':{title:'Lòng núi Dung Nham', label:'Hỏa Quy Ngàn Năm', art:'magma', seconds:360, ending:3.4,
    flag:'hoa-quy', loot:'hoa-quy-ngan-nam', omen:['miệng núi lửa', 'có tiếng ngáy rung đất'],
    meet:{speaker:'Tảng đá nổi', role:'Miệng núi lửa Dung Nham', might:'Trúc Cơ tầng 4–6', action:'Đánh thức Hỏa Quy',
      text:'Dưới cầu đá nổi lên một tảng đá tròn rất lớn, vân nứt đỏ rực, cứ nhô lên rồi hạ xuống theo nhịp thở. Đó là mai của một con rùa đang ngủ. Trong khe mai có thứ gì lóng lánh như lửa đông lại.',
      again:'Hỏa Quy lại ngủ quên dưới cầu đá, khe mai kết thêm một lớp tinh thể mới. Nó hé một mắt nhìn bạn rồi nhắm lại.'},
    place:{map:crater, ...turtleBank}, back:'Dung Nham',
    entering:'Mai rùa chìm xuống, đưa bạn vào lòng núi…', leaving:'Đang trở lên miệng núi lửa…',
    limitText:'Dung nham dâng lên phiến đá, phải lui ra rồi vào lại.', lostText:'Bạn kiệt sức. Hỏa Quy hất bạn lên bờ rồi ngủ tiếp.',
    farewell:'Hỏa Quy Ngàn Năm: Thôi, ta mệt rồi… Lấy gì thì lấy, để ta ngủ.',
    texts:{won:'Hỏa Quy chịu thua, ngủ tiếp', lost:'Hỏa Quy vẫn chưa nguôi giận', keepsake:'Mảnh Mai Ngàn Năm', icon:'shell',
      story:'Hỏa Quy không chết, nó chỉ lười đánh tiếp. Trước khi nhắm mắt, nó cạ mai vào phiến đá cho rơi hết tinh thể lửa bám trong khe. Phần lớn lăn thẳng xuống dung nham, còn lại được bao nhiêu là duyên của bạn. Lẫn trong đó có một mảnh mai cũ, cầm lên vẫn còn ấm.',
      leaveNote:'Hỏa Quy chưa chịu ngủ lại. Hôm nay vào lại lúc nào cũng được, không mất gì.'},
    stage:() => ({world:magmaWorld, seconds:360, intro:1.6, pick:pickLord, battle:createMagmaBattle})},
  'hac-giao':{title:'Kiếp vân trên lạch', label:'Hắc Giao độ kiếp', art:'storm', seconds:360, ending:3.4,
    flag:'hac-giao', loot:'hac-giao-do-kiep', omen:['Lạch Nước Sâu Liên Vụ', 'có kiếp vân tụ lại'],
    meet:{speaker:'Kiếp vân', role:'Lạch Nước Sâu, dưới Thác Liên Vũ', might:'Trúc Cơ tầng 7 tới Giả Đan', action:'Bước vào kiếp vân',
      text:'Mây đen xoáy thành vòng ngay trên lạch, sấm nén trong mây mà chưa chịu đánh. Dưới nước có một cái bóng rất dài đang ngược về phía thác. Đó là một con giao long tới ngày hóa rồng, mà lôi kiếp thì đánh cả kẻ đứng gần.',
      again:'Hắc Giao không đợi nổi ngàn năm nữa, nó lại gọi kiếp vân tới. Lần này nó nhớ mặt bạn.'},
    place:{map:lake, ...stormShoal}, back:'Liên Vụ Đàm',
    entering:'Sấm nổ trên đầu, nước lạch rút khỏi bãi đá…', leaving:'Đang trở ra Liên Vụ Đàm…',
    limitText:'Nước lạch dâng cao, phải lui ra rồi vào lại.', lostText:'Bạn kiệt sức, nước xiết đẩy bạn dạt khỏi bãi đá.',
    farewell:'Hắc Giao: Thiếu một đạo… chỉ thiếu một đạo nữa thôi…',
    texts:{won:'Hắc Giao lỡ kiếp hóa rồng', lost:'Hắc Giao vẫn đang độ kiếp', keepsake:'Vảy Nghịch Hắc Giao', icon:'dragon-scale',
      story:'Đạo sét cuối cùng xé đôi kiếp vân. Hắc Giao rụng vảy, lặn xuống đáy lạch chờ lần sau. Bạn đứng giữa bãi đá, tay còn tê vì sấm, chợt hiểu rằng qua khỏi Giả Đan cũng có một đám mây như thế đang chờ mình.',
      leaveNote:'Kiếp vân chưa tan, Hắc Giao còn giữ bãi đá. Hôm nay vào lại lúc nào cũng được, không mất gì.'},
    stage:() => ({world:stormWorld, seconds:360, intro:1.6, pick:pickLord, battle:createStormBattle})}
});

// Điều kiện luôn phải có để vào một cảnh, undefined là đủ.
export function storyRefusal(player, scene) {
  const spec = Object.hasOwn(storyScenes, scene ?? '') && storyScenes[scene];
  if (!spec) return 'Không tìm thấy nơi này.';
  if (!canRoam(player)) return 'Vào Luyện Khí rồi hãy ra ngoài tìm cơ duyên.';
  if (spec.once && metEncounter(player, spec.flag)) return 'Chuyện ở đây đã xong rồi.';
  if (spec.need && !metEncounter(player, spec.need)) return 'Bãi rễ đang giữ một người, hãy tới chỗ cọc gãy trước.';
}

const absent = {stale:'Trời vừa sang ngày mới, cơ duyên đã đổi nơi.', done:'Cơ duyên ở đây hôm nay đã tan.', quiet:'Hôm nay nơi này yên ắng, chưa có cơ duyên.'};
// Vì sao hôm nay chưa vào được. now: lúc bước vào, để xét bản rút của ngày và giờ trăng; bỏ trống khi chỉ hỏi đường.
export function entryRefusal(player, scene, now) {
  const refusal = storyRefusal(player, scene);
  if (refusal) return refusal;
  const {loot, night, meet} = storyScenes[scene];
  return absent[encounterState(player, loot, now)] ?? (night && now !== undefined && !moonRisen(now) ? meet.closed : undefined);
}

// Hôm nay nơi của cảnh này có cơ duyên không. Hỏi được ở mỗi khung hình, không xét giờ trăng.
export const openToday = (player, scene) => encounterState(player, storyScenes[scene].loot) === 'open';

// Cảnh đang chờ ở một nơi: bãi rễ còn giữ người thì là trận cứu, cứu rồi thì là trận săn.
export function sceneAt(player, place) {
  const scenes = Object.keys(storyScenes).filter(id => storyScenes[id].loot === place);
  return scenes.find(id => !storyRefusal(player, id)) ?? scenes[0];
}

const capital = text => text[0].toUpperCase() + text.slice(1);
// Điềm báo của ngày, mỗi nơi được rút một dòng. done: đã thắng, cơ duyên ở đó đã tan.
export function encounterOmens(player) {
  return (encounterDraw(player)?.places ?? []).map(place => {
    const {omen:[region, sign], meet:{might}, night} = storyScenes[sceneAt(player, place)];
    return {place, region, sign, might, night, done:encounterState(player, place) === 'done'};
  });
}

// Các nơi còn cơ duyên hôm nay.
export const openOmens = player => encounterOmens(player).filter(({done}) => !done);

// Câu điềm báo, mỗi nơi còn cơ duyên một vế để xuống dòng gọn ở dấu phẩy. Rỗng khi hôm nay không còn nơi nào.
export function omenLine(player) {
  return openOmens(player).map(({region, sign}, index, {length}) => `${index ? '' : 'Hôm nay '}${region} ${sign}${index < length - 1 ? ',' : '.'}`);
}

// Lời của Thiên Nghi trên Nguyệt Đài. undefined khi chưa tới lúc ra ngoài tìm cơ duyên.
export function omenTalk(player) {
  const omens = encounterOmens(player);
  if (!omens.length) return;
  return {speaker:'Thiên Nghi', role:'Nguyệt Đài', kind:'omen',
    text:openOmens(player).length ? 'Ba vòng đồng dừng lại, kim chỉ về những nơi hôm nay có điều lạ.'
      : 'Ba vòng đồng đứng yên. Cơ duyên hôm nay đã qua cả, quá nửa đêm kim mới xoay lại.',
    rows:omens.map(({region, sign, might, night, done}) => ({label:capital(region), spent:done, value:done ? 'Đã qua.'
      : `${capital(sign)}${night ? `, từ ${moonHours.from} giờ tới ${moonHours.to} giờ sáng` : ''}. Khí tức ${might}.`}))};
}

// Nội dung bảng gặp gỡ trên bản đồ. enter: vào trận.
export function encounterTalk(player, scene, enter, now = Date.now()) {
  const {meet:{speaker, role, portrait, text, again, might, action, closed, quiet, rest}, night, flag, loot, insight} = storyScenes[scene];
  const state = encounterState(player, loot), shut = night && !moonRisen(now);
  if (state !== 'open' || shut) return {speaker, role, portrait, kind:'talk', text:state === 'done' ? rest ?? absent.done : state === 'quiet' ? quiet ?? absent.quiet : closed};
  const gifts = lootSources[loot], founded = realmLevel(player.tier) >= foundationRealmLevel;
  const rare = [...(founded ? foundationDrops(gifts) : []), ...gifts.bonus, ...gifts.separate ?? []].map(({gift}) => gift.name);
  return {speaker, role, portrait, kind:'encounter', text:again && metEncounter(player, flag) ? again : text,
    objective:`${capital(might)}. Trận riêng của bạn, thua không mất gì và vào lại được ngay.`,
    reward:`${[...new Set(rare)].join(', ')}${insight ? ', cảm ngộ võ kỹ' : ''}.${Object.hasOwn(encounterPlaces, loot) ? ' Thắng thì cơ duyên tan.' : ''}`,
    actionLabel:action, onConfirm:enter};
}

// Lý do thua để hiện trên bảng kết quả.
export const storyFailure = ({limitText, lostText, fallText}, hero, {lost}) => !hero.hp ? lostText : lost ? fallText : limitText;

// Thắng: cơ duyên của ngày vào trận tan đi, lần đầu thì ghi dấu. Trả về true khi vừa lộ ra phần truyện của nơi này.
export function winStory(player, scene, startedAt = Date.now()) {
  const {flag, loot} = storyScenes[scene];
  closeEncounter(player, loot, startedAt);
  return recordEncounter(player, flag);
}

export function createStoryDuel(player, {scene, ...options}) {
  const {foe, stage} = storyScenes[scene];
  if (foe) return (options.send ? createShadowMirror : createShadowTrial)(player, {...options, rank:1, heart:true, force:foe.force(player), vigor:foe.vigor(player)});
  return createTowerDuel(player, {floor:1, ...options, stage:stage()});
}
