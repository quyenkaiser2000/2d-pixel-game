import { mortalTier, cultivationTiers, perfectedTier, foundationTier } from '../characters/cultivation-tiers.js';
import { getEquipmentItem, previewEquipment } from '../characters/equipment.js';
import { retreatMapId } from '../maps/cultivation-retreat.js';
import { armorDefenseLesson, channelRootLesson, forgeLessons, initiationLessons, initiationLessonIds, mapYardLesson, trainingForgeRecipe } from './initiation-lessons.js';
import { grantSpiritStones } from '../characters/currency.js';

export const chapterOneKey = 'chuong-1';
const sect = 'tong-mon';
const forest = 'rung-tuyet';
const rewards = {drill:2, bridge:5, wolf:8, ice:6, compare:6, camp:7, report:9, breath:8, tablet:0, stability:0, pill:0};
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
    objective:'Nhóm lửa ở bếp nghỉ bên bãi luyện kiếm Rừng Tuyết.'},
  'snow-lantern': {title:'Kéo rương khỏi gió', map:forest, contact:'Hòm tiếp tế', min:3, icon:'snow',
    objective:'Kiểm tra hòm tiếp tế ở bãi luyện kiếm Rừng Tuyết.'}
};

const camps = {
  'tuyet-dinh-trung': {name:'Tuyết Đinh Trùng', event:'snow-tracks', area:'quanh vết rạn ven hồ'}
};
const campIds = Object.keys(camps);
const campSpawns = ['1', '2', '3'];
const campFlag = (id, spawn) => `camp/${id}/${spawn}`;
const campByEvent = new Map(campIds.map(id => [camps[id].event, id]));
const validFlags = [...Object.keys(rewards), ...initiationLessonIds, 'first-practice', 'lesson-retreat-entrance', 'lesson-retreat-practice', 'lesson-target', ...campIds.flatMap(id => campSpawns.map(spawn => campFlag(id, spawn)))];
const validWork = Object.entries(jobs).flatMap(([id, {min}]) =>
  [1, 2, 3].filter(level => level >= min).map(level => `${id}/${level}`));
const acceptedKey = work => `accepted/${work}`;
const validWorkRecords = [...validWork, ...validWork.map(acceptedKey)];
const workReward = level => [7, 8, 10][level - 1];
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
    done:'Đã buộc lại dây báo và xác định đường rút. Qua cầu tìm Tuyết Lang.'},
  {step:'snow-wolf', event:'wolf', title:'Tuần cầu Rừng Tuyết', map:forest,
    objective:'Qua cầu hạ Tuyết Lang. Lướt ngang khi nó lấy đà vồ.',
    done:'Tuyết Lang đã bị hạ. Kiểm tra lớp băng bên bờ suối.'},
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
  {step:'sect-tablet', event:'tablet', title:'Lệnh bài dưới tuyết', map:sect,
    objective:'Gặp Thủ các Kỷ Tàng ở Tàng Vân Các để nhận đầu mối.',
    done:'Kỷ Tàng chỉ nét khuyết trong sổ đội tuần. Đã nhận đầu mối Lệnh bài dưới tuyết.'}
];
tasks.push(
  {step:'sect-stability',event:'stability',title:'Ổn định căn cơ',map:sect,
    objective:'Về Trấn Uyên và kiểm tra lại phong ấn để xác nhận căn cơ trước khi vào Viên Mãn.',
    done:'Ấn môn đã ổn định. Có thể trở về chỗ tĩnh tu chuẩn bị Viên Mãn.'},
  {step:'sect-pill',event:'pill',title:'Chuẩn bị Trúc Cơ',map:sect,
    objective:'Gặp Dược sư Lục Uyển ở Linh Dược Các để nhận Trúc Cơ Đan.',
    done:'Đã nhận một Trúc Cơ Đan. Hãy tích đủ tu vi tại chỗ tĩnh tu để đột phá.'}
);
tasks.forEach((task,index) => { task.tier=(index===10 ? perfectedTier : cultivationTiers[index]).id; });
const targetLesson = {step:'lesson-target',event:'lesson-target',hint:'#target-button',title:'Khóa mục tiêu ngoài thực địa',map:forest,
  objective:'Ở gần Tuyết Lang, bấm nút Khóa mục tiêu hoặc nhấn Q để thực sự khóa mục tiêu trước trận đánh.'};
const start = {step:'awakening', title:'Lễ thức tỉnh Linh căn', map:sect, objective:'Gặp Đệ tử dẫn đường ở Sơn Môn.'};
const guidance = {step:'learn-qi', title:'Học Pháp quyết vận công', map:sect,
  objective:'Gặp Giáo tập Nội môn ở quảng trường Thiên Môn Phong để học cách luyện Linh khí thành Tu vi.'};
const retreatEntranceLesson = {step:'lesson-retreat-entrance', event:'lesson-retreat-entrance', title:'Đến Linh Trì', map:sect,
  objective:'Tới cổng Linh Trì ở quảng trường Thiên Môn Phong để chuẩn bị lên Luyện Khí tầng 1.'};
const retreatPracticeLesson = {step:'lesson-retreat-practice', title:'Tiến lên Luyện Khí tầng 1', map:retreatMapId,
  objective:'Xuống vùng nước Linh Trì, vận công đến 100% Tu vi rồi bấm Tiến tầng.'};
const intro = {step:'intro', title:'Ấn môn vọng lạnh', map:sect, objective:'Hoàn thành thử luyện nhập môn tại Tông Môn.'};
const end = {step:'complete', title:'Đã xong Băng ngược dòng', map:sect, objective:'Đã nhận đầu mối Lệnh bài dưới tuyết. Hoàn thành chặng điều tra đầu tiên.'};
const stageIcons = {
  awakening:'awakening', 'learn-qi':'scroll', 'lesson-retreat-practice':'meditation', intro:'sect', 'sect-drill':'training',
  'snow-patrol':'snow', 'snow-wolf':'wolf', 'snow-ice':'ice', 'sect-compare':'herbs',
  'snow-camp':'snow', 'sect-report':'scroll', 'sect-breath':'meditation',
  'sect-tablet':'scroll'
};
const empty = Object.freeze({flags:Object.freeze([]), work:Object.freeze([])});
const levelOf = ({tier}) => tier === mortalTier ? 0 : Math.min(3, tier.realmId === 'luyen-khi' ? tier.level : 3);

function chapterState(player) {
  return player.journeys?.[chapterOneKey] ?? empty;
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

export function canFinishCultivationTraining(player) {
  const {flags} = chapterState(player);
  if (player.tier === mortalTier) return flags.includes('lesson-wear-forged') && newLessons.every(({event}) => flags.includes(event));
  const required = tasks.find(task => task.tier === player.tier.id);
  return Boolean(required && player.journeys?.[sect]?.sealed && flags.includes(required.event));
}

export function canCultivateTier(player) {
  return Boolean(player.spiritRoots.awakened && player.cultivation.initiation.learned && player.tier.cultivationQi);
}

export function recordInitiationLesson(player, event, choiceId) {
  const view = chapterOneView(player);
  if (view.step !== event || (view.tutorial?.event !== event && event !== targetLesson.event)) return false;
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
  const count = campSpawns.filter(spawn => flags.includes(campFlag(id, spawn))).length;
  const target = campSpawns.length;
  return {id, name, area, count, target, ready:count === target};
}

function currentObjective(player, {event, objective}) {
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
  const active = awakened && Boolean(journey?.sealed);
  const forgeItem = trainingForgeItem(player);
  const woreTrainingArmor = state.flags.includes('lesson-wear-forged');
  const completed = task => {
    if (task.event === 'lesson-craft') return woreTrainingArmor || Boolean(forgeItem);
    if (task.event === 'lesson-smith-supplies' && forgeItem) return true;
    // An existing armor completion already implies the preceding combat and forge lessons.
    if (woreTrainingArmor && !newLessons.includes(task) && (initiationLessons.includes(task) || forgeLessons.includes(task))) return true;
    return state.flags.includes(task.event);
  };
  const mortal = player.tier === mortalTier;
  const lesson = mortal && [...initiationLessons, ...forgeLessons].find(stage => !completed(stage));
  const retreatLesson = mortal && (completed(retreatEntranceLesson) ? retreatPracticeLesson : retreatEntranceLesson);
  const tutorial = !awakened ? start : !initiation.learned ? guidance :
    mortal ? lesson || retreatLesson : !active ? intro : undefined;
  const tierIndex = player.tier === mortalTier ? -1 : cultivationTiers.indexOf(player.tier);
  // Old saves may already be several tiers ahead. Recover missing story objectives in order.
  const storyTask = tasks.find((entry,index) => index <= tierIndex && !completed(entry));
  const mustLock = storyTask?.step === 'snow-wolf' && !completed(targetLesson);
  const t = player.tier === foundationTier ? end : {
    step:'cultivate-tier', title:'Tĩnh tu và tiến cảnh', map:sect,
    objective:`Vận công đến 100% Tu vi rồi tiến cảnh từ ${player.tier.label}.`
  };
  const task = tutorial || (mustLock ? targetLesson : storyTask) || t;
  const availableWork = active ? Object.keys(jobs).filter(id => {
    const job = jobs[id];
    if (level < job.min || state.work.includes(`${id}/${level}`)) return false;
    return !job.once || !state.work.some(key => key.startsWith(`${id}/`));
  }) : [];
  const acceptedWork = availableWork.filter(id => state.work.includes(acceptedKey(`${id}/${level}`)));
  const objective = task === start && journey?.shownStone ? 'Đến Đá Thử Linh ở quảng trường Thiên Môn Phong. Chạm vào đá để thức tỉnh Linh Căn.' : currentObjective(player, task);
  const view = {step:task.step, title:task.title, objective, targetMap:task.map, page:task.page, hint:task.hint, atYard:task.atYard, forgeItem, reward:rewards[task.event], active, tutorial, availableWork, acceptedWork,
    work:availableWork.map(id => ({id,...jobs[id],objective:currentObjective(player, {event:id,objective:jobs[id].objective}),
      accepted:acceptedWork.includes(id),reward:workReward(level)}))
  };
  if (!journal) return view;
  const stages = [start, guidance, ...initiationLessons, ...forgeLessons, retreatEntranceLesson, retreatPracticeLesson, intro, tasks[0], tasks[1], targetLesson, ...tasks.slice(2), ...(task===t && t!==end ? [t] : [])].map(stage => ({id:stage.step,map:stage.map,title:stage.title,
    objective:stage === task ? objective : stage.objective,icon:stageIcons[stage.step],reward:rewards[stage.event],
    done:stage === start ? awakened : stage === guidance ? initiation.learned :
      stage === retreatEntranceLesson ? !mortal || completed(stage) : stage === retreatPracticeLesson ? !mortal : stage === intro ? active :
      stage === targetLesson ? completed(stage) || state.flags.includes('wolf') : completed(stage), current:stage === task}));
  const completedWork = state.work.filter(key => !key.startsWith('accepted/')).map(key => {
    const [id,rank] = key.split('/');
    return {id,...jobs[id],level:Number(rank)};
  });
  return {...view, stages, completedWork};
}

export function recordChapterCampDefeat(player, id, spawnId) {
  if (!campIds.includes(id) || !campSpawns.includes(String(spawnId))) return false;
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
  state.work.push(acceptedKey(`${id}/${levelOf(player)}`));
  return {changed:true, message:`Đã nhận ${jobs[id].title}.`};
}

export function recordChapterOne(player, event) {
  const view = chapterOneView(player);
  if (!view.active || typeof event !== 'string') return {changed:false};
  const task = tasks.find(task => task.step === view.step && task.event === event);
  const job = view.availableWork.includes(event) ? jobs[event] : undefined;
  if (!task && !job) return {changed:false};
  const camp = chapterCampProgress(player, event);
  if (camp && !camp.ready) {
    return {changed:false, message:`Cần hạ đủ ${camp.name} trước khi kiểm tra dấu vết (${camp.count}/${camp.target}).`};
  }
  const journeys = player.journeys ??= {};
  const state = journeys[chapterOneKey] ??= restoreChapterOne();
  if (task) {
    state.flags.push(event);
    if (event === 'pill') player.cultivation.breakthroughPills++;
  }
  else {
    const key = `${event}/${levelOf(player)}`;
    state.work = state.work.filter(entry => entry !== acceptedKey(key));
    state.work.push(key);
  }
  const amount = task ? rewards[event] : workReward(levelOf(player));
  const earned = grantSpiritStones(player, amount) ? amount : 0;
  const message = task?.done ?? `Đã hoàn thành ${job.title}.`;
  return {changed:true, message:earned ? `${message} Nhận ${earned} Linh thạch.` : message};
}
