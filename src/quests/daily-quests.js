// Nhật Vụ Tông Môn: bảng 7 việc mỗi ngày, cộng Cống hiến để mở 5 mốc thưởng, và Điểm danh tháng.
// Phần này thuần logic, dùng chung cho máy chủ (tạo bảng, tính tiến độ, phát thưởng) và trình duyệt (vẽ bảng).
import {mortalTier} from '../characters/cultivation-tiers.js';
import {huntSpecies} from '../maps/regional-hunts.js';
import {harvestSites} from '../maps/harvest-sites.js';
import {featureUnlocked} from './chapter-one.js';
import {towerUnlocked} from '../tower/progress.js';

const hourMs = 3_600_000;
export const dailyOffsetMs = 7 * hourMs;
// Ngày và tháng theo giờ Việt Nam, giống lượt bí cảnh và giới hạn thưởng.
export const dailyDay = now => new Date(now + dailyOffsetMs).toISOString().slice(0, 10);
export const dailyMonth = now => dailyDay(now).slice(0, 7);
export const dayOfMonth = day => Number(day.slice(8, 10));
export function daysInMonth(month) {
  const [year, index] = month.split('-').map(Number);
  return new Date(Date.UTC(year, index, 0)).getUTCDate();
}
export function previousDay(day) {
  return new Date(Date.parse(day + 'T00:00:00Z') - 86_400_000).toISOString().slice(0, 10);
}
// Thời điểm 00:00 giờ Việt Nam kế tiếp, để đếm ngược trên bảng.
export function nextReset(now) {
  const day = dailyDay(now);
  return Date.parse(day + 'T00:00:00Z') + 86_400_000 - dailyOffsetMs;
}

export const dailyMaxPoints = 100;
export const dailyMilestones = Object.freeze([20, 40, 60, 80, 100]);
export const rerollCosts = Object.freeze([0, 5, 10]);

// Bậc theo cảnh giới: I là Luyện Khí 1–3, II là 4–6, III là Luyện Khí 7 trở lên, Viên Mãn và Trúc Cơ.
export function dailyBand(player) {
  const tier = player?.tier;
  if (!tier || tier === mortalTier) return 0;
  if (tier.realmId !== 'luyen-khi') return 3;
  return tier.level <= 3 ? 1 : tier.level <= 6 ? 2 : 3;
}
export const bandNames = Object.freeze({1:'Bậc I · Sơ kỳ', 2:'Bậc II · Trung kỳ', 3:'Bậc III · Hậu kỳ'});

// Mở cùng bước chính tuyến "Săn quái và phần thưởng". Hồ sơ cũ mở khi đã vào Luyện Khí.
export function dailyUnlocked(player) {
  return dailyBand(player) > 0 && featureUnlocked(player, 'daily');
}

const gift = (id, name, count) => Object.freeze({id, name, count});
const stones = count => gift('linh-thach', 'Linh Thạch', count);
const herb = count => gift('alchemy:herb', 'Linh thảo', count);
const core = count => gift('alchemy:core', 'Yêu Đan Tuyết Lang', count);
const frost = count => gift('alchemy:frost', 'Hàn Tinh Luyện Đan', count);
const metal = count => gift('linh-thiet', 'Linh Thiết', count);
const feed = count => gift('thuc-an-linh-thu', 'Thức Ăn Linh Thú', count);
const ward = count => gift('phu-ho-ren', 'Phù Hộ Rèn', count);
const marrow = count => gift('cuc-linh-tuy', 'Cực Linh Tủy', count);
const fragment = count => gift('root-fragment', 'Mảnh Linh căn', count);

// Thưởng theo mốc Cống hiến, theo bậc I/II/III. Tổng 37/62/106 Linh thạch một ngày.
const milestoneGifts = {
  20: band => [stones([4, 7, 12][band - 1]), herb([2, 2, 3][band - 1])],
  40: band => [stones([6, 10, 16][band - 1]), band === 1 ? core(1) : frost(1)],
  60: band => [stones([7, 12, 20][band - 1]), metal([2, 3, 4][band - 1])],
  80: band => [stones([8, 13, 22][band - 1]), feed([1, 2, 2][band - 1])],
  100: band => [stones([12, 20, 36][band - 1]), ward(1), ...(band >= 2 ? [core(1)] : []), ...(band === 3 ? [frost(1)] : [])]
};
export const milestoneRewards = (band, points) => milestoneGifts[points]?.(band) ?? [];

// Điểm danh tháng: tính theo số lần đã điểm danh trong tháng, không cần liên tục.
export function checkinReward(count) {
  if (count === 7) return [stones(10), core(1)];
  if (count === 14) return [stones(15), fragment(1)];
  if (count === 21) return [stones(20), ward(1), frost(1)];
  if (count === 28) return [stones(30), fragment(1), marrow(1)];
  if (count > 28) return [stones(5)];
  return [[stones(3)], [herb(2)], [metal(1)], [feed(1)]][(count - 1) % 4];
}
export const checkinMilestones = Object.freeze([7, 14, 21, 28]);

// ---- Kho việc ----
const mapNames = {
  'tong-mon':'Tông Môn', 'tieu-vu':'Linh Trì', 'khe-truc':'Khê Trúc', 'rung-tuyet':'Rừng Tuyết', 'lien-vu':'Liên Vụ Đàm',
  'sa-mac':'Xích Phong Sa Mạc', 'dung-nham':'Dung Nham', 'vong-trieu':'Trấn Vọng Triều', 'dong-bang-mach':'Động Băng Mạch',
  'bac-minh':'Biển Bắc Minh'
};
export const dailyMapName = id => mapNames[id] ?? id;

// Bãi săn thường theo bậc. Mỗi bậc có ít nhất hai vùng để hai việc săn luôn ở hai nơi khác nhau.
const patrols = {
  1: {'khe-truc':['truc-nha-thu', 'truc-nha-pha-gio'], 'rung-tuyet':['han-nha-thu', 'tuyet-dinh-trung', 'suong-bi-tru']},
  2: {'lien-vu':['thuy-tuc-oa', 'vu-lan-ngu'], 'sa-mac':['phong-nha-tru', 'sa-giap-hat']},
  3: {'dung-nham':['hoa-nham-tich', 'xich-giap-trung'], 'vong-trieu':['hai-giap-trung']}
};
const elites = {1:['truc-nha-tran-gio', 'tuyet-dinh-tinh-anh'], 2:['lien-dam-yeu-ngu', 'sa-giap-thu-linh'], 3:['dung-nham-hoa-tich']};
const patrolCount = {1:8, 2:6, 3:5};
const harvestByBand = {1:['tung-moc', 'truc-bi', 'linh-lo'], 2:['thanh-lien', 'vu-lan', 'sa-thiet'], 3:['hoa-tinh', 'hang-hai-diem', 'sa-thiet']};
const practiceMinutes = {1:5, 2:8, 3:10};
const towerFloor = {1:4, 2:6, 3:8};
const turnIns = {
  1:[{id:'hide', name:'Da Tuyết Lang', count:4}, {id:'frost', name:'Hàn tinh', count:3}],
  2:[{id:'vu-lan', name:'Vụ Lân', count:3}, {id:'sa-thiet', name:'Sa Thiết', count:4}],
  3:[{id:'hoa-tinh', name:'Hỏa Tinh', count:3}, {id:'lam-trieu-sa', name:'Lam Triều Sa', count:3}]
};

export const dailySlots = Object.freeze([
  {id:'tinh-tu', name:'Tĩnh tu buổi sớm', points:10},
  {id:'thu-hai', name:'Thu hái nguyên liệu', points:10},
  {id:'lo', name:'Lò đan và lò rèn', points:10},
  {id:'tuan-tra', name:'Tuần tra bãi săn', points:15},
  {id:'vung-xa', name:'Diệt hại vùng xa', points:15},
  {id:'tong-mon', name:'Việc Tông Môn', points:15},
  {id:'thu-thach', name:'Thử thách Trưởng lão', points:25}
]);
const slotById = new Map(dailySlots.map(slot => [slot.id, slot]));

const huntQuest = (slot, species, goal) => {
  const camp = huntSpecies.get(species);
  return {slot, key:'hunt:' + species, kind:'hunt', targets:[species], goal, map:camp.area,
    text:`Hạ ${goal} ${camp.name} ở ${dailyMapName(camp.area)}.`};
};

// Các phương án cho từng ô. `need` là tính năng phải mở; phương án thiếu điều kiện bị bỏ qua.
function slotOptions(slot, band, player) {
  const open = feature => feature === 'tower' ? towerUnlocked(player) : featureUnlocked(player, feature);
  if (slot === 'tinh-tu') {
    const minutes = practiceMinutes[band];
    return [{slot, key:'practice', kind:'practice', goal:minutes * 60, unit:'seconds', map:'tieu-vu',
      text:`Vận công tích lũy ${minutes} phút (Linh Trì hay bất cứ đâu ngoài giao tranh).`}];
  }
  if (slot === 'thu-hai') {
    const sites = harvestByBand[band];
    const names = sites.map(id => harvestSites.find(site => site.id === id)).filter(Boolean);
    return [
      {slot, key:'harvest', kind:'harvest', targets:sites, goal:3, map:names[0]?.map,
        text:`Thu thập 3 lần tại ${names.map(site => `${site.name} (${dailyMapName(site.map)})`).join(', ')}.`},
      {slot, key:'herb', kind:'herb', goal:3, map:'tong-mon', text:'Hái 3 Linh thảo ở luống thuốc Linh Dược Các, Tông Môn.'}
    ];
  }
  if (slot === 'lo') {
    const options = [
      {slot, key:'brew', kind:'brew', goal:1, map:'tong-mon', text:'Luyện 1 vật phẩm dã ngoại (tán, đan, phù) ở mục Vật tư.'},
      {slot, key:'pill', kind:'pill', goal:1, map:'tong-mon', text:'Luyện 1 viên đan tu luyện bất kỳ ở Đan Phòng.'}
    ];
    if (band >= 2) options.push({slot, key:'smith', kind:'smith', goal:1, map:'tong-mon', text:'Rèn 1 vật tư rèn (Tôi Thạch, Phôi Tái Rèn...) ở mục Vật tư rèn.'});
    for (const item of turnIns[band]) {
      options.push({slot, key:'turn-in:' + item.id, kind:'turn-in', goal:1, points:15, items:[item], turnIn:true,
        text:`Nộp ${item.count} ${item.name} cho Chấp sự Nhật Vụ (bấm Nộp ngay trên bảng).`});
    }
    return options;
  }
  if (slot === 'tong-mon') {
    const options = [{slot, key:'wolf', kind:'wolf', goal:1, map:'rung-tuyet', text:'Kết liễu 1 Tuyết Lang ở Rừng Tuyết (chỉ người ra đòn cuối được tính).'}];
    if (open('tower')) options.push({slot, key:'tower', kind:'tower', goal:1, map:'tong-mon', text:'Vượt 1 tầng Thông Thiên Tháp bất kỳ.'});
    if (open('dungeons')) options.push({slot, key:'ice-bat', kind:'ice-bat', goal:3, map:'dong-bang-mach', text:'Hạ 3 Hàn Dực Băng Bức trong Động Băng Mạch.'});
    if (open('world-boss') && band >= 2) options.push({slot, key:'kun-boss', kind:'kun-boss', goal:1, map:'bac-minh',
      text:'Gây đủ 160 sát thương lên Côn Tổ Bắc Minh trong một trận.'});
    return options;
  }
  if (slot === 'thu-thach') {
    const options = elites[band].map(species => huntQuest(slot, species, band === 1 ? 2 : 1));
    if (open('dungeons')) options.push({slot, key:'ice-clear', kind:'ice-clear', goal:1, map:'dong-bang-mach',
      text:'Vượt Động Băng Mạch và hạ Hàn Băng Huyền Thú.'});
    if (open('tower')) options.push({slot, key:'tower-floor', kind:'tower', minFloor:towerFloor[band], goal:1, map:'tong-mon',
      text:`Vượt tầng ${towerFloor[band]} trở lên của Thông Thiên Tháp.`});
    if (band <= 2) options.push({slot, key:'wolf-3', kind:'wolf', goal:3, map:'rung-tuyet', text:'Kết liễu 3 Tuyết Lang ở Rừng Tuyết.'});
    return options;
  }
  return [];
}

function huntOptions(slot, band, exceptMap) {
  const count = slot === 'tuan-tra' ? patrolCount[band] : Math.max(4, patrolCount[band] - 2);
  return Object.entries(patrols[band]).filter(([map]) => map !== exceptMap)
    .flatMap(([, list]) => list.map(species => huntQuest(slot, species, count)));
}

// Số ngẫu nhiên có hạt giống: cùng tài khoản và cùng ngày luôn ra cùng một bảng.
function seeded(text) {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index++) hash = Math.imul(hash ^ text.charCodeAt(index), 16777619);
  return () => {
    hash = hash + 0x6d2b79f5 | 0;
    let value = Math.imul(hash ^ hash >>> 15, 1 | hash);
    value = value + Math.imul(value ^ value >>> 7, 61 | value) ^ value;
    return ((value ^ value >>> 14) >>> 0) / 4294967296;
  };
}

function finish(option) {
  const slot = slotById.get(option.slot);
  return {...option, name:slot.name, points:option.points ?? slot.points};
}

// Chọn phương án cho một ô, tránh việc hôm qua ở cùng ô và tôn trọng ràng buộc giữa các ô.
function choose(options, random, avoid = []) {
  const fresh = options.filter(option => !avoid.includes(option.key));
  const pool = fresh.length ? fresh : options;
  return pool[Math.floor(random() * pool.length)];
}

export function createDailyBoard(player, {accountId, day, yesterday}) {
  const band = dailyBand(player);
  const random = seeded(`${accountId}:${day}`);
  const before = new Map((yesterday?.quests ?? []).map(quest => [quest.slot, quest]));
  const quests = [];
  for (const {id} of dailySlots) {
    const avoid = [before.get(id)?.key].filter(Boolean);
    let options;
    if (id === 'tuan-tra') options = huntOptions(id, band);
    else if (id === 'vung-xa') options = huntOptions(id, band, quests.find(quest => quest.slot === 'tuan-tra')?.map);
    else options = slotOptions(id, band, player);
    // Không nộp vật phẩm hai ngày liền.
    if (id === 'lo' && before.get(id)?.turnIn) options = options.filter(option => !option.turnIn);
    quests.push(finish(choose(options, random, avoid)));
  }
  return {day, band, quests, claimed:[], rerolls:0};
}

// Đổi một việc: chỉ khi việc đó chưa có tiến độ. Lần đầu miễn phí, sau đó tốn Linh thạch.
export function rerollQuest(board, slot, player, progress, seed) {
  const index = board.quests.findIndex(quest => quest.slot === slot);
  if (index < 0) return {error:'Không có việc này trên bảng.'};
  if (board.rerolls >= rerollCosts.length) return {error:'Hôm nay đã hết lượt đổi việc.'};
  if (progress[index] > 0) return {error:'Việc đã có tiến độ thì không đổi được.'};
  const current = board.quests[index];
  let options;
  if (slot === 'tuan-tra') options = huntOptions(slot, board.band, board.quests.find(quest => quest.slot === 'vung-xa')?.map);
  else if (slot === 'vung-xa') options = huntOptions(slot, board.band, board.quests.find(quest => quest.slot === 'tuan-tra')?.map);
  else options = slotOptions(slot, board.band, player);
  options = options.filter(option => option.key !== current.key);
  if (!options.length) return {error:'Ô này chưa có việc khác để đổi.'};
  const random = seeded(`${seed}:${board.day}:${slot}:${board.rerolls}`);
  const quests = board.quests.slice();
  quests[index] = finish(options[Math.floor(random() * options.length)]);
  return {board:{...board, quests, rerolls:board.rerolls + 1}, cost:rerollCosts[board.rerolls]};
}

// Một sự kiện máy chủ đã xác nhận có tính cho việc này không.
export function eventMatches(quest, event) {
  if (quest.kind !== event.kind) return false;
  if (quest.kind === 'turn-in') return event.target === quest.key;
  if (quest.targets && !quest.targets.includes(event.target)) return false;
  if (quest.minFloor && !(Number(event.target) >= quest.minFloor)) return false;
  return true;
}

export function boardProgress(board, events) {
  return board.quests.map(quest => Math.min(quest.goal,
    events.reduce((sum, event) => sum + (eventMatches(quest, event) ? Number(event.amount) || 0 : 0), 0)));
}

export function boardPoints(board, progress) {
  const total = board.quests.reduce((sum, quest, index) => sum + (progress[index] >= quest.goal ? quest.points : 0), 0);
  return Math.min(dailyMaxPoints, total);
}

// Sự kiện tiến độ đến từ nguồn thưởng (săn quái, dơi, boss, sói) đã được máy chủ ghi nhận.
export function lootDailyEvent(source) {
  const camp = huntSpecies.get(source);
  if (camp) return {kind:'hunt', target:source};
  if (source === 'tuyet-lang') return {kind:'wolf'};
  if (source === 'ice-bat') return {kind:'ice-bat'};
  if (source === 'ice-boss') return {kind:'ice-clear'};
  if (source === 'kun-boss') return {kind:'kun-boss'};
}
