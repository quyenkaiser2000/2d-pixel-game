import {formulas,restoreOrders,recordOrder} from './alchemy-orders.js';
import {arts,schools,artLimit,studyProfile,restoreStudy,studyEffects,finalGrades} from './alchemy-arts.js';
import {realmAllows, realmLevel} from './realm.js';
import {mortalTier, perfectedTier, falseCoreTier, cultivationTiers} from './cultivation-tiers.js';

export const foundationPillId = 'truc-co';
// Giữ nguyên Tu vi nếu đột phá Trúc Cơ thất bại.
export const protectionPillId = 'ho-mach';

// Kho Đan Phòng. Thêm loại mới chỉ cần thêm khóa ở đây: bản lưu cũ thiếu khóa được tính là 0.
export const alchemyMaterials = {
  herb: 'Linh thảo', core: 'Yêu đan Tuyết Lang', frost: 'Hàn Tinh Dược',
  'tuyet-lien': 'Tuyết Liên Tử', 'bang-tam': 'Băng Tàm Dịch', 'tru-dam': 'Trư Vương Đởm',
  'loi-tuy': 'Lôi Tủy', 'tinh-kim': 'Canh Kim Tinh', 'tinh-moc': 'Ất Mộc Tinh', 'tinh-thuy': 'Quý Thủy Tinh',
  'tinh-hoa': 'Bính Hỏa Tinh', 'tinh-tho': 'Mậu Thổ Tinh'
};
export const alchemyMaterialSources = {
  herb: 'Linh Dược Các · Tông Môn, Dược Cốc · Động Băng Mạch',
  core: 'Tuyết Lang · Rừng Tuyết',
  frost: 'Băng Tàm, Tuyết Đinh Tinh Anh · Động Băng Mạch',
  'tuyet-lien': 'Bạch Vĩ Thử · Hang Thử Sương, Rừng Tuyết',
  'bang-tam': 'Băng Tàm · Bãi Kén Băng, Rừng Tuyết',
  'tru-dam': 'Hàn Sơn Trư Vương · Hang Trư Vương, Rừng Tuyết',
  'loi-tuy': 'Cửu Thiên Lôi Long · Thiên Lôi Cổ Điện, khi đã Trúc Cơ',
  'tinh-kim': 'Vạn Kiếm Khôi · Kiếm Trủng, khi đã Trúc Cơ',
  'tinh-moc': 'Vạn Niên Thụ Yêu · Vạn Mộc Bí Cảnh, khi đã Trúc Cơ',
  'tinh-thuy': 'Hàn Băng Huyền Thú · Động Băng Mạch, khi đã Trúc Cơ',
  'tinh-hoa': 'Xích Diễm Ma Viên · Xích Diễm Địa Cung, khi đã Trúc Cơ',
  'tinh-tho': 'Hậu Thổ Thạch Quân · Xích Phong Sa Mạc, khi đã Trúc Cơ'
};
export const elementCores = Object.freeze({kim:'tinh-kim', moc:'tinh-moc', thuy:'tinh-thuy', hoa:'tinh-hoa', tho:'tinh-tho'});

// chance: tỷ lệ thành công gốc của Đan Đồng chưa luyện lần nào. xp: kinh nghiệm Luyện Đan Sư khi luyện thành.
// effect: hiệu ứng kèm theo phẩm chất viên đan (Hạ phẩm không có hiệu ứng kèm).
export const pillRecipes = [
  {id:'nhap-mon', name:'Nhập Môn Đan', costs:{herb:1}, chance:1, xp:2, tutorial:true},
  {id:'so-ky', name:'Luyện Khí Đan · Sơ kỳ', costs:{herb:3, core:1, 'tuyet-lien':1}, chance:.78, xp:6, effect:'surplus'},
  {id:'trung-ky', name:'Luyện Khí Đan · Trung kỳ', costs:{herb:4, core:2, frost:1, 'bang-tam':2}, chance:.68, xp:10, effect:'surplus'},
  {id:'hau-ky', name:'Luyện Khí Đan · Hậu kỳ', costs:{herb:6, core:3, frost:2, 'bang-tam':2, 'tru-dam':1}, chance:.58, xp:15, effect:'surplus'},
  {id:'ho-mach', name:'Hộ Mạch Đan', costs:{herb:5, core:2, frost:3, 'tuyet-lien':2}, chance:.6, xp:14, effect:'guard'},
  {id:'truc-co', name:'Trúc Cơ Đan', costs:{herb:8, core:4, frost:3, 'tuyet-lien':2, 'tru-dam':2}, chance:.5, xp:24, effect:'foundation'},
  // Tiến tầng Trúc Cơ. realm: chỉ luyện được khi đã Trúc Cơ.
  {id:'ngung-nguyen-so', name:'Ngưng Nguyên Đan · Sơ kỳ', costs:{herb:8, core:4, 'loi-tuy':1}, chance:.6, xp:26, effect:'layer', realm:11},
  {id:'ngung-nguyen-trung', name:'Ngưng Nguyên Đan · Trung kỳ', costs:{herb:10, frost:4, 'tru-dam':2, 'loi-tuy':2}, chance:.55, xp:32, effect:'layer', realm:11},
  {id:'ngung-nguyen-hau', name:'Ngưng Nguyên Đan · Hậu kỳ', costs:{herb:12, 'bang-tam':5, 'tru-dam':3, 'loi-tuy':3}, chance:.5, xp:40, effect:'layer', realm:11},
  {id:'ket-nguyen', name:'Kết Nguyên Đan', costs:{herb:15, core:8, 'tuyet-lien':5, 'loi-tuy':5}, chance:.45, xp:60, effect:'layer', realm:11},
  // Mỗi hành một loại đan riêng để dung hợp vào Đạo Cơ.
  {id:'canh-kim', name:'Canh Kim Đan', costs:{herb:6, core:3, 'tinh-kim':1}, chance:.6, xp:28, effect:'fusion', element:'kim', realm:11},
  {id:'at-moc', name:'Ất Mộc Đan', costs:{herb:9, 'tuyet-lien':2, 'tinh-moc':1}, chance:.6, xp:28, effect:'fusion', element:'moc', realm:11},
  {id:'quy-thuy', name:'Quý Thủy Đan', costs:{herb:6, frost:3, 'tinh-thuy':1}, chance:.6, xp:28, effect:'fusion', element:'thuy', realm:11},
  {id:'binh-hoa', name:'Bính Hỏa Đan', costs:{herb:6, 'tru-dam':1, 'tinh-hoa':1}, chance:.6, xp:28, effect:'fusion', element:'hoa', realm:11},
  {id:'mau-tho', name:'Mậu Thổ Đan', costs:{herb:6, 'bang-tam':2, 'tinh-tho':1}, chance:.6, xp:28, effect:'fusion', element:'tho', realm:11},
  // Đan nhiệm vụ: chỉ luyện khi đang cần, mỗi lần giữ một viên, không bán và không tính vào nghề.
  {id:'giai-han', name:'Giải Hàn Đan', costs:{herb:3, 'bang-tam':2}, chance:.8, xp:8, quest:{after:'token', until:'unseal'},
    description:'Đan nhiệm vụ: ép hàn khí ra khỏi vật bị phong. Đưa cho Thủ các Kỷ Tàng để mở Lệnh Bài Khuyết. Mỗi lần chỉ giữ một viên.'},
  ...formulas
];
export const commonRecipes = pillRecipes.filter(({quest}) => !quest);
// Mã 'chuong-1' là nhật ký chính tuyến. Đọc thẳng cờ vì nhật ký đã dùng lại các hàm của đan phòng.
export function questPillOpen(player, {quest}) {
  const flags = player.journeys?.['chuong-1']?.flags ?? [];
  return flags.includes(quest.after) && !flags.includes(quest.until);
}
const recipe = id => pillRecipes.find(item => item.id === id);
export const getPillRecipe = recipe;

// Phẩm chất viên đan, thấp tới cao. Hạ phẩm là mọi viên cũ và viên không ghi phẩm.
export const pillQualities = Object.freeze([
  {id:'ha', label:'Hạ phẩm'}, {id:'trung', label:'Trung phẩm'}, {id:'thuong', label:'Thượng phẩm'}, {id:'cuc', label:'Cực phẩm'}
]);
const gradedQualities = ['trung', 'thuong', 'cuc'];
export const qualityLabel = id => pillQualities.find(quality => quality.id === id)?.label ?? 'Hạ phẩm';
// Độ mạnh hiệu ứng kèm theo phẩm chất.
export const pillEffects = Object.freeze({
  // Mỗi hiệu ứng tính một lần theo trung bình phẩm chất của các viên đã dùng.
  advance: {ha:0,trung:.05,thuong:.10,cuc:.20},
  surplus: {ha:0, trung:.04, thuong:.08, cuc:.15},
  // Đan ngũ hành phẩm cao cho thanh dung hợp bắt đầu với sẵn một phần.
  fusion: {ha:0, trung:.04, thuong:.08, cuc:.15},
  // Cộng vào tỷ lệ đột phá Trúc Cơ.
  foundation: {ha:0, trung:.03, thuong:.06, cuc:.1},
  // Hộ Mạch Đan đem theo khi đột phá cộng thêm tỷ lệ.
  pool:{ha:90,trung:120,thuong:150,cuc:180},
  focus:{ha:4,trung:6,thuong:8,cuc:10},
  study:{ha:20,trung:30,thuong:40,cuc:50},
  guard: {ha:0, trung:.01, thuong:.02, cuc:.04}
});
export function effectText(kind, quality) {
  // Đan tiến tầng Trúc Cơ dùng cùng mức với đan Luyện Khí.
  if (kind === 'layer') kind = 'surplus';
  const value = pillEffects[kind]?.[quality];
  if (!value) return '';
  if (kind==='pool') return `Linh Trì ×1,5 trong ${value} giây`;
  if (kind==='study') return `Mẻ kế tiếp +${value}% kinh nghiệm nghề`;
  if (kind==='focus') return `Mẻ kế tiếp +${value} điểm % luyện thành`;
  const percent = `${Math.round(value * 100)}%`;
  if (kind === 'surplus') return `Dư lực: tầng mới có sẵn ${percent} Tu vi · +${pillEffects.advance[quality]*100}% tiến tầng`;
  if (kind === 'fusion') return `Thanh dung hợp có sẵn ${percent}`;
  if (kind === 'foundation') return `Tỷ lệ đột phá Trúc Cơ +${percent}`;
  return `Mang theo khi đột phá: tỷ lệ +${percent}`;
}

// Luyện Đan Sư: phẩm cấp theo tổng kinh nghiệm, thành thạo theo số lần luyện từng loại đan.
export const alchemistRanks = Object.freeze([
  {xp:0, label:'Đan Đồng'}, {xp:40, label:'Nhất phẩm Đan Sư'}, {xp:150, label:'Nhị phẩm Đan Sư'},
  {xp:400, label:'Tam phẩm Đan Sư'}, {xp:900, label:'Tứ phẩm Đan Sư'}, {xp:1800, label:'Ngũ phẩm Đan Sư'}
]);
export const masteryLevels = Object.freeze([
  {brews:0, label:'Sơ học'}, {brews:5, label:'Nhập môn'}, {brews:15, label:'Thuần thục'},
  {brews:35, label:'Tinh thông'}, {brews:70, label:'Hóa cảnh'}
]);
// Thất bại: trả lại một nửa mỗi loại nguyên liệu, làm tròn xuống.
export const failureRefund = .5;
// Đan nào cũng có lúc hỏng: tay nghề cao nhất vẫn dừng ở 90%, đan đột phá và đan Trúc Cơ dừng ở 80%.
export const maxSuccessChance = .9;
export const rareSuccessChance = .8;
export const successCap = item => ['foundation', 'layer', 'fusion'].includes(item.effect) ? rareSuccessChance : maxSuccessChance;
export const maxBurstChance = .35;

const quantity = value => Number.isSafeInteger(value) && value >= 0 ? value : 0;
const levelFor = (table, key, value) => table.reduce((level, entry, index) => value >= entry[key] ? index : level, 0);

function restoreMaster(saved) {
  const recipes = Object.fromEntries(pillRecipes.map(({id}) => [id, quantity(saved?.recipes?.[id])]).filter(([, count]) => count > 0));
  const xp=quantity(saved?.xp);
  // Pre-exam saves earned their rank directly from XP. Preserve it until their first new brew.
  if (saved?.grade == null) return {xp,recipes};
  const grade=Math.min(quantity(saved.grade),levelFor(alchemistRanks,'xp',xp));
  const best={};
  for (const {id,tutorial} of pillRecipes) {
    const quality=saved.best?.[id];
    if (!tutorial && recipes[id] && pillQualities.some(q=>q.id===quality)) best[id]=quality;
  }
  return {xp,recipes,grade,best,...restoreStudy(saved,grade)};
}

function restoreGraded(saved) {
  const graded = {};
  for (const {id} of pillRecipes) {
    if (id === 'nhap-mon') continue;
    const counts = Object.fromEntries(gradedQualities.map(quality => [quality, quantity(saved?.[id]?.[quality])]).filter(([, count]) => count > 0));
    if (Object.keys(counts).length) graded[id] = counts;
  }
  return graded;
}

export function restoreAlchemy(saved) {
  const materials = Object.fromEntries(Object.keys(alchemyMaterials).map(id => [id, quantity(saved?.materials?.[id])]));
  const pills = Object.fromEntries(pillRecipes.filter(({id,price,quest}) => id !== foundationPillId && (!(price || quest) || quantity(saved?.pills?.[id]))).map(({id}) => [id, quantity(saved?.pills?.[id])]));
  return {...restoreOrders(saved?.orders),materials, pills, graded:restoreGraded(saved?.graded), master:restoreMaster(saved?.master), ...restoreFurnaces(saved?.furnaces),
    lastHarvest:quantity(saved?.lastHarvest), ...(saved?.introBrewed === true ? {introBrewed:true} : {})};
}

// Hồ sơ dựng tay (bản thử, công cụ admin) có thể chưa có các nhánh mới.
function alchemyOf(player) {
  const alchemy = player.cultivation.initiation.alchemy;
  alchemy.graded ??= {};
  alchemy.master ??= {xp:0, recipes:{}};
  alchemy.master.recipes ??= {};
  for (const id of Object.keys(alchemyMaterials)) alchemy.materials[id] ??= 0;
  return alchemy;
}

export function alchemistProfile(player) {
  const {master} = alchemyOf(player);
  const grade = master.grade ?? levelFor(alchemistRanks, 'xp', master.xp);
  const next = alchemistRanks[grade + 1];
  return {xp:master.xp, grade, label:alchemistRanks[grade].label, next:next?.xp, nextLabel:next?.label};
}

// Distinct formulas successfully brewed by this character, never inventory or purchases.
export const alchemistTrials = [
  null, {types:1,quality:0}, {types:2,quality:0}, {types:2,quality:1},
  {types:3,quality:1}, {types:3,quality:2}
];
const qualityIndex=id=>pillQualities.findIndex(q=>q.id===id);

export function alchemistTrial(player, target=alchemistProfile(player).grade+1) {
  const trial=alchemistTrials[target];
  if (!trial) return null;
  const {master}=alchemyOf(player);
  const passed=commonRecipes.filter(r=>!r.tutorial && !r.price && qualityIndex(master.best?.[r.id])>=trial.quality);
  const rank=alchemistRanks[target];
  return {...trial,...rank,passed,ready:master.xp>=rank.xp && passed.length>=trial.types};
}

export function promoteAlchemist(player,target) {
  const profile=alchemistProfile(player);
  if (!player.cultivation.initiation.learned || profile.grade+1!==target || !alchemistTrial(player)?.ready) return false;
  alchemyOf(player).master.grade=target;
  return alchemistRanks[target].label;
}

export function alchemyStudy(player) {
  return studyProfile(alchemyOf(player).master,alchemistProfile(player).grade);
}

export function learnAlchemy(player,command) {
  if (!player.cultivation.initiation.learned || !command) return false;
  const {levels,points,school,grade}=alchemyStudy(player);
  const master=alchemyOf(player).master;
  const {id,kind,level}=command;
  if (kind==='school') {
    const choice=schools.find(s=>s.id===id);
    if (!choice || grade<3 || school) return false;
    master.grade=grade;
    master.school=id;
    return 'Đã chọn '+choice.name;
  }
  const art=arts.find(a=>a.id===id);
  if (kind!=='art' || !art || !points || level!==(levels[id]??0) || level>=artLimit) return false;
  if (art.parent && (grade<2 || !levels[art.parent])) return false;
  master.grade=grade;
  master.arts={...levels,[id]:level+1};
  return art.name+' · Cấp '+(level+1);
}

export function recipeMastery(player, id) {
  const brews = alchemyOf(player).master.recipes[id] ?? 0;
  const level = levelFor(masteryLevels, 'brews', brews);
  return {brews, best:alchemyOf(player).master.best?.[id], level, label:masteryLevels[level].label, next:masteryLevels[level + 1]?.brews};
}

// The starter pot is a permanent entitlement, including characters ranked before 6.2.
export const furnaces = [
  {id:'bronze',name:'Thanh Đồng Lô',tier:'Phàm',effect:'Luyện thành',base:3},
  {id:'ember',name:'Xích Viêm Lô',tier:'Hoàng',effect:'Bạo đan',base:5,
    craft:{stones:60,core:5,frost:3}},
  {id:'jade',name:'Thanh Ngọc Lô',tier:'Huyền',effect:'Thượng phẩm',base:5,
    craft:{stones:120,'tru-dam':3,frost:8,'bang-tam':5}}
];
export const furnaceLimit=5;

function restoreFurnaces(saved) {
  if (!saved) return {};
  const levels={};
  for (const {id} of furnaces) {
    const n=saved.levels?.[id];
    if (Number.isInteger(n) && n>=0 && n<=furnaceLimit) levels[id]=n;
  }
  const active=furnaces.find(f=>f.id===saved.active && (f.id==='bronze'||Object.hasOwn(levels,f.id)));
  return {furnaces:{levels,active:active?.id ?? null}};
}

export function furnaceInfo(player,id) {
  const spec=furnaces.find(f=>f.id===id);
  if (!spec) return;
  const a=alchemyOf(player), state=a.furnaces;
  const unlocked=alchemistProfile(player).grade>=1;
  const level=state?.levels[id] ?? 0;
  const owned=unlocked && (!spec.craft || Object.hasOwn(state?.levels ?? {},id));
  const active=owned && state?.active===id;
  const next=level+1;
  const cost=!owned ? spec.craft : level<furnaceLimit ?
    {stones:next*15,core:next,frost:Math.ceil(next/2)} : undefined;
  const affordable=!!cost && Object.entries(cost).every(([key,n])=>
    (key==='stones'?player.currency.linhThach:a.materials[key])>=n);
  return {...spec,level,owned,active,unlocked,cost,affordable,bonus:spec.base+level};
}

export function activeFurnace(player) {
  const id=alchemyOf(player).furnaces?.active;
  if (id) {
    const info=furnaceInfo(player,id);
    if (info?.active) return info;
  }
}

// Check the expected level as well as ownership before spending, even on retries.
export function manageFurnace(player,{id,operation,level}={}) {
  const f=furnaceInfo(player,id);
  if (!f?.unlocked || !player.cultivation.initiation.learned || level!==f.level) return false;
  const a=alchemyOf(player);
  const state=a.furnaces ?? {levels:{},active:null};
  if (operation==='equip' && f.owned && !f.active) state.active=id;
  else if (operation==='remove' && f.active) state.active=null;
  else if (operation===(f.owned?'upgrade':'craft') && f.affordable) {
    for (const [key,n] of Object.entries(f.cost)) {
      if (key==='stones') player.currency.linhThach-=n;
      else a.materials[key]-=n;
    }
    state.levels[id]=f.owned ? f.level+1 : 0;
  } else return false;
  a.furnaces=state;
  const label={equip:'Đã trang bị',remove:'Đã tháo',craft:'Đã chế tạo',upgrade:'Đã nâng cấp'}[operation];
  return label+' '+f.name+' +'+(state.levels[id] ?? 0);
}

// Tỷ lệ của lần luyện kế tiếp, để giao diện và máy chủ dùng cùng một công thức.
export function brewOdds(player, id) {
  const item = recipe(id);
  if (!item) return;
  const {grade} = alchemistProfile(player);
  const {level} = recipeMastery(player, id);
  if (item.tutorial) return {success:1, burst:0, grade, mastery:level, quality:{ha:1, trung:0, thuong:0, cuc:0}};
  const furnace=activeFurnace(player);
  const effects={...studyEffects(alchemyStudy(player))};
  const orders=alchemyOf(player).orders;
  if (orders?.buff==='focus') effects.success+=pillEffects.focus[orders.grade];
  if (orders?.buff==='study') effects.xp+=pillEffects.study[orders.grade];
  const bonus=id=>furnace?.id===id ? furnace.bonus/100 : 0;
  const success = Math.min(successCap(item), item.chance + grade * .03 + level * .03 + bonus('bronze') + effects.success/100);
  const burst = item.quest ? 0 : Math.min(maxBurstChance, .04 + grade * .025 + level * .02 + bonus('ember') + effects.burst/100);
  const skill = grade + level;
  const cuc = Math.max(0, skill - 5) * .03;
  const thuong = .04 + skill * .035 + bonus('jade') + effects.quality/100;
  const trung = Math.min(.2 + skill * .025,1-cuc-thuong);
  const base={ha:Math.max(0,1-cuc-thuong-trung),trung,thuong,cuc};
  const quality=finalGrades(base,effects.refine/100);
  return {success,burst,grade,mastery:level,quality,base,effects};
}

// Đan và tán mang theo người: chỉ tính phẩm cấp Luyện Đan Sư, không có thành thạo riêng. Không có chance là luôn thành.
export const fieldBrewChance = (player, {chance}) => chance ? Math.min(maxSuccessChance, chance + alchemistProfile(player).grade * .03) : 1;

// Đan cần để rời cảnh giới này. Với Luyện Khí, tier là tầng hiện tại của Linh căn đang tiến tầng.
export function requiredPill(tier) {
  if (tier === falseCoreTier) return;
  if (tier === mortalTier) return recipe('nhap-mon');
  if (tier === perfectedTier) return recipe(foundationPillId);
  if (tier.realmId === 'truc-co') return recipe(tier.level <= 3 ? 'ngung-nguyen-so' : tier.level <= 6 ? 'ngung-nguyen-trung' : tier.level <= 9 ? 'ngung-nguyen-hau' : 'ket-nguyen');
  const next = cultivationTiers[cultivationTiers.indexOf(tier) + 1];
  const targetLevel = next?.level ?? tier.level;
  return recipe(targetLevel <= 3 ? 'so-ky' : targetLevel <= 6 ? 'trung-ky' : 'hau-ky');
}

export function pillCount(player, id) {
  return id === foundationPillId ? player.cultivation.breakthroughPills : player.cultivation.initiation.alchemy.pills[id] ?? 0;
}

// Số viên theo phẩm chất. Tổng luôn bằng pillCount; viên không ghi phẩm là Hạ phẩm.
export function pillGrades(player, id) {
  const total = pillCount(player, id);
  const stored = player.cultivation.initiation.alchemy.graded?.[id] ?? {};
  let left = total;
  const counts = {};
  for (const quality of [...gradedQualities].reverse()) {
    counts[quality] = Math.min(left, quantity(stored[quality]));
    left -= counts[quality];
  }
  return {ha:left, trung:counts.trung, thuong:counts.thuong, cuc:counts.cuc};
}

export function bestPillQuality(player, id) {
  const grades = pillGrades(player, id);
  return [...pillQualities].reverse().find(({id:quality}) => grades[quality] > 0)?.id;
}

// Giao một viên đan nhiệm vụ cho người nhận.
export function handOverPill(player, id) {
  if (!pillCount(player, id)) return false;
  takePills(player, id, 1);
  alchemyOf(player).pills[id]--;
  return true;
}

// Mặc định dùng viên tốt nhất trước. Nơi gọi trừ tổng số viên sau khi chọn.
export function takePills(player, id, count, selection) {
  const grades = pillGrades(player, id);
  const graded = alchemyOf(player).graded;
  const taken = [];
  if (selection) {
    if (selection.length!==count) return [];
    for (const q of selection) {
      if (!(grades[q]>0)) return [];
      grades[q]--;
      taken.push(q);
    }
  }
  for (const quality of ['cuc', 'thuong', 'trung', 'ha']) {
    while (taken.length < count && grades[quality] > 0) {
      grades[quality]--;
      taken.push(quality);
    }
  }
  const kept = Object.fromEntries(gradedQualities.map(quality => [quality, grades[quality]]).filter(([, value]) => value > 0));
  if (Object.keys(kept).length) graded[id] = kept;
  else delete graded[id];
  return taken;
}

export function pillEffectValue(kind, qualities) {
  const values = qualities.map(quality => pillEffects[kind]?.[quality] ?? 0);
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
}

function rollQuality(weights, roll) {
  let draw = roll();
  for (const quality of ['cuc', 'thuong', 'trung']) {
    if (draw < weights[quality]) return quality;
    draw -= weights[quality];
  }
  return 'ha';
}

function addPills(player, id, count, quality) {
  if (id === foundationPillId) player.cultivation.breakthroughPills += count;
  else player.cultivation.initiation.alchemy.pills[id] = pillCount(player,id)+count;
  if (quality !== 'ha') {
    const graded = alchemyOf(player).graded;
    const entry = graded[id] ??= {};
    entry[quality] = (entry[quality] ?? 0) + count;
  }
}

export function canBrewPill(player, id) {
  if (id === foundationPillId && !realmAllows(player, 'foundation-pill')) return false;
  const item = recipe(id);
  const {initiation} = player.cultivation;
  if (item?.realm > realmLevel(player.tier)) return false;
  if (item?.quest && (!questPillOpen(player, item) || pillCount(player, id))) return false;
  if (!item || !initiation.learned || (item.price && !initiation.alchemy.orders?.known.includes(id))) return false;
  const {materials, lastHarvest} = alchemyOf(player);
  if (player.tier === mortalTier && id === 'nhap-mon' && !lastHarvest) return false;
  return Object.entries(item.costs).every(([key, cost]) => (materials[key] ?? 0) >= cost) &&
    Number.isSafeInteger(pillCount(player, id) + 3);
}

// Một mẻ luyện. Trả về false nếu chưa đủ điều kiện, nếu không thì kết quả mẻ:
// {success, count, quality, burst, refund, xp, examReady, mastery}. roll trả về số trong [0, 1).
export function brewPill(player, id, roll = Math.random, now=Date.now()) {
  if (!canBrewPill(player, id)) return false;
  const item = recipe(id);
  const alchemy = alchemyOf(player);
  const before = alchemistProfile(player).grade;
  const masteryBefore = recipeMastery(player, id).level;
  const odds = brewOdds(player, id);
  for (const [key, cost] of Object.entries(item.costs)) alchemy.materials[key] -= cost;
  if (!item.tutorial && alchemy.orders) {
    delete alchemy.orders.buff;
    delete alchemy.orders.grade;
  }
  const success = item.tutorial || roll() < odds.success;
  let count = 0, quality, burst = false, refund = {}, xp, refined=false;
  if (success) {
    burst = !item.tutorial && roll() < odds.burst;
    count = 1 + (burst ? 1 + (roll() < odds.grade * .06 ? 1 : 0) : 0);
    quality = item.tutorial ? 'ha' : rollQuality(odds.base, roll);
    if (odds.effects?.refine && quality!=='cuc' && roll()<odds.effects.refine/100) {
      quality=pillQualities[qualityIndex(quality)+1].id;
      refined=true;
    }
    addPills(player, id, count, quality);
    if (id==='so-ky') recordOrder(alchemy.orders,'basic',1,now);
    if (qualityIndex(quality)>=1) recordOrder(alchemy.orders,'quality',1,now);
    xp = Math.ceil(item.xp * (burst ? 1.5 : 1));
  } else {
    for (const [key,cost] of Object.entries(item.costs)) {
      let back=Math.floor(cost*failureRefund);
      const lost=cost-back;
      if (odds.effects.salvage) {
        for (let i=0;i<lost;i++) if (roll()<odds.effects.salvage/100) back++;
      }
      if (back) refund[key]=back;
      alchemy.materials[key]+=back;
    }
    xp = Math.ceil(item.xp / 2);
  }
  const master=alchemy.master;
  if (odds.effects?.xp) {
    const earned=(master.carry??0)+xp*odds.effects.xp;
    xp+=Math.floor(earned/100);
    master.carry=earned%100;
  }
  master.grade=before;
  master.best ??= {};
  if (item.tutorial && master.recipes[id]) xp=0;
  if (!item.tutorial && success && qualityIndex(quality)>qualityIndex(master.best[id])) master.best[id]=quality;
  alchemy.master.xp = Math.min(Number.MAX_SAFE_INTEGER, alchemy.master.xp + xp);
  alchemy.master.recipes[id] = (alchemy.master.recipes[id] ?? 0) + 1;
  if (id === 'nhap-mon' && alchemy.lastHarvest > 0) alchemy.introBrewed = true;

  const mastery = recipeMastery(player, id);
  return {id, success, count, quality, burst, refund, xp, refined,
    examReady:alchemistTrial(player)?.ready, mastery:mastery.level > masteryBefore ? mastery.label : undefined};
}

export function brewMessage(result) {
  if (!result) return 'Chưa đủ nguyên liệu luyện đan.';
  const item = recipe(result.id);
  const parts = [];
  if (result.success) {
    if (result.refined) parts.push('Tinh luyện thành công · tăng một phẩm!');
    const graded = item.tutorial ? '' : ` ${qualityLabel(result.quality)}`;
    parts.push(result.burst ? `Nổ hũ! Thu được ${result.count} viên ${item.name}${graded}.` : `Luyện thành ${item.name}${graded}.`);
    const effect = item.effect && effectText(item.effect, result.quality);
    if (effect) parts.push(`Hiệu ứng kèm: ${effect}.`);
  } else {
    const back = Object.entries(result.refund).map(([key, value]) => `${value} ${alchemyMaterials[key]}`).join(', ');
    parts.push(`Lò đan thất bại${back ? `, thu hồi được ${back}` : ''}.`);
  }
  if (result.xp) parts.push(`+${result.xp} kinh nghiệm Luyện Đan Sư.`);
  if (result.examReady) parts.push('Đủ điều kiện khảo hạch tại Luyện Đan Sư.');
  if (result.mastery) parts.push(`Thành thạo ${item.name}: ${result.mastery}.`);
  return parts.join(' ');
}

export const herbHarvestCooldown = 60_000;
export const herbCapacity=5;
export function readyHerbs(player, now) {
  const last=player.cultivation.initiation.alchemy.lastHarvest;
  const grown=Math.floor((now-last)/herbHarvestCooldown);
  return Math.max(0,Math.min(last && player.tier!==mortalTier ? herbCapacity : 1,grown));
}
export function gatherAlchemyHerb(player, now) {
  const {initiation} = player.cultivation;
  const amount=readyHerbs(player,now);
  if (!initiation.learned || !amount || !Number.isSafeInteger(initiation.alchemy.materials.herb+amount)) return false;
  const {alchemy}=initiation;
  // A full garden stops growing. Otherwise preserve partial growth.
  alchemy.lastHarvest=!alchemy.lastHarvest || player.tier===mortalTier || amount===herbCapacity
    ? now : alchemy.lastHarvest+amount*herbHarvestCooldown;
  alchemy.materials.herb+=amount;
  recordOrder(alchemy.orders,'herbs',amount,now);
  return true;
}
