import {featureLevels, realmAllows} from '../characters/realm.js';
import { mortalTier } from '../characters/cultivation-tiers.js';
import { getEquipmentItem, previewEquipment } from '../characters/equipment.js';
import { retreatMapId } from '../maps/tieu-vu/layout.js';
import { armorDefenseLesson, channelRootLesson, forgeLessons, initiationLessons, initiationLessonIds, mapYardLesson, trainingForgeRecipe } from './initiation-lessons.js';
import { grantSpiritStones } from '../characters/currency.js';
import { alchemyMaterials, brewOdds, getPillRecipe, handOverPill, pillCount } from '../characters/alchemy.js';
import { canPracticeBar, cultivationRootProgress, practiceAdvancePlan } from '../characters/intro-cultivation.js';
import { getSpiritRoot } from '../characters/spirit-roots.js';
import { actTwoGifts, actTwoRewards, actTwoSteps, huntTasks } from './act-two.js';

export const chapterOneKey = 'chuong-1';
const sect = 'tong-mon';
const forest = 'rung-tuyet';
const lake = 'lien-vu';
const rewards = {drill:2, bridge:5, wolf:8, ice:6, compare:6, camp:7, report:9, breath:8, tablet:10, stability:0, pill:0,
  'guide-skills':3, 'guide-collection':2, 'guide-hunts':3, 'guide-enhance':3, 'guide-tower':3, 'guide-mounts':3, 'guide-dungeons':4, 'guide-world-boss':4,
  ...actTwoRewards};
// Nguyên liệu luyện đan tặng kèm Linh thạch, theo mã bước chính tuyến hoặc mã việc phụ.
const gifts = actTwoGifts;
// Hồ sơ bắt đầu nhập môn từ bản có hướng dẫn mở dần tính năng. Hồ sơ cũ không có cờ này nên giữ mọi tính năng đang mở.
export const guidedStartFlag = 'guided-start';
const jobs = {
  'gate-errand': {title:'Dấu giày dưới Sơn Môn', map:sect, contact:'Đệ tử dẫn đường', min:1, icon:'sect',
    objective:'Gặp Đệ tử dẫn đường để kiểm tra lối tuần qua Sơn Môn.'},
  'sword-drill': {title:'Một chiêu trên sân gỗ', map:sect, contact:'Kiếm sư Hứa An', min:1, icon:'training',
    objective:'Luyện lại ba cọc ở Vấn Kiếm Phong rồi trở về báo Kiếm sư.'},
  'herb-errand': {title:'Luống thuốc ngậm sương', map:sect, contact:'Dược sư Lục Uyển', min:1, icon:'herbs',
    objective:'Gặp Dược sư tại Linh Dược Các để đối soát khay linh dược.'},
  'library-errand': {title:'Mực son Tàng Vân', map:sect, contact:'Thủ các Kỷ Tàng', min:1, icon:'scroll',
    objective:'Giúp Thủ các chép sổ trực tại Tàng Vân Các.'},
  'court-errand': {title:'Lời nhắn tại Thiên Môn', map:sect, contact:'Trưởng lão Từ Chiếu', min:1, icon:'scroll',
    objective:'Gặp Trưởng lão ở Thiên Môn Điện để so lại sổ giao ca.'},
  'watch-errand': {title:'Thở bên trận đá', map:sect, contact:'Hộ pháp Yến Thạch', min:1, icon:'meditation',
    objective:'Gặp Hộ pháp Yến Thạch để kiểm tra các trụ Trấn Uyên.'},
  'snow-tracks': {title:'Dấu chân dưới băng', map:forest, contact:'Vết rạn ven hồ', min:2, icon:'ice', once:true,
    objective:'Khảo sát vệt chân bên vết rạn ven hồ Rừng Tuyết.'},
  'snow-supply': {title:'Bếp âm bên bờ bắc', map:forest, contact:'Bếp nghỉ bờ đông', min:2, icon:'snow',
    objective:'Nhóm lửa ở bếp nghỉ phía đông Đài Truyền Tống ở Rừng Tuyết.'},
  'snow-lantern': {title:'Kéo rương khỏi gió', map:forest, contact:'Hòm tiếp tế', min:3, icon:'snow',
    objective:'Kiểm tra hòm tiếp tế phía nam Đài Truyền Tống ở Rừng Tuyết.'},
  // Hoạt động ở phần Rừng Tuyết mở rộng: viếng miếu, đưa nước ấm, dựng cờ ải và ba chuyến săn đầu tiên.
  'snow-shrine': {title:'Nén hương Miếu đá', map:forest, contact:'Miếu đá', min:1, icon:'scroll',
    objective:'Thắp lại hương ở Miếu đá phía bắc hồ băng cho đội tuần.'},
  'snow-spring': {title:'Bầu nước Ngọc Tuyền', map:forest, contact:'Ngọc Tuyền', min:1, icon:'meditation',
    objective:'Múc một bầu nước ấm ở bờ bắc suối nóng Ngọc Tuyền.'},
  'snow-pass': {title:'Cờ hiệu Thiên Tuyết Quan', map:forest, contact:'Thiên Tuyết Quan', min:2, icon:'snow',
    objective:'Dựng lại cờ hiệu bị gió quật đổ ở ải Thiên Tuyết Quan.'},
  'snow-fox': {title:'Đuôi trắng trong sương', map:forest, contact:'Hang Thử Sương', min:1, icon:'snow', once:true, stones:12,
    objective:'Nhặt Tuyết Liên Tử lũ chuột tha về cửa Hang Thử Sương.'},
  'snow-silk': {title:'Kén băng ven đường tuần', map:forest, contact:'Bãi Kén Băng', min:2, icon:'ice', once:true, stones:15,
    objective:'Gỡ kén băng chắn đường tuần ở Bãi Kén Băng.'},
  'snow-bear': {title:'Vết nanh trên Vọng Tuyết Lĩnh', map:forest, contact:'Hang Trư Vương', min:3, icon:'snow', once:true, stones:20,
    objective:'Kiểm tra vết nanh trước Hang Trư Vương để báo về Tông Môn.'},
  // Việc phụ Hồi II.
  'snow-silver': {title:'Hoa bạc bên suối', map:forest, contact:'Khe Hàn Sương', min:4, icon:'herbs', once:true, stones:15,
    objective:'Hái Ngân Tuyết Hoa ở Khe Hàn Sương về luyện đan.'},
  'lake-channel': {title:'Lạch sen cũ', map:lake, contact:'Lạch sen cũ', min:5, after:'posts', icon:'ice', once:true, stones:15,
    objective:'Dẹp ổ Thanh Đằng Trùng ở Lạch sen cũ. Mất ổ trùng nuôi rễ, Thanh Đằng Yêu Tướng sẽ yếu đi.'},
  'seal-layers': {title:'Hai lớp phù văn', map:forest, contact:'Bãi Phù Tàn', min:6, after:'ledger', icon:'scroll', once:true, stones:18,
    objective:'Săn Phù Ảnh lọt ra từ ấn giả, thu tàn phù về cho Tàng Vân Các.'}
};

// Việc phụ cần hạ quái: spawns là số thứ tự quái ở bãi được tính (bãi chương một luôn đứng đầu).
const camps = {
  'tuyet-dinh-trung': {name:'Tuyết Đinh Trùng', event:'snow-tracks', area:'quanh vết rạn ven hồ'},
  'bach-vi-thu': {name:'Bạch Vĩ Thử', event:'snow-fox', area:'ở Hang Thử Sương'},
  'bang-tam': {name:'Băng Tàm', event:'snow-silk', area:'ở Bãi Kén Băng'},
  'han-son-tru': {name:'Hàn Sơn Trư Vương', event:'snow-bear', area:'ở Hang Trư Vương', spawns:['1']}
};
const campIds = Object.keys(camps);
const spawnsOf = id => camps[id].spawns ?? ['1', '2', '3'];
const campFlag = (id, spawn) => `camp/${id}/${spawn}`;
const campByEvent = new Map(campIds.map(id => [camps[id].event, id]));
const huntFlag = (task, species, number) => `hunt/${task}/${species}/${number}`;
const huntFlags = Object.entries(huntTasks).flatMap(([task, {list}]) =>
  list.flatMap(({species, count}) => Array.from({length:count}, (_, i) => huntFlag(task, species, i + 1))));
const validFlags = [...Object.keys(rewards), guidedStartFlag, ...initiationLessonIds, 'first-practice', 'lesson-retreat-entrance', 'lesson-retreat-practice', 'lesson-target',
  ...campIds.flatMap(id => spawnsOf(id).map(spawn => campFlag(id, spawn))), ...huntFlags];
// Việc của Sơ kỳ làm lại được ở mỗi tầng 1–3. Việc từ tầng 4 trở lên chỉ có một lần, ghi theo tầng mở việc.
const earlyLevels = 3;
const jobLevel = (player, id) => jobs[id].min > earlyLevels ? jobs[id].min : levelOf(player);
const workKey = (player, id) => `${id}/${jobLevel(player, id)}`;
const validWork = Object.entries(jobs).flatMap(([id, {min}]) =>
  (min > earlyLevels ? [min] : [1, 2, 3].filter(level => level >= min)).map(level => `${id}/${level}`));
const acceptedKey = work => `accepted/${work}`;
const validWorkRecords = [...validWork, ...validWork.map(acceptedKey)];
// Chuyến săn đầu tiên ở bãi mới thưởng cố định, việc lặp lại theo tầng.
const workReward = (level, id) => jobs[id]?.stones ?? [7, 8, 10][level - 1];
const recognized = (values, allowed) =>
  Array.isArray(values) ? [...new Set(values.filter(value => allowed.includes(value)))] : [];

export function restoreChapterOne(saved) {
  return {
    flags:recognized(saved?.flags, validFlags),
    work:recognized(saved?.work, validWorkRecords),
    ...(isTrainingArmor(saved?.forgeItem) ? {forgeItem:saved.forgeItem} : {})
  };
}

const tasks = [
  {step:'sect-drill', event:'drill', title:'Gõ cọc theo hồi chuông', map:sect,
    objective:'Gặp Hộ pháp Trấn Uyên để nghiệm bài kiếm khí.',
    done:'Yến Thạch xác nhận hàn khí dưới ấn môn. Đến Rừng Tuyết kiểm tra mốc tuần ở đầu cầu.'},
  {step:'snow-patrol', event:'bridge', title:'Giữ mốc tuần', map:forest,
    objective:'Kiểm tra mốc tuần ở đầu cầu Rừng Tuyết.',
    done:'Đã buộc lại dây báo và xác định đường rút. Qua cầu kiểm tra lớp băng bên bờ suối.'},
  {step:'snow-ice', event:'ice', title:'Mẫu Băng Nghịch Lưu', map:forest,
    objective:'Khảo sát dấu băng ngược dòng ở bờ bên kia cầu.',
    done:'Đã lấy Mẫu Băng Nghịch Lưu. Đưa về Dược sư ở Linh Dược Các.'},
  {step:'sect-compare', event:'compare', title:'Băng còn giữ thớ', map:sect,
    objective:'Mang mẫu băng về gặp Dược sư Lục Uyển ở Linh Dược Các.',
    done:'Các thớ băng quay về đầu nguồn. Lục Uyển đã ghi nhận mẫu và chỉ bạn kiểm tra trạm tuần.'},
  {step:'snow-camp', event:'camp', title:'Trạm tuần tắt lửa', map:forest,
    objective:'Tìm dấu Mạc Tầm ở trạm tuần Rừng Tuyết.',
    done:'Sau bảng tiếp tế có dấu khuyết do Mạc Tầm để lại. Hãy đem dấu khắc và ghi chép về Thiên Môn Điện.'},
  {step:'sect-report', event:'report', title:'Băng ngược dòng', map:sect,
    objective:'Báo cáo Băng ngược dòng với Trưởng lão tại Thiên Môn Điện.',
    done:'Từ Chiếu đã nhận báo cáo. Mạc Tầm từng xin tìm nửa lệnh bài. Gặp Yến Thạch để chuẩn bị qua đoạn mạch lạnh.'},
  {step:'sect-breath', event:'breath', title:'Một vòng qua mạch tuyết', map:sect,
    objective:'Hỏi Hộ pháp Yến Thạch cách điều tức qua mạch lạnh.',
    done:'Yến Thạch chỉ cách giữ khí tức ổn định. Hãy hỏi Thủ các về dấu khuyết trong sổ đội tuần.'},
  {step:'sect-tablet', event:'tablet', title:'Nét khuyết trong sổ tuần', map:sect,
    objective:'Gặp Thủ các Kỷ Tàng ở Tàng Vân Các để nhận đầu mối.',
    done:'Kỷ Tàng chỉ nét khuyết trong sổ đội tuần. Mạc Tầm đã đi dọc suối Rừng Tuyết để tìm nửa lệnh bài.'}
];
tasks.push(
  {step:'sect-stability',event:'stability',title:'Ổn định căn cơ',map:sect,
    objective:'Về Trấn Uyên và kiểm tra lại phong ấn để xác nhận căn cơ trước khi vào Viên Mãn.',
    done:'Ấn môn đã ổn định. Có thể trở về chỗ tĩnh tu chuẩn bị Viên Mãn.'},
  {step:'sect-pill',event:'pill',title:'Chuẩn bị Trúc Cơ',map:sect,
    objective:'Gặp Dược sư Lục Uyển ở Linh Dược Các để nhận Trúc Cơ Đan.',
    done:'Đã nhận một Trúc Cơ Đan. Hãy tích đủ tu vi tại chỗ tĩnh tu để đột phá.'}
);
const storyTask = (step, extra) => ({...tasks.find(task => task.step === step), ...extra});
const guideStep = (step, title, objective, extra) => ({step, event:step, title, map:sect, objective, ...extra});
const shortcut = page => `#hud-shortcuts [data-hud-page="${page}"]`;
const reachLevel = level => guideStep(`cultivate-${level}`, `Tu luyện lên Luyện Khí tầng ${level}`,
  `Mở Tu vi và vận công cho một Linh căn tới khi đầy 100%, rồi cho Linh căn đó lên Luyện Khí tầng ${level}. ` +
  'Mỗi Linh căn tu và lên tầng riêng, cảnh giới tính theo căn cao tầng nhất. Trong vùng nước Linh Trì tu vi tăng nhanh hơn nhiều, Linh thạch giúp tăng tốc thêm. Mỗi lần lên tầng cần đan luyện ở Đan Phòng.',
  {level, complete:player => cultivationLevel(player) >= level, control:'#open-cultivation-hud', icon:'meditation',
    describe:player => cultivationGuide(player, level)});

const materialSources = {herb:'hái ở luống thuốc Linh Dược Các, mỗi phút một lần, hoặc nhận từ Nhật Vụ và Điểm danh',
  core:'kết liễu Tuyết Lang ở Rừng Tuyết, thưởng và cửa hàng Thông Thiên Tháp, hoặc Nhật Vụ và Điểm danh',
  frost:'kết liễu Băng Tàm hoặc Tuyết Đinh Tinh Anh ở Rừng Tuyết, hạ dơi và Hàn Băng Huyền Thú trong Động Băng Mạch, hoặc Nhật Vụ',
  'tuyet-lien':'săn Bạch Vĩ Thử ở Hang Thử Sương, phía tây nam Rừng Tuyết',
  'bang-tam':'săn Băng Tàm ở Bãi Kén Băng, phía nam đường tuần sơn Rừng Tuyết',
  'tru-dam':'hạ Hàn Sơn Trư Vương ở Hang Trư Vương trên Vọng Tuyết Lĩnh, phía đông bắc Rừng Tuyết'};

// Bài tu luyện đổi lời dẫn theo tình trạng: đang tích tu vi, thiếu nguyên liệu luyện đan, thiếu đan hay đã sẵn sàng tiến tầng.
export function cultivationGuide(player, level) {
  const plan = practiceAdvancePlan(player);
  if (!plan) return {};
  const {pill, cost} = plan;
  const owned = pillCount(player, pill.id);
  const missingPills = Math.max(0, cost - owned);
  const {materials} = player.cultivation.initiation.alchemy;
  const lacking = Object.entries(pill.costs)
    .map(([id, each]) => ({id, need:each * missingPills, have:materials[id] ?? 0}))
    .filter(({need, have}) => have < need);
  const rootName = getSpiritRoot(plan.element)?.name ?? '';
  const pillLine = plan.kind === 'root'
    ? `Linh căn ${rootName} lên tầng ${plan.next.level} cần ${cost} viên ${pill.name} (đang có ${owned}).`
    : `Lên tầng ${level} cần ${cost} viên ${pill.name} (đang có ${owned}).`;
  const odds = brewOdds(player, pill.id);
  const recipe = `Mỗi lò luyện từ ${Object.entries(pill.costs).map(([id, each]) => `${each} ${alchemyMaterials[id]}`).join(', ')}` +
    (odds && odds.success < 1 ? `, tỷ lệ thành ${Math.round(odds.success * 100)}% (thất bại được thu hồi một nửa nguyên liệu).` : '.');
  const shopping = lacking.map(({id, need, have}) => `${alchemyMaterials[id]} ${have}/${need}: ${materialSources[id]}`).join('. ');
  if (plan.kind !== 'first' && cultivationRootProgress(player, plan.element) < 1) {
    return {objective:`Mở Tu vi và vận công cho tới khi Linh căn ${rootName} đầy 100%. Mỗi Linh căn tu riêng, cảnh giới tính theo căn cao tầng nhất. Vận công trong vùng nước Linh Trì nhanh hơn nhiều, Linh thạch giúp tăng tốc thêm. ${pillLine}` +
      (missingPills ? ` ${recipe} Trong lúc chờ có thể chuẩn bị nguyên liệu.` : '')};
  }
  if (!missingPills) return {objective:plan.kind === 'root'
    ? `Linh căn ${rootName} đã đầy và đã đủ ${cost} viên ${pill.name}. Mở Tu vi và bấm Lên tầng để Linh căn này lên tầng ${plan.next.level}.`
    : `Tu vi đã đầy và đã đủ ${cost} viên ${pill.name}. Mở Tu vi và bấm Tiến tầng để lên Luyện Khí tầng ${level}.`};
  if (lacking.length) {
    return {objective:`Tu vi đã đầy. ${pillLine} ${recipe} Còn thiếu nguyên liệu: ${shopping}. Đủ rồi thì mở Đan Phòng để luyện.`,
      control:'#hud-shortcuts [data-hud-page="alchemy"]', page:'alchemy'};
  }
  return {objective:`Tu vi đã đầy. ${pillLine} Đã đủ nguyên liệu: mở Đan Phòng, chọn ${pill.name} và luyện thêm ${missingPills} viên.`,
    control:'#hud-shortcuts [data-hud-page="alchemy"]', page:'alchemy'};
}

// Bước cần một viên đan nhiệm vụ: còn thiếu nguyên liệu gì, luyện ở đâu, có đan rồi thì mang cho ai.
function unsealGuide(player) {
  const {pill, objective} = actTwoSteps.unseal;
  if (pillCount(player, pill) > 0) return {objective};
  const item = getPillRecipe(pill), {materials} = player.cultivation.initiation.alchemy;
  const lacking = Object.entries(item.costs).filter(([id, need]) => (materials[id] ?? 0) < need);
  const brew = {control:'#hud-shortcuts [data-hud-page="alchemy"]', page:'alchemy'};
  const seal = `Hàn khí của Lang Vương phong kín Lệnh Bài, phải có ${item.name} mới mở được.`;
  if (!lacking.length) return {...brew, objective:`${seal} Đã đủ nguyên liệu: mở Đan Phòng luyện ${item.name}, tỷ lệ thành ${Math.round(brewOdds(player, pill).success * 100)}%.`};
  const shopping = lacking.map(([id, need]) => `${alchemyMaterials[id]} ${materials[id] ?? 0}/${need}: ${materialSources[id]}`).join('. ');
  return {...brew, objective:`${seal} Còn thiếu ${shopping}.`};
}

// Chính tuyến sau nhập môn. Mỗi bước tự ghi điều kiện, không suy ra từ vị trí trong danh sách.
// `unlocks`: tính năng mở khi bước này trở thành bước hiện tại, để người chơi dùng được ngay lúc được dạy.
// `control`: nút cần bấm ở bước "mở bảng"; bấm đúng nút là hoàn thành bước.
// `complete`: bước tự hoàn thành theo trạng thái hồ sơ (đủ tầng, đã xong việc phụ...), nên làm trước hay sau đều được tính.
export const mainPath = Object.freeze([
  storyTask('sect-drill', {objective:'Gặp Hộ pháp Yến Thạch ở Trấn Uyên để nghiệm bài kiếm khí. Từ nay chính tuyến sẽ giới thiệu dần từng tính năng của Tông Môn.'}),
  guideStep('guide-skills', 'Bí kíp và thanh kỹ năng',
    'Mở Kỹ năng. Ở đây xem chiêu đã học, điểm luyện chiêu và kéo chiêu vào thanh kỹ năng. Chiêu mạnh lên khi được dùng trong giao tranh.',
    {page:'skills', control:shortcut('skills'), unlocks:['skills'], icon:'training'}),
  guideStep('guide-errand', 'Việc vặt Tông Môn',
    'NPC có dấu ! đang có việc phụ. Nhận và hoàn thành một việc để nhận Linh thạch. Linh thạch dùng để tăng tốc tu luyện, cường hóa và mở rộng túi.',
    {complete:player => chapterState(player).work.some(key => !key.startsWith('accepted/')), unlocks:['errands'], icon:'scroll'}),
  guideStep('guide-collection', 'Thành tựu và Ngoại trang',
    'Mở Thành tựu để xem các mục tiêu dài hạn và danh hiệu. Ngoại trang nằm trong bảng Nhân vật, chỉ đổi dáng vẻ, không đổi sức mạnh.',
    {control:'#achievements-button', unlocks:['achievements','appearance'], icon:'scroll'}),
  storyTask('snow-patrol', {objective:'Mở Bản đồ, sang Rừng Tuyết và kiểm tra mốc tuần ở đầu cầu. Bấm Khóa mục tiêu để tự nhắm quái gần nhất.'}),
  guideStep('guide-hunts', 'Săn quái và phần thưởng',
    'Mở Săn quái để xem bãi quái từng vùng và vật phẩm rơi. Quặng, da và linh dược từ săn quái là nguyên liệu rèn đồ và luyện đan. Thưởng và Đổi thưởng nằm ngay bên cạnh.',
    {map:forest, control:'[data-item-open="hunts"]', unlocks:['hunts','rewards','exchange','daily'], icon:'snow'}),
  storyTask('snow-ice', {objective:'Khảo sát dấu băng ngược dòng ở bờ bên kia cầu. Hạ Tuyết Lang trong rừng để lấy Yêu đan Tuyết Lang, nguyên liệu luyện đan tiến tầng. Canh lúc sói lấy đà vồ để Lướt sang bên rồi phản công.'}),
  reachLevel(2),
  storyTask('sect-compare'),
  guideStep('guide-enhance', 'Cường hóa trang bị',
    'Mở Rèn đồ để cường hóa áo giáp bằng Linh Thiết và Linh thạch. Mỗi cấp cường hóa tăng chỉ số trang bị, cách tăng sức mạnh chắc chắn nhất khi chưa lên tầng.',
    {page:'enhancement', control:shortcut('enhancement'), unlocks:['enhancement'], icon:'training'}),
  reachLevel(3),
  guideStep('guide-tower', 'Thông Thiên Tháp',
    'Bấm Thông Thiên Tháp để tới tháp ở Tông Môn. Tháp có mười hộ vệ, thưởng lần đầu và thử thách đổi theo tuần. Vượt tầng nào cũng được, không bắt buộc để đi tiếp chính tuyến.',
    {control:'#tower-button', unlocks:['tower'], icon:'training'}),
  storyTask('snow-camp'),
  guideStep('guide-mounts', 'Linh thú',
    'Mở Linh thú để thuần hóa, bồi dưỡng và triệu một bạn đồng hành xuất chiến.',
    {page:'mounts', control:'#mount-button', unlocks:['mounts'], icon:'snow'}),
  storyTask('sect-report'),
  guideStep('guide-dungeons', 'Bí cảnh và tổ đội',
    'Mở Bí cảnh. Động Băng Mạch cho 1–3 người. Mỗi ngày có 3 lượt thưởng. Chủ động rời trước khi hạ boss mất 1 lượt và tự rời đội. Đội dùng chung lượt hồi sinh.',
    {control:'#dungeons-button', unlocks:['dungeons'], icon:'ice'}),
  guideStep('guide-world-boss', 'Boss thế giới',
    'Mở Boss thế giới để xem giờ xuất hiện. Boss dùng chung thanh máu cho mọi người, phần thưởng chia theo đóng góp.',
    {control:'#world-boss-button', unlocks:['world-boss'], icon:'ice'}),
  storyTask('sect-breath', {objective:'Hỏi Hộ pháp Yến Thạch cách điều tức qua mạch lạnh. Từ Luyện Khí 1 có thể dùng Mảnh Linh căn để thức tỉnh thêm Linh căn trong bảng Linh căn.',
    unlocks:['root-unlock']}),
  reachLevel(4),
  storyTask('sect-tablet', {objective:'Gặp Thủ các Kỷ Tàng ở Tàng Vân Các, hỏi về nét khuyết Mạc Tầm để lại ở trạm tuần.'}),
  // Hồi II · Sổ trực bị cạo. Hồ sơ đã xong bước trên tự nối tiếp từ đây.
  actTwoSteps.token,
  {...actTwoSteps.unseal, describe:unsealGuide},
  reachLevel(5),
  actTwoSteps.posts,
  actTwoSteps.rescue,
  reachLevel(6),
  actTwoSteps.escort,
  actTwoSteps.ledger,
  actTwoSteps.wind
]);
const mainEvents = new Set(mainPath.filter(step => !step.complete).map(step => step.event));
export const isMainEvent = event => mainEvents.has(event);

const start = {step:'awakening', title:'Lễ thức tỉnh Linh căn', map:sect, objective:'Gặp Đệ tử dẫn đường ở Sơn Môn.'};
const guidance = {step:'learn-qi', title:'Học Pháp quyết vận công', map:sect,
  objective:'Gặp Giáo tập Nội môn ở quảng trường Thiên Môn Phong để học cách luyện Linh khí thành Tu vi.'};
const gatherHerbLesson = {step:'lesson-gather-herb', title:'Hái Linh thảo', map:sect,
  objective:'Đến Linh Dược Các, đứng cạnh luống thuốc và bấm Hái Linh thảo.'};
const brewPillLesson = {step:'lesson-brew-pill', title:'Luyện Nhập Môn Đan', map:sect, page:'alchemy',
  objective:'Mở Đan Phòng và dùng Linh thảo vừa hái để luyện một viên Nhập Môn Đan.'};
const retreatEntranceLesson = {step:'lesson-retreat-entrance', event:'lesson-retreat-entrance', title:'Đến Linh Trì', map:sect,
  objective:'Tới cổng Linh Trì ở quảng trường Thiên Môn Phong để chuẩn bị lên Luyện Khí tầng 1.'};
const retreatPracticeLesson = {step:'lesson-retreat-practice', title:'Tiến lên Luyện Khí tầng 1', map:retreatMapId,
  objective:'Xuống vùng nước Linh Trì rồi bấm Dùng Nhập Môn Đan trong bảng Tu Vi để lên Luyện Khí tầng 1.'};
const intro = {step:'intro', title:'Ấn môn vọng lạnh', map:sect, objective:'Hoàn thành thử luyện nhập môn tại Tông Môn.'};
const end = {step:'complete', title:'Đã làm hết chính tuyến hiện có', map:sect, objective:'Nửa ấn thật đã về Tàng Vân Các, nhưng kẻ cạo sổ vẫn còn trong tông. Trong lúc chờ manh mối mới, chọn hoạt động trong Nhật ký và tiếp tục tu luyện.'};
const stageIcons = {
  awakening:'awakening', 'learn-qi':'scroll', 'lesson-gather-herb':'herbs', 'lesson-brew-pill':'herbs', 'lesson-retreat-practice':'meditation', intro:'sect', 'sect-drill':'training',
  'snow-patrol':'snow', 'snow-ice':'ice', 'sect-compare':'herbs',
  'snow-camp':'snow', 'sect-report':'scroll', 'sect-breath':'meditation',
  'sect-tablet':'scroll'
};
const empty = Object.freeze({flags:Object.freeze([]), work:Object.freeze([])});
// Tầng thật để mở chính tuyến (Trúc Cơ trở lên coi như đã vượt mọi tầng Luyện Khí).
const cultivationLevel = ({tier}) => tier === mortalTier ? 0 : tier.realmId === 'luyen-khi' ? tier.level : Infinity;
const levelOf = ({tier}) => tier === mortalTier ? 0 : Math.min(3, tier.realmId === 'luyen-khi' ? tier.level : 3);

function chapterState(player) {
  return player.journeys?.[chapterOneKey] ?? empty;
}

function mainStepDone(player, step) {
  return step.complete ? step.complete(player) : chapterState(player).flags.includes(step.event);
}

// Hồ sơ được hướng dẫn mở dần tính năng: chỉ hồ sơ bắt đầu nhập môn từ bản này.
export function guidedProfile(player) {
  return chapterState(player).flags.includes(guidedStartFlag);
}

// Giữ dấu nhập môn để nhận diện quyền của hồ sơ cũ khi chuyển phiên bản.
export function markGuidedStart(player) {
  if (player.tier !== mortalTier) return false;
  const state = (player.journeys ??= {})[chapterOneKey] ??= restoreChapterOne();
  if (state.flags.includes(guidedStartFlag)) return false;
  state.flags.push(guidedStartFlag);
  return true;
}

export const lockedFeatures = Object.freeze(Object.keys(featureLevels));
export const featureUnlocked = realmAllows;

export function restoreRealm(player, saved) {
  if (saved && Array.isArray(saved.kept)) return {kept:lockedFeatures.filter(key=>saved.kept.includes(key)),
    ...(saved.retreat && {retreat:saved.retreat})};
  if (!guidedProfile(player)) return;
  if (player.tier === mortalTier) return {kept:[]};
  // Freeze previous permissions once. Later optional errands must never grant access.
  return {kept:lockedFeatures.filter(key=>legacyUnlocked(player,key))};
}

// Chỉ dùng khi chuyển dữ liệu từ phiên bản mở khóa theo nhiệm vụ.
function legacyUnlocked(player, feature) {
  if (!mainPath.some(step=>step.unlocks?.includes(feature)) || !guidedProfile(player)) return true;
  if (player.tier === mortalTier || !player.spiritRoots?.awakened || !player.cultivation?.initiation?.learned) return false;
  for (const step of mainPath) {
    if (step.unlocks?.includes(feature)) return true;
    if (!mainStepDone(player, step)) return false;
  }
  return true;
}

function isTrainingArmor(id) {
  return typeof id === 'string' && getEquipmentItem(id)?.blueprintId === trainingForgeRecipe;
}

export function trainingForgeItem(player) {
  const {forgeItem, flags} = chapterState(player);
  const {inventory} = player.equipment;
  if (forgeItem && inventory.includes(forgeItem)) return forgeItem;
  if (flags.includes('lesson-craft') && !forgeItem) return inventory.find(isTrainingArmor);
}

const newLessons = [channelRootLesson, mapYardLesson, armorDefenseLesson];

export function trainingArmorDefense(player) {
  const equippedArmor = player.equipment.equipped.armor;
  if (!isTrainingArmor(equippedArmor)) return;
  const item = trainingForgeItem(player);
  if (item && equippedArmor !== item) return;
  const without = previewEquipment(player,'armor',null);
  return {without:without.stats.defense, wearing:player.stats.defense};
}

export function canStartAlchemyTraining(player) {
  if (player.tier !== mortalTier) return true;
  const {flags} = chapterState(player);
  return flags.includes('lesson-wear-forged') && newLessons.every(({event}) => flags.includes(event));
}

export function canFinishCultivationTraining(player) {
  if (player.tier !== mortalTier) return true;
  const {alchemy} = player.cultivation.initiation;
  return canStartAlchemyTraining(player) && alchemy?.lastHarvest > 0 && alchemy.introBrewed === true;
}

export function canCultivateTier(player) {
  return Boolean(player.spiritRoots.awakened && player.cultivation.initiation.learned && canPracticeBar(player));
}

export function recordInitiationLesson(player, event, choiceId) {
  const view = chapterOneView(player);
  if (view.step !== event || view.tutorial?.event !== event) return false;
  const state = (player.journeys ??= {})[chapterOneKey] ??= restoreChapterOne();
  if (event === channelRootLesson.event &&
      (player.cultivation.initiation.element !== choiceId || !player.spiritRoots.rootIds.includes(choiceId))) return false;
  if (event === armorDefenseLesson.event && !trainingArmorDefense(player)) return false;
  if (event === 'lesson-equip' && player.equipment.equipped.weapon !== 'hoang-ha-weapon') return false;
  if (event === 'lesson-craft') {
    if (!isTrainingArmor(choiceId) || !player.equipment.inventory.includes(choiceId)) return false;
    state.forgeItem = choiceId;
  } else if (event === 'lesson-wear-forged' && (!view.forgeItem || player.equipment.equipped.armor !== view.forgeItem)) {
    return false;
  }
  if (!state.flags.includes(event)) state.flags.push(event);
  return true;
}

// Old saves could contain the crafted armor without its quest record.
export function recoverTrainingForgeItem(player) {
  if (chapterOneView(player).step !== 'lesson-craft') return false;
  const itemId = player.equipment.inventory.find(isTrainingArmor);
  return itemId ? recordInitiationLesson(player, 'lesson-craft', itemId) : false;
}

export function chapterCampProgress(player, event) {
  const id = campByEvent.get(event);
  if (!id) return;
  const {name, area} = camps[id];
  const {flags} = chapterState(player);
  const count = spawnsOf(id).filter(spawn => flags.includes(campFlag(id, spawn))).length;
  const target = spawnsOf(id).length;
  return {id, name, area, count, target, ready:count === target};
}

// Tiến độ chuyến săn của một bước chính tuyến hoặc việc phụ. current: bầy đang phải hạ, done: loài đã hạ xong.
export function chapterHunt(player, task) {
  const spec = Object.hasOwn(huntTasks, task ?? '') && huntTasks[task];
  if (!spec) return;
  const {flags} = chapterState(player);
  const list = spec.list.map(entry => ({...entry, killed:Array.from({length:entry.count}, (_, i) => flags.includes(huntFlag(task, entry.species, i + 1))).filter(Boolean).length}));
  const current = list.find(({killed, count}) => killed < count);
  return {auto:Boolean(spec.auto), ready:!current, current, done:list.filter(entry => entry !== current && entry.killed === entry.count).map(({species}) => species),
    count:list.reduce((sum, {killed}) => sum + killed, 0), target:list.reduce((sum, {count}) => sum + count, 0)};
}

// Đã xong bước chính tuyến hoặc việc phụ này chưa.
export function chapterDone(player, id) {
  const {flags, work} = chapterState(player);
  return flags.includes(id) || work.some(key => key.startsWith(`${id}/`));
}

const openTasks = view => view.active ? [...(view.main ? [view.step] : []), ...view.availableWork] : [];
const eventOf = task => mainPath.find(({step}) => step === task)?.event ?? task;

// Con kế tiếp trong chuyến săn của một nhiệm vụ đang mở. Máy chủ dùng để kiểm lại từng con trong bản lưu.
export function recordHuntFlag(player, flag) {
  const [, task] = flag.split('/');
  const current = openTasks(chapterOneView(player)).includes(task) && chapterHunt(player, task)?.current;
  if (!current || flag !== huntFlag(task, current.species, current.killed + 1)) return false;
  ((player.journeys ??= {})[chapterOneKey] ??= restoreChapterOne()).flags.push(flag);
  return true;
}

// Hạ một con yêu thú: tính cho mọi nhiệm vụ đang mở có bầy đó. finished: các nhiệm vụ vừa đủ số và tự hoàn thành.
export function recordChapterHunt(player, species) {
  const finished = [];
  let changed = false, message;
  for (const task of openTasks(chapterOneView(player))) {
    const current = chapterHunt(player, task)?.current;
    if (current?.species !== species || !recordHuntFlag(player, huntFlag(task, species, current.killed + 1))) continue;
    changed = true;
    if (current.killed + 1 === current.count) message = current.cleared;
    const {auto, ready} = chapterHunt(player, task);
    if (auto && ready) finished.push(eventOf(task));
  }
  return {changed, finished, message};
}

function currentObjective(player, {step, event, objective}) {
  const hunt = chapterHunt(player, step) ?? chapterHunt(player, event);
  if (hunt && !hunt.ready) {
    const {name, place, killed, count} = hunt.current;
    const after = hunt.auto || step ? '' : ` Sau đó ${objective.charAt(0).toLowerCase()}${objective.slice(1)}`;
    return `Hạ ${name} ${place} · ${killed}/${count}.${after}`;
  }
  const camp = chapterCampProgress(player, event);
  if (!camp) return objective;
  if (camp.ready) return `Đã hạ ${camp.name} · ${camp.count}/${camp.target}. ${objective}`;
  return `Hạ ${camp.name} ${camp.area} · ${camp.count}/${camp.target}. Sau đó ${objective.charAt(0).toLowerCase()}${objective.slice(1)}`;
}

export function chapterOneView(player, {journal = false} = {}) {
  const level = levelOf(player);
  const state = chapterState(player);
  const awakened = player.spiritRoots.awakened;
  const initiation = player.cultivation.initiation;
  const journey = player.journeys?.[sect];
  const mortal = player.tier === mortalTier;
  const active = !mortal && awakened && initiation.learned;
  const forgeItem = trainingForgeItem(player);
  const woreTrainingArmor = state.flags.includes('lesson-wear-forged');
  const completed = task => {
    if (task === gatherHerbLesson) return !mortal || initiation.alchemy.lastHarvest > 0;
    if (task === brewPillLesson) return !mortal || initiation.alchemy.introBrewed === true;
    if (task.event === 'lesson-craft') return woreTrainingArmor || Boolean(forgeItem);
    if (task.event === 'lesson-smith-supplies' && forgeItem) return true;
    // An existing armor completion already implies the preceding combat and forge lessons.
    if (woreTrainingArmor && !newLessons.includes(task) && (initiationLessons.includes(task) || forgeLessons.includes(task))) return true;
    return state.flags.includes(task.event);
  };
  const lesson = mortal && [...initiationLessons, ...forgeLessons, gatherHerbLesson, brewPillLesson].find(stage => !completed(stage));
  const retreatLesson = mortal && (completed(retreatEntranceLesson) ? retreatPracticeLesson : retreatEntranceLesson);
  const tutorial = !awakened ? start : !initiation.learned ? guidance : mortal ? lesson || retreatLesson : undefined;
  const mainStep = active && !tutorial ? mainPath.find(step => !mainStepDone(player, step)) : undefined;
  const task = tutorial || mainStep || end;
  const availableWork = active && featureUnlocked(player, 'errands') ? Object.keys(jobs).filter(id => {
    const job = jobs[id];
    if (cultivationLevel(player) < job.min || (job.after && !state.flags.includes(job.after)) || state.work.includes(workKey(player, id))) return false;
    return !job.once || !state.work.some(key => key.startsWith(`${id}/`));
  }) : [];
  const acceptedWork = availableWork.filter(id => state.work.includes(acceptedKey(workKey(player, id))));
  const objective = task === start && journey?.shownStone ? 'Đến Đá Thử Linh ở quảng trường Thiên Môn Phong. Chạm vào đá để thức tỉnh Linh Căn.' : currentObjective(player, task);
  const guide = mainStep?.describe?.(player) ?? {};
  const view = {step:task.step, title:task.title, objective:guide.objective ?? objective, targetMap:task.map, page:guide.page ?? task.page,
    control:guide.control ?? task.control, main:Boolean(mainStep), hint:task.hint, atYard:task.atYard, forgeItem, reward:rewards[task.event], gifts:gifts[task.event], active, tutorial, availableWork, acceptedWork,
    work:availableWork.map(id => ({id,...jobs[id],objective:currentObjective(player, {event:id,objective:jobs[id].objective}),
      accepted:acceptedWork.includes(id),reward:workReward(level, id),gifts:gifts[id]}))
  };
  if (!journal) return view;
  const stages = [start, guidance, ...initiationLessons, ...forgeLessons, gatherHerbLesson, brewPillLesson, retreatEntranceLesson, retreatPracticeLesson, intro, ...mainPath].map(stage => ({id:stage.step,map:stage.map,title:stage.title,
    objective:stage === task ? guide.objective ?? objective : stage.objective,icon:stage.icon ?? stageIcons[stage.step],reward:rewards[stage.event],gifts:gifts[stage.event],
    done:stage === start ? awakened : stage === guidance ? initiation.learned :
      stage === retreatEntranceLesson ? !mortal || completed(stage) : stage === retreatPracticeLesson ? !mortal : stage === intro ? Boolean(journey?.sealed) :
      mainPath.includes(stage) ? !mortal && mainStepDone(player, stage) : completed(stage), current:stage === task}));
  const completedWork = state.work.filter(key => !key.startsWith('accepted/')).map(key => {
    const [id,rank] = key.split('/');
    return {id,...jobs[id],level:Number(rank)};
  });
  return {...view, stages, completedWork};
}

export function recordChapterCampDefeat(player, id, spawnId) {
  if (!campIds.includes(id) || !spawnsOf(id).includes(String(spawnId))) return false;
  const {event} = camps[id];
  const view = chapterOneView(player);
  if (!view.active || !view.availableWork.includes(event)) return false;
  const state = player.journeys[chapterOneKey] ??= restoreChapterOne();
  const flag = campFlag(id, String(spawnId));
  if (state.flags.includes(flag)) return false;
  state.flags.push(flag);
  return true;
}

export function acceptChapterWork(player, id) {
  const view = chapterOneView(player);
  if (jobs[id]?.map !== sect || !view.availableWork.includes(id) || view.acceptedWork.includes(id)) return {changed:false};
  const state = player.journeys[chapterOneKey] ??= restoreChapterOne();
  state.work.push(acceptedKey(workKey(player, id)));
  return {changed:true, message:`Đã nhận ${jobs[id].title}.`};
}

export function recordChapterOne(player, event) {
  const view = chapterOneView(player);
  if (!view.active || typeof event !== 'string') return {changed:false};
  if (mainEvents.has(event)) return recordMainStep(player, view, event);
  const job = view.availableWork.includes(event) ? jobs[event] : undefined;
  if (!job) return {changed:false};
  const camp = chapterCampProgress(player, event);
  if (camp && !camp.ready) {
    return {changed:false, message:`Cần hạ đủ ${camp.name} trước khi kiểm tra dấu vết (${camp.count}/${camp.target}).`};
  }
  if (chapterHunt(player, event)?.ready === false) return {changed:false, message:currentObjective(player, {event, objective:job.objective})};
  const journeys = player.journeys ??= {};
  const state = journeys[chapterOneKey] ??= restoreChapterOne();
  const key = workKey(player, event);
  state.work = state.work.filter(entry => entry !== acceptedKey(key));
  state.work.push(key);
  return finish(player, job.title, workReward(levelOf(player), event), gifts[event]);
}

const joinWords = words => words.length > 1 ? `${words.slice(0, -1).join(', ')} và ${words.at(-1)}` : words.join('');
export function giftText(given) {
  return Object.entries(given ?? {}).map(([id, count]) => `${count} ${alchemyMaterials[id]}`);
}
export const rewardText = ({reward, gifts:given}) =>
  [...(reward ? [`+${reward} Linh thạch`] : []), ...giftText(given)].join(' · ');

function finish(player, title, stones, given) {
  const earned = stones && grantSpiritStones(player, stones) ? stones : 0;
  const {materials} = player.cultivation.initiation.alchemy;
  for (const [id, count] of Object.entries(given ?? {})) materials[id] = (materials[id] ?? 0) + count;
  const list = [...(earned ? [`${earned} Linh thạch`] : []), ...giftText(given)];
  const message = `Đã hoàn thành ${title}.`;
  return {changed:true, message:list.length ? `${message} Nhận ${joinWords(list)}.` : message, ...(given && {gifts:given})};
}

function recordMainStep(player, view, event) {
  const step = mainPath.find(entry => entry.event === event);
  if (!view.main || view.step !== step.step) return {changed:false};
  const state = (player.journeys ??= {})[chapterOneKey] ??= restoreChapterOne();
  if (state.flags.includes(event)) return {changed:false};
  if (chapterHunt(player, step.step)?.ready === false) return {changed:false, message:currentObjective(player, step)};
  // Đan nhiệm vụ giao cho người nhận, máy chủ trừ lại đúng viên này trong kho của nó.
  if (step.pill && !handOverPill(player, step.pill)) return {changed:false, message:`Cần một viên ${getPillRecipe(step.pill).name}.`};
  state.flags.push(event);
  return {...finish(player, step.title, rewards[event] ?? 0, gifts[event]), ...(step.pill && {handed:step.pill})};
}

// Bước "mở bảng": bấm đúng nút được dạy là hoàn thành.
export function recordFeatureControl(player, element) {
  const view = chapterOneView(player);
  if (!view.main || !view.control || !mainEvents.has(view.step) || !element?.closest?.(view.control)) return {changed:false};
  return recordChapterOne(player, view.step);
}
