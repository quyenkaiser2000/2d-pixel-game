// Căn Cơ: kỹ năng nền tảng mọi loại tu dùng chung. Thụ động luôn bật, không chiếm ô.
// Thuật chủ động dùng chung các ô võ kỹ 2–8. Máy chủ tính khiên và hồi máu, máy khách chỉ hiển thị.
import {manualProfile} from './comprehension.js';

export const foundationPathId = 'can-co';

export const foundationValues = Object.freeze({
  swiftSpeed:1.05,          // Khinh Thân Thuật: tốc chạy ngoài giao tranh
  peaceMs:5000,             // Rời giao tranh sau 5 giây, như ngồi thiền và Khinh Hành Phù
  dashDiscount:.10,         // Truy Phong Bộ: lướt tốn ít thể lực hơn
  meditationQi:.20,         // Điều Tức Pháp: ngồi thiền hồi chân khí nhanh hơn
  vitality:.03,             // Cố Bản Bồi Nguyên: Máu tối đa
  shield:.08, shieldMs:4000,// Linh Khí Hộ Thuẫn
  heal:.12, healMs:4000,    // Hồi Xuân Thuật
  scanRadius:300, scanMs:10000 // Thần Thức Tảo Quét
});

const v = foundationValues;
const percent = value => `${Math.round(value * 100)}%`;
const seconds = ms => String(ms / 1000).replace('.', ',');

function passive(id, group, name, description) {
  return Object.freeze({id, name, kind:'foundation', path:foundationPathId, group, icon:id, description});
}

function art(id, group, name, action, qiCost, cooldown, description) {
  return Object.freeze({id, name, kind:'active', path:foundationPathId, group, icon:id, action, qiCost, cooldown,
    description, damageStages:Object.freeze([])});
}

export const foundationSkills = Object.freeze([
  passive('khinh-than-thuat', 'Thân pháp', 'Khinh Thân Thuật',
    `Tăng ${percent(v.swiftSpeed - 1)} tốc chạy khi đã rời giao tranh ${seconds(v.peaceMs)} giây.`),
  passive('truy-phong-bo', 'Thân pháp', 'Truy Phong Bộ',
    `Mỗi lần lướt tốn ít hơn ${percent(v.dashDiscount)} thể lực.`),
  passive('dieu-tuc-phap', 'Điều tức', 'Điều Tức Pháp',
    `Ngồi thiền hồi chân khí nhanh hơn ${percent(v.meditationQi)}.`),
  passive('co-ban-boi-nguyen', 'Hộ thân', 'Cố Bản Bồi Nguyên',
    `Tăng ${percent(v.vitality)} Máu tối đa.`),
  passive('linh-muc-thuat', 'Thần thức', 'Linh Mục Thuật',
    'Khi khóa quái săn, bảng mục tiêu hiện Tấn công và Phòng ngự của quái.'),
  art('linh-khi-ho-thuan', 'Hộ thân', 'Linh Khí Hộ Thuẫn', 'can-co-shield', 12, 24,
    `Tụ linh khí thành khiên chặn sát thương bằng ${percent(v.shield)} Máu tối đa trong ${seconds(v.shieldMs)} giây. ` +
    'Khiên đỡ trước, Phòng ngự tính trước khi trừ vào khiên. Hết giờ thì khiên tan.'),
  art('hoi-xuan-thuat', 'Điều tức', 'Hồi Xuân Thuật', 'can-co-heal', 15, 30,
    `Hồi ${percent(v.heal)} Máu tối đa đều trong ${seconds(v.healMs)} giây. Bị trúng đòn thì ngắt phần còn lại.`),
  art('than-thuc-tao-quet', 'Thần thức', 'Thần Thức Tảo Quét', 'can-co-scan', 6, 20,
    `Quét thần thức bán kính ${v.scanRadius}. Quái săn còn sống hiện trên bản đồ nhỏ trong ${seconds(v.scanMs)} giây.`)
]);

const byId = new Map(foundationSkills.map(skill => [skill.id, skill]));
const byAction = new Map(foundationSkills.filter(skill => skill.action).map(skill => [skill.action, skill]));
export const isFoundationSkill = id => byId.has(id);
export const isFoundationAction = action => byAction.has(action);
export const foundationSkillForAction = action => byAction.get(action);

// Điều kiện học dùng cùng khuôn với bí kíp Kiếm Tu: hồ sơ Tham Ngộ, nguồn, bài học hoặc điểm thông thạo.
const manual = (profile, source, practice, condition) => ({profile, source, practice, condition});
export const foundationManuals = Object.freeze({
  'khinh-than-thuat':manual(manualProfile('hoang', 1, 1, -2, 1), 'Nhập môn Tông Môn', 'Chạy đường dài ngoài giao tranh.'),
  'dieu-tuc-phap':manual(manualProfile('hoang', 1, 1, -2, 1, ['thuy']), 'Nhập môn Tông Môn', 'Ngồi thiền sau giao tranh.'),
  'linh-muc-thuat':manual(manualProfile('hoang', 1, 1, -2, 1), 'Nhập môn Tông Môn', 'Khóa một quái săn để xem chỉ số.'),
  'linh-khi-ho-thuan':manual(manualProfile('hoang', 2, 2, 2, 4, ['tho']), 'Kiếm sư Hứa An', 'Bật khiên ngay trước khi đối thủ ra đòn.',
    {flag:'lesson-sword', title:'Ba thức liên hoàn', id:'kiem-khi', xp:15}),
  'than-thuc-tao-quet':manual(manualProfile('hoang', 1, 2, 1, 3), 'Tàng Vân Các', 'Quét trước khi vào bãi săn.'),
  'hoi-xuan-thuat':manual(manualProfile('hoang', 2, 3, 3, 5, ['moc']), 'Linh Dược Đường', 'Lùi khỏi tầm đánh rồi hồi máu.'),
  'truy-phong-bo':manual(manualProfile('hoang', 2, 3, 3, 5), 'Sân gỗ Tông Môn', 'Lướt nối đòn liên tục.',
    {flag:'lesson-dash', title:'Lướt qua sân gỗ', id:'tang-phong-bo', xp:15}),
  'co-ban-boi-nguyen':manual(manualProfile('hoang', 3, 4, 5, 6, ['tho']), 'Tàng Vân Các', 'Giữ máu khi tu luyện lên Trung kỳ.')
});

function learned(source, id) {
  if (typeof source?.skillBook?.hasLearned === 'function') return source.skillBook.hasLearned(id);
  if (Array.isArray(source?.learnedSkills)) return source.learnedSkills.includes(id);
  return Array.isArray(source) && source.includes(id);
}
export const hasFoundation = learned;

export const foundationDashCost = (source, base) =>
  learned(source, 'truy-phong-bo') ? Math.round(base * (1 - v.dashDiscount)) : base;

export const foundationMeditationScale = source => learned(source, 'dieu-tuc-phap') ? 1 + v.meditationQi : 1;

export const foundationSwift = (source, lastCombatAt, now) =>
  learned(source, 'khinh-than-thuat') && now - (lastCombatAt ?? -Infinity) >= v.peaceMs;

// Chỉ số cuối cùng của nhân vật. Máy chủ đọc chỉ số từ hồ sơ đã khôi phục nên hai phía khớp nhau.
export function foundationStats(stats, source) {
  if (!stats || !learned(source, 'co-ban-boi-nguyen')) return stats;
  return {...stats, maxHp:Math.round(stats.maxHp * (1 + v.vitality))};
}

// Hiệu ứng chủ động. state là kết nối người chơi trên máy chủ, hoặc nhân vật khi chơi một mình.
export function castFoundationEffect(state, skillId, maxHp, now) {
  const effects = state.foundation ??= {};
  if (skillId === 'linh-khi-ho-thuan') {
    effects.shield = {until:now + v.shieldMs, amount:Math.round(maxHp * v.shield)};
    return true;
  }
  if (skillId === 'hoi-xuan-thuat') {
    effects.heal = {at:now, until:now + v.healMs, rate:maxHp * v.heal / v.healMs};
    return true;
  }
  return false;
}

export function absorbFoundationShield(state, damage, now) {
  const shield = state?.foundation?.shield;
  if (!shield || shield.until <= now || shield.amount <= 0 || !(damage > 0)) return damage;
  const used = Math.min(shield.amount, damage);
  shield.amount -= used;
  if (shield.amount <= 0) state.foundation.shield = undefined;
  return damage - used;
}

export function interruptFoundationHeal(state) {
  if (state?.foundation?.heal) state.foundation.heal = undefined;
}

// Trả về lượng máu cần cộng từ lần tick trước. Gọi đều mỗi nhịp.
export function tickFoundation(state, now) {
  const effects = state?.foundation;
  if (!effects) return 0;
  if (effects.shield && effects.shield.until <= now) effects.shield = undefined;
  const heal = effects.heal;
  if (!heal) return 0;
  const end = Math.min(now, heal.until);
  const amount = Math.max(0, end - heal.at) * heal.rate;
  heal.at = end;
  if (now >= heal.until) effects.heal = undefined;
  return amount;
}

export function clearFoundation(state) {
  if (state) state.foundation = undefined;
}

export function foundationSnapshot(state, now) {
  const {shield, heal} = state?.foundation ?? {};
  const shieldLeft = shield && shield.until > now && shield.amount > 0 ? Math.round(shield.amount) : 0;
  const healLeft = heal && heal.until > now ? heal.until - now : 0;
  return shieldLeft || healLeft ? {ccs:shieldLeft || undefined, cch:healLeft || undefined} : {};
}
