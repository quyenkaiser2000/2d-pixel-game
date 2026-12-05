import { advanceCultivation } from '../characters/cultivation.js';

export const chapterOneKey = 'chuong-1';
const sect = 'tong-mon';
const forest = 'rung-tuyet';
const costs = [44, 62, 84];
const rewards = {drill:9, bridge:5, wolf:8, ice:6, compare:6, camp:7, report:9, breath:8, tablet:0};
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
  'han-nha-thu': {name:'Hàn Nha Thử', event:'bridge', step:'snow-patrol', area:'gần mốc tuần'},
  'tuyet-dinh-trung': {name:'Tuyết Đinh Trùng', event:'snow-tracks', area:'quanh vết rạn ven hồ'},
  'suong-bi-tru': {name:'Sương Bì Trư', event:'camp', step:'snow-camp', area:'quanh trạm tuần'}
};
const campIds = Object.keys(camps);
const campSpawns = ['1', '2', '3'];
const campFlag = (id, spawn) => `camp/${id}/${spawn}`;
const campByEvent = new Map(campIds.map(id => [camps[id].event, id]));
const validFlags = [...Object.keys(rewards), ...campIds.flatMap(id => campSpawns.map(spawn => campFlag(id, spawn)))];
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
    essence:Number.isSafeInteger(saved?.essence) ? Math.max(0, Math.min(costs.at(-1), saved.essence)) : 0,
    work:recognized(saved?.work, validWorkRecords)
  };
}

const tasks = [
  {step:'sect-drill', event:'drill', title:'Gõ cọc theo hồi chuông', map:sect,
    objective:'Gặp Hộ pháp Trấn Uyên để nghiệm bài kiếm khí.',
    done:'Yến Thạch xác nhận bài ba cọc và ba trụ. Bạn có thể gom linh khí để vận công lên tầng 2.'},
  {step:'cultivate-2', tier:2, title:'Vận công lên tầng 2', map:sect,
    objective:'Gom linh khí rồi gặp Hộ pháp Trấn Uyên để vận công lên tầng 2.'},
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
    done:'Các thớ băng quay về đầu nguồn. Lục Uyển đã ghi nhận mẫu và cho bạn vận công lên tầng 3 khi đủ linh khí.'},
  {step:'cultivate-3', tier:3, title:'Vận công lên tầng 3', map:sect,
    objective:'Gom linh khí rồi gặp Dược sư ở Linh Dược Các để vận công lên tầng 3.'},
  {step:'snow-camp', event:'camp', title:'Trạm tuần tắt lửa', map:forest,
    objective:'Tìm dấu Mạc Tầm ở trạm tuần Rừng Tuyết.',
    done:'Sau bảng tiếp tế có dấu khuyết do Mạc Tầm để lại. Hãy đem dấu khắc và ghi chép về Thiên Môn Điện.'},
  {step:'sect-report', event:'report', title:'Băng ngược dòng', map:sect,
    objective:'Báo cáo Băng ngược dòng với Trưởng lão tại Thiên Môn Điện.',
    done:'Từ Chiếu đã nhận báo cáo. Mạc Tầm từng xin tìm nửa lệnh bài. Gặp Yến Thạch để chuẩn bị qua đoạn mạch lạnh.'},
  {step:'sect-breath', event:'breath', title:'Một vòng qua mạch tuyết', map:sect,
    objective:'Về Trấn Uyên gặp Hộ pháp Yến Thạch để hoàn tất bài điều tức.',
    done:'Đã qua bài điều tức. Khi đủ linh khí, vận công lên tầng 4 rồi tới Tàng Vân Các.'},
  {step:'cultivate-4', tier:4, title:'Vận công lên tầng 4', map:sect,
    objective:'Đủ linh khí và gặp Hộ pháp Trấn Uyên để vận công lên tầng 4.'},
  {step:'sect-tablet', event:'tablet', title:'Lệnh bài dưới tuyết', map:sect,
    objective:'Đã mở Trung kỳ. Gặp Thủ các Kỷ Tàng ở Tàng Vân Các để nhận đầu mối.',
    done:'Kỷ Tàng chỉ nét khuyết trong sổ đội tuần. Đã nhận đầu mối Lệnh bài dưới tuyết.'}
];
const start = {step:'awakening', title:'Lễ thức tỉnh Linh căn', map:sect, objective:'Gặp đệ tử dẫn đường để thức tỉnh linh căn.'};
const intro = {step:'intro', title:'Ấn môn vọng lạnh', map:sect, objective:'Hoàn thành thử luyện nhập môn tại Tông Môn.'};
const end = {step:'complete', title:'Đã xong Băng ngược dòng', map:sect, objective:'Đã nhận đầu mối Lệnh bài dưới tuyết. Hoàn thành chặng Sơ kỳ.'};
const stageIcons = {
  awakening:'awakening', intro:'sect', 'sect-drill':'training', 'cultivate-2':'meditation',
  'snow-patrol':'snow', 'snow-wolf':'wolf', 'snow-ice':'ice', 'sect-compare':'herbs',
  'cultivate-3':'herbs', 'snow-camp':'snow', 'sect-report':'scroll', 'sect-breath':'meditation',
  'cultivate-4':'meditation', 'sect-tablet':'scroll'
};
const empty = Object.freeze({flags:Object.freeze([]), essence:0, work:Object.freeze([])});
const levelOf = player => player.tier.realmId === 'luyen-khi' ? player.tier.level : 11;

function chapterState(player) {
  return player.journeys?.[chapterOneKey] ?? empty;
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
  const active = awakened && Boolean(player.journeys?.[sect]?.sealed);
  const completed = task => task.event ? state.flags.includes(task.event) : level >= task.tier;
  const task = !awakened ? start : !active ? intro : tasks.find(task => !completed(task)) ?? end;
  const cost = costs[level - 1] ?? 0;
  const essence = Math.min(cost, state.essence);
  const canCultivate = Boolean(task.tier && level === task.tier - 1 && essence >= cost);
  const availableWork = active && cost ? Object.keys(jobs).filter(id => {
    const job = jobs[id];
    if (level < job.min || state.work.includes(`${id}/${level}`)) return false;
    return !job.once || !state.work.some(key => key.startsWith(`${id}/`));
  }) : [];
  const acceptedWork = availableWork.filter(id => state.work.includes(acceptedKey(`${id}/${level}`)));
  const hint = task.tier ? (canCultivate ? 'Đủ linh khí. Có thể vận công tại điểm được chỉ dẫn.' :
    `Linh khí ${essence}/${cost}. Làm thêm nhiệm vụ phụ trong nhật ký.`) : '';
  const objective = currentObjective(player, task);
  const view = {step:task.step, title:task.title, objective, hint, targetMap:task.map,
    active, essence, cost, canCultivate, availableWork, acceptedWork,
    work:availableWork.map(id => ({id,...jobs[id],objective:currentObjective(player, {event:id,objective:jobs[id].objective}),
      accepted:acceptedWork.includes(id),reward:workReward(level)}))
  };
  if (!journal) return view;
  const stages = [start, intro, ...tasks].map(stage => ({id:stage.step,map:stage.map,title:stage.title,
    objective:stage === task ? objective : stage.objective,icon:stageIcons[stage.step],
    done:stage === start ? awakened : stage === intro ? active : completed(stage), current:stage === task}));
  const completedWork = state.work.filter(key => !key.startsWith('accepted/')).map(key => {
    const [id,rank] = key.split('/');
    return {id,...jobs[id],level:Number(rank)};
  });
  return {...view, stages, completedWork};
}

export function recordChapterCampDefeat(player, id, spawnId) {
  if (!campIds.includes(id) || !campSpawns.includes(String(spawnId))) return false;
  const {step, event} = camps[id];
  const view = chapterOneView(player);
  if (!view.active || (step ? view.step !== step : !view.availableWork.includes(event))) return false;
  const state = player.journeys[chapterOneKey] ??= restoreChapterOne();
  const flag = campFlag(id, String(spawnId));
  if (state.flags.includes(flag)) return false;
  state.flags.push(flag);
  return true;
}

function addEssence(player, state, amount) {
  const cost = costs[levelOf(player) - 1];
  if (!amount || !cost) return 0;
  const before = Math.min(state.essence, cost);
  state.essence = Math.min(cost, before + amount);
  player.cultivation.progress = Math.max(player.cultivation.progress, state.essence / cost);
  return state.essence - before;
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
  if (task) state.flags.push(event);
  else {
    const key = `${event}/${levelOf(player)}`;
    state.work = state.work.filter(entry => entry !== acceptedKey(key));
    state.work.push(key);
  }
  const earned = addEssence(player, state, task ? rewards[event] : workReward(levelOf(player)));
  const message = task?.done ?? `Đã hoàn thành ${job.title}.`;
  return {changed:true, message:earned ? `${message} Nhận ${earned} linh khí.` : message};
}

export function cultivateChapterOne(hero) {
  const {player} = hero;
  const view = chapterOneView(player);
  if (!view.canCultivate) return {changed:false, message:view.hint || 'Hiện chưa mở bài vận công của chặng này.'};
  player.cultivation.progress = 1;
  if (advanceCultivation(hero) !== 'advanced') return {changed:false, message:'Hiện chưa thể tiến tầng.'};
  player.journeys[chapterOneKey].essence = 0;
  return {changed:true, message:`Vận công hoàn tất. Đạt ${player.tier.label}.`};
}
