import {daoTrial} from './sword-dao.js';
import {getSkillCatalog} from './skill-catalog.js';
import {domainSkillId, domainTrial} from './tuyet-hoc.js';
import {foundationManuals, isFoundationSkill} from './foundation-skills.js';
import {comprehensionChance, comprehensionEarly, comprehensionInsight, comprehensionJourney, entryProfile, manualProfile, rollComprehension, skillPower, skillQiScale} from './comprehension.js';
import {cultivationPoints, pointsLabel} from './skill-grades.js';

export const masteryThresholds = Object.freeze([0, 15, 60, 150, 300]);
const ranks = ['Nhập môn', 'Tiểu thành', 'Thuần thục', 'Đại thành', 'Viên mãn'];

function passive(id, name, cooldown, description) {
  return Object.freeze({id, name, kind:'passive', icon:id, cooldown, description});
}

export const swordPassives = Object.freeze([
  passive('dan-khi-quy-kiem', 'Dẫn Khí Quy Kiếm', 4, 'Xuyên Tuyết trúng đích hoàn 4 chân khí. Chỉ tính một lần cho cả nhát đâm.'),
  passive('dap-tuyet', 'Đạp Tuyết', 6, 'Đánh trúng trong 1,2 giây sau khi lướt bằng bộ pháp sẽ hoàn 10 thể lực.'),
  passive('kiem-tam', 'Kiếm Tâm', 6, 'Đánh trúng tâm Thiên Kiếm Liệt Địa hoặc nửa gần Thiên Kiếm Trảm hoàn 6 chân khí.'),
  passive('kiem-anh', 'Kiếm Ảnh', 5, 'Sau khi Linh Kiếm Hộ Thân đánh trúng, dùng Kiếm Khí trúng đích trong 4 giây để hoàn 5 chân khí.'),
  passive('tu-khi', 'Tụ Khí', 5, 'Một lần dùng võ kỹ trúng hai mục tiêu khác nhau hoàn 5 chân khí.'),
  passive('thu-tran', 'Thủ Trận', 8, 'Kiếm Vực hoặc Lưỡng Nghi Hồi Kiếm đánh trúng hoàn 12 thể lực để lướt thoát vây.'),
  passive('van-kiem-dong-nguyen', 'Vạn Kiếm Đồng Nguyên', 0, 'Theo Kiếm Khí, một lần phóng phi kiếm trúng hai mục tiêu khác nhau tích thêm 1 tầng Ngưng Tụ.'),
  passive('kiem-hai-vo-bien', 'Kiếm Hải Vô Biên', 0, 'Tăng 15% phạm vi công kích của các chiêu diện rộng.'),
  passive('khi-quan-truong-hong', 'Khí Quán Trường Hồng', 0, 'Theo Kiếm Khí, tiêu 5 tầng Ngưng Tụ để gọi mưa kiếm sẽ hoàn 7 chân khí.'),
  passive('anh-bo-vo-tung', 'Ảnh Bộ Vô Tung', 0, 'Theo Kiếm Ảnh, lướt trúng địch tăng 20% tỷ lệ chí mạng trong 2 giây.'),
  passive('nhat-kich-tat-sat', 'Nhất Kích Tất Sát', 0, 'Tăng 15% sát thương lên mục tiêu còn dưới 30% Máu.'),
  passive('tan-anh-hoi-phong', 'Tàn Ảnh Hồi Phong', 0, 'Theo Kiếm Ảnh, tích đủ 3 Ảnh Ấn giảm 1,5 giây hồi chiêu Phá Phong Kiếm.'),
  passive('kim-cuong-kiem-cot', 'Kim Cương Kiếm Cốt', 0, 'Theo Kiếm Cương, mỗi tầng Cương Khí giảm thêm 3% sát thương phải chịu.'),
  passive('ta-luc-da-luc', 'Tá Lực Đả Lực', 0, 'Sau khi đỡ đòn, nhát đánh tiếp theo trong 4 giây tăng 25% sát thương.'),
  passive('bat-dong-kiem-tam', 'Bất Động Kiếm Tâm', 30, 'Khi trúng đòn còn dưới 30% Máu, tạo khiên bằng 15% Máu tối đa trong 5 giây.')
]);

const skills = new Map(getSkillCatalog('kiem-tu').map(skill => [skill.id, skill]));
// Thông thạo, phí giảm và Biến thức chỉ dành cho võ kỹ Kiếm Tu. Căn Cơ không có thông thạo.
const swordSkill = id => skills.has(id) && !isFoundationSkill(id);
const basics = 'kiem-khi';

export function swordRank(xp) {
  return masteryThresholds.findLastIndex(min => xp >= min) + 1;
}

export function swordQiCost(player, skill) {
  if (!swordSkill(skill?.id) || !skill.qiCost) return skill?.qiCost ?? 0;
  const xp = player?.skillBook?.sword?.xp(skill.id) ?? 0;
  const discount = Number(xp >= masteryThresholds[2]) + Number(xp >= masteryThresholds[4]);
  // Lực bất tòng tâm: học trước mốc phát huy đủ thì tốn thêm Chân khí.
  const scale = comprehensionEarly(player).includes(skill.id) ? skillQiScale(cultivationPoints(player?.tier), manuals[skill.id]?.profile) : 1;
  return Math.max(0, Math.round((skill.qiCost - discount) * scale));
}

export function staminaOnHit(rank) {
  return [0, 0, 1, 1, 2, 3][rank] ?? 0;
}

export function swordMastery(player, id) {
  const skill = swordSkill(id) && skills.get(id);
  if (!skill) return;
  const xp = player.skillBook.sword.xp(id);
  const rank = swordRank(xp);
  const qiCost = swordQiCost(player, skill);
  const benefits = [];
  if (rank > 1) benefits.push('Trúng đích hồi ' + staminaOnHit(rank) + ' thể lực mỗi lần ra chiêu');
  if (qiCost < skill.qiCost) benefits.push('Giảm ' + (skill.qiCost - qiCost) + ' chân khí');
  if (id === basics && rank >= 3) benefits.push('Xuyên Tuyết hoàn 1 chân khí');
  return {rank, name:ranks[rank - 1], xp, floor:masteryThresholds[rank - 1], next:masteryThresholds[rank] ?? null,
    benefits:benefits.join(' · ') || 'Đạt Tiểu thành để hồi 1 thể lực khi đánh trúng.', qiCost};
}

// Bí kíp: hồ sơ Tham Ngộ (phẩm, ngưỡng thử, mốc ngộ, phát huy đủ, linh căn hợp tính), nguồn và điều kiện có được bí kíp.
// Điều kiện có bí kíp là mốc hành trình hoặc bài luyện tương đương, kể cả với hồ sơ cũ bỏ qua nhập môn.
// Điểm tu vi: Luyện Khí tầng n = n, Viên Mãn = 10, Trúc Cơ tầng n = 10 + n.
function manual(profile, source, practice, condition) {
  return {profile, source, practice, condition};
}
const lesson = (flag, title, xp) => ({flag, title, id:basics, xp});
const train = (id, xp) => ({id, xp});
const requireLearned = id => ({id, learned:true});
// Võ kỹ Trúc Cơ ghép từ Tàn Quyển. Tàn Quyển chỉ mất khi tham ngộ thành công.
const scrolls = (material, name, count) => ({material, name, count});
const p = manualProfile;
const manuals = {
  'kiem-khi':manual(entryProfile(), 'Kiếm sư Hứa An', 'Nối ba thức ở sân gỗ. Xuyên Tuyết trúng đích được thêm 1 điểm.'),
  'tang-phong-bo':manual(entryProfile(), 'Sân gỗ Tông Môn', 'Kéo đường lao qua một hàng mục tiêu.', lesson('lesson-dash', 'Lướt qua sân gỗ', 5)),
  'dan-khi-quy-kiem':manual(entryProfile(), 'Kiếm sư Hứa An', 'Gán vào ô tâm pháp rồi nối ba thức Kiếm Khí.', lesson('lesson-sword', 'Ba thức liên hoàn', 3)),
  'dap-tuyet':manual(p('hoang', 2, 0, 1, 3, ['thuy']), 'Sân gỗ Tông Môn', 'Lướt sát địch rồi chém ngay.', train('tang-phong-bo', 5)),
  'kiem-khi-ho-the':manual(p('hoang', 2, 0, 2, 4, ['tho']), 'Bài luyện hộ thể', 'Chặn thành công một kỹ năng của đối thủ.', train(basics, 8)),
  'tu-khi':manual(p('hoang', 2, 2, 3, 5, ['thuy']), 'Một kiếm, hai cọc', 'Thử một lần lao xuyên hai cọc.', train('tang-phong-bo', 15)),
  'luong-nghi-hoi-kiem':manual(p('hoang', 3, 2, 4, 6, ['moc']), 'Bí kíp Rừng Tuyết', 'Canh để hai mục tiêu cùng lọt vào trận.', lesson('bridge', 'Qua cầu Rừng Tuyết', 15)),
  'linh-kiem-ho-than':manual(p('huyen', 1, 3, 4, 6, ['moc']), 'Tàng Vân Các', 'Giữ mục tiêu trong tầm linh kiếm khi di chuyển.', {work:'library-errand', title:'Mực son Tàng Vân', id:basics, xp:20}),
  'thu-tran':manual(p('hoang', 3, 3, 5, 7, ['tho']), 'Thử luyện kiếm trận', 'Dựng kiếm trận để lấy sức thoát vây.', train('luong-nghi-hoi-kiem', 10)),
  'kiem-anh':manual(p('hoang', 3, 3, 6, 8, ['kim']), 'Tàng Vân Các', 'Nối đòn đánh thường sau nhát linh kiếm.', train('linh-kiem-ho-than', 10)),
  'ngu-kiem-phi-hong':manual(p('huyen', 1, 4, 6, 8, ['kim']), 'Bài luyện ngự kiếm', 'Kéo vòng kiếm đón hướng di chuyển của đối thủ.', train('tang-phong-bo', 10)),
  'nhat-kiem-cach-the':manual(p('huyen', 2, 5, 7, 9, ['kim']), 'Kiếm quyết Cách Thế', 'Giữ để tụ lực, thả để lướt xuyên mục tiêu. Vết chém nổ sau khi dừng.', train('tang-phong-bo', 15)),
  'kim-lang-phe':manual(p('hoang', 3, 5, 8, 8, ['kim']), 'Bí kíp Tuyết Lang', 'Áp sát rồi quét khi nhiều mục tiêu đứng trong hình quạt.', lesson('wolf', 'Hạ Tuyết Lang', 60)),
  'kiem-vuc':manual(p('huyen', 2, 6, 8, 9, ['tho']), 'Truyền thừa Kiếm Vực', 'Mở trận giữa cụm mục tiêu để luyện kiếm vực.', train('luong-nghi-hoi-kiem', 15)),
  'kiem-tam':manual(p('huyen', 1, 6, 8, 9, ['hoa']), 'Bia Thiên Kiếm', 'Giữ mục tiêu gần khi bổ kiếm.', train('thien-kiem-tram', 10)),
  'thien-kiem-tram':manual(p('huyen', 3, 7, 9, 10, ['hoa']), 'Bia Thiên Kiếm', 'Chém trúng nửa gần của dải kiếm được thêm 1 điểm.', train('ngu-kiem-phi-hong', 15)),
  'kiem-dan-tinh-ha':manual(p('huyen', 3, 7, 10, 10, ['thuy']), 'Kiếm trận Tinh Hà', 'Đặt tâm xoáy để gom địch trước khi phát nổ.', train('luong-nghi-hoi-kiem', 15)),
  'thien-kiem-liet-dia':manual(p('dia', 1, 10, 15, 11, ['hoa']), 'Truyền thừa Thiên Kiếm', 'Đặt tâm kiếm đúng lên mục tiêu được thêm 1 điểm.', train('thien-kiem-tram', 15)),
  'van-kiem-quy-tong':manual(p('dia', 2, 10, 18, 11, ['kim']), 'Truyền thừa Vạn Kiếm', 'Giữ mục tiêu trong trận đến nhát thần kiếm cuối. Bốn đợt phi kiếm cùng tính một lần luyện.', train('ngu-kiem-phi-hong', 60)),
  'tam-tai-phi-kiem':manual(p('hoang', 3, 4, 5, 6, ['moc']), 'Kiếm sư Hứa An', 'Gọi kiếm trước khi áp sát để cả ba thanh kịp xuất kích.', train(basics, 15)),
  'truy-tinh-kiem':manual(p('huyen', 2, 7, 8, 10, ['kim']), 'Bài luyện truy kích', 'Bám sát mục tiêu đến khi dấu kiếm phát nổ.', train('tam-tai-phi-kiem', 15)),
  'thien-ha-dao-quyen':manual(p('dia', 2, 11, 13, 11, ['thuy']), 'Thử luyện Kiếm Khí', 'Chọn đạo Kiếm Khí. Dồn địch vào đường kiếm trước khi ra chiêu.', requireLearned('truy-tinh-kiem')),
  'van-kiem-dong-nguyen':manual(p('hoang', 3, 4, 5, 6, ['moc']), 'Bài luyện Kiếm Khí', 'Đón hai mục tiêu vào tầm phi kiếm.', train(basics, 15)),
  'kiem-hai-vo-bien':manual(p('huyen', 1, 7, 8, 9, ['thuy']), 'Bài luyện Kiếm Khí', 'Dùng kiếm trận để bao vây cả nhóm địch.', train('tam-tai-phi-kiem', 15)),
  'khi-quan-truong-hong':manual(p('huyen', 3, 10, 11, 11, ['kim']), 'Bài luyện Kiếm Khí', 'Tích đủ Ngưng Tụ rồi ra đòn diện rộng để hoàn chân khí.', requireLearned('truy-tinh-kiem')),

  'luu-tinh-kiem':manual(p('hoang', 3, 4, 5, 6, ['kim']), 'Tàng Vân Các', 'Canh cho nhát đâm cuối xuyên qua nhiều mục tiêu.', train(basics, 15)),
  'phong-loi-bo-kiem':manual(p('huyen', 2, 7, 8, 10, ['kim']), 'Bài luyện bộ pháp', 'Lướt dọc hàng địch để tận dụng cả ba lần chém.', train('luu-tinh-kiem', 15)),
  'kinh-hong-nhat-thuan':manual(p('dia', 2, 11, 13, 11, ['kim']), 'Thử luyện Kiếm Ảnh', 'Chọn đạo Kiếm Ảnh. Khóa mục tiêu trước khi xuất kiếm.', requireLearned('phong-loi-bo-kiem')),
  'anh-bo-vo-tung':manual(p('hoang', 3, 4, 5, 6, ['thuy']), 'Bài luyện Kiếm Ảnh', 'Nối Lưu Tinh Kiếm ngay sau khi lướt trúng.', train(basics, 15)),
  'nhat-kich-tat-sat':manual(p('huyen', 1, 7, 8, 9, ['kim']), 'Bài luyện Kiếm Ảnh', 'Dồn sát thương để kết liễu địch yếu máu.', train('luu-tinh-kiem', 15)),
  'tan-anh-hoi-phong':manual(p('huyen', 3, 10, 11, 11, ['kim']), 'Bài luyện Kiếm Ảnh', 'Dùng Phá Phong Kiếm trước khi tích ấn thứ ba.', requireLearned('phong-loi-bo-kiem')),

  'ban-thach-kiem-the':manual(p('hoang', 3, 4, 5, 6, ['tho']), 'Bài luyện hộ thể', 'Vào thế khi thấy địch lấy đà để đỡ đòn.', train(basics, 15)),
  'thuy-kinh-hoi-phong':manual(p('huyen', 2, 7, 8, 10, ['thuy']), 'Bài luyện phản đòn', 'Chờ đòn bắn tới gần rồi mới dựng gương.', requireLearned('ban-thach-kiem-the')),
  'kim-cuong-tran-kiem':manual(p('dia', 2, 11, 13, 11, ['tho']), 'Thử luyện Kiếm Cương', 'Chọn đạo Kiếm Cương. Tích Cương Khí bằng đỡ đòn rồi giáng kiếm giữa đám địch.', requireLearned('thuy-kinh-hoi-phong')),
  'kim-cuong-kiem-cot':manual(p('hoang', 3, 4, 5, 6, ['tho']), 'Bài luyện Kiếm Cương', 'Giữ Cương Khí để giảm sát thương khi bị vây.', train(basics, 15)),
  'ta-luc-da-luc':manual(p('huyen', 1, 7, 8, 9, ['tho']), 'Bài luyện Kiếm Cương', 'Đỡ đòn rồi chém trả trong 4 giây.', requireLearned('ban-thach-kiem-the')),
  'bat-dong-kiem-tam':manual(p('huyen', 3, 10, 11, 11, ['tho']), 'Bài luyện Kiếm Cương', 'Tận dụng lúc khiên còn hiệu lực để hồi phục.', requireLearned('thuy-kinh-hoi-phong')),
  'kiem-quang-phan-hoa':manual(p('dia', 1, 11, 13, 15, ['kim']), 'Kiếm Trủng · Vạn Kiếm Khôi', 'Nhắm vào giữa đám địch để kiếm ảnh đủ chỗ tìm mục tiêu.', scrolls('tan-quyen-tang-kiem', 'Tàn Quyển Táng Kiếm', 4)),
  'ban-menh-phi-kiem':manual(p('dia', 2, 14, 16, 18, ['moc']), 'Kiếm Trủng · Vạn Kiếm Khôi', 'Gọi kiếm trước khi giao chiến để đánh đủ mười lăm nhát.', scrolls('tan-quyen-tang-kiem', 'Tàn Quyển Táng Kiếm', 6)),
  'chu-thien-kiem-tran':manual(p('dia', 1, 12, 14, 16, ['thuy']), 'Thiên Lôi Cổ Điện · Cửu Thiên Lôi Long', 'Dựng trận chặn đường lui, giữ địch bên trong tới lúc khép trận.', scrolls('tan-quyen-loi-tran', 'Tàn Quyển Lôi Trận', 5)),
  'kiem-cuong-bat-hoai':manual(p('dia', 1, 12, 14, 16, ['tho']), 'Xích Phong Sa Mạc · Hậu Thổ Thạch Quân', 'Vận cương ngay trước đòn nặng để phản lại nhiều nhất.', scrolls('tan-quyen-tho-cuong', 'Tàn Quyển Thổ Cương', 4)),
  'nhat-kiem-khai-thien':manual(p('dia', 3, 17, 19, 20, ['hoa']), 'Tâm Ma cửa tầng 7', 'Khống chế địch trước rồi mới tụ lực.', {inner:17, text:'Thắng Tâm Ma để vào Trúc Cơ tầng 7'}),
  ...foundationManuals
};

// Thứ tự hiển thị và học: theo ngưỡng thử, nhưng chiêu tiền đề luôn đứng trước chiêu cần nó.
function studyOrder() {
  const order = [], seen = new Set();
  const visit = id => {
    if (seen.has(id)) return;
    seen.add(id);
    const before = manuals[id].condition?.id;
    if (before && Object.hasOwn(manuals, before)) visit(before);
    order.push(id);
  };
  Object.keys(manuals).sort((a, b) => manuals[a].profile.gate - manuals[b].profile.gate).forEach(visit);
  return order;
}
export const swordStudyOrder = Object.freeze(studyOrder());
// Các bí kíp ghép từ một loại Tàn Quyển, để bảng vật phẩm chỉ chỗ dùng.
export const scrollManuals = material => Object.entries(manuals).filter(([, {condition}]) => condition?.material === material)
  .map(([id, {condition}]) => ({id, name:skills.get(id).name, count:condition.count}));
export const swordManualProfile = id => manuals[id]?.profile;
// Uy lực theo tu vi (Lực bất tòng tâm). points: điểm tu vi (skill-grades.js).
// early: danh sách chiêu ngộ sớm (comprehensionEarly). Chiêu không có trong danh sách luôn đủ uy lực.
export const swordSkillPower = (points, id, early = []) => id!==domainSkillId && early.includes(id) ? skillPower(points, manuals[id]?.profile) : 1;

const learnedSword = (player, id) => skills.has(id) ? player.skillBook.hasLearned(id) : player.skillBook.sword.hasLearned(id);

function sourceRequirement(player, condition) {
  if (condition.material) {
    const {material, name, count} = condition;
    const held = player.equipment?.materials?.[material] ?? 0;
    return {text:`${name} ${Math.min(held, count)}/${count}`, met:held >= count, kind:'source'};
  }
  // Vào được tầng 7 nghĩa là đã thắng Tâm Ma ở cửa tầng.
  if (condition.inner) return {text:condition.text, met:cultivationPoints(player.tier) >= condition.inner, kind:'source'};
  const {flag, work, title, id:prerequisite, xp} = condition;
  if (condition.learned) return {text:'Học ' + skills.get(prerequisite).name, met:learnedSword(player, prerequisite), kind:'source'};
  const chapter = player.journeys?.['chuong-1'];
  const done = (flag && chapter?.flags?.includes(flag)) || (work && chapter?.work?.some(key => key.startsWith(work + '/')));
  const points = player.skillBook.sword.xp(prerequisite);
  const text = (title ? title + ' hoặc ' : '') + skills.get(prerequisite).name + ' ' + Math.min(points, xp) + '/' + xp + ' điểm';
  return {text, met:Boolean(done || points >= xp), kind:'source'};
}

// Bảng học một bí kíp. canLearn: bí kíp nhập môn học thẳng. canComprehend: đủ điều kiện để Tham Ngộ.
export function swordStudy(player, id) {
  if (player?.classId !== 'kiem-tu' || !Object.hasOwn(manuals, id)) return;
  const {profile, source, practice, condition} = manuals[id];
  const learned = learnedSword(player, id);
  const requirements = [];
  // Tuyệt học không qua Tham Ngộ: gom tàn quyển, ghép bí tịch rồi thắng trận truyền thừa.
  if (id === domainSkillId) {
    const trial = domainTrial(player);
    if (trial && !learned) requirements.push(
      {text:trial.opened ? 'Đã ghép bí tịch' : `Tàn Quyển Kiếm Vực ${Math.min(trial.held,trial.scrolls)}/${trial.scrolls}`, met:trial.opened, kind:'source'},
      {text:'Ngưỡng truyền thừa: '+trial.gateLabel, met:trial.gate, kind:'gate'}, {text:'Thắng Kiếm Ảnh tại Tàng Vân Các', met:false, kind:'source'});
    return {grade:profile.rank.label, rank:profile.rank, profile, source, requirements, learned, practice, hasManual:Boolean(trial?.opened),
      canLearn:false, canComprehend:false, chance:0, risky:false, cost:0, prerequisiteXp:0, power:1, fullAt:null, trial};
  }
  if (condition) requirements.push(sourceRequirement(player, condition));
  const skill = skills.get(id);
  if (skill?.daoLevel === 3) {
    const trial = daoTrial(player, skill.dao);
    requirements.push({text:source + ' · ' + trial.skillName + ' ' + trial.progress + '/' + trial.goal + ' điểm',
      met:trial.completed, kind:'source'});
  }
  const hasManual = requirements.every(r => r.met);
  const prerequisiteXp = condition?.id ? player.skillBook.sword.xp(condition.id) : 0;
  const odds = comprehensionChance(player, profile, {prerequisiteXp, id});
  if (!profile.entry) requirements.push({text:'Ngưỡng tham ngộ: ' + pointsLabel(profile.gate), met:odds.gateMet, kind:'gate'});
  const ready = !learned && requirements.every(r => r.met);
  return {grade:profile.rank.label, rank:profile.rank, profile, source, requirements, learned, practice, hasManual,
    canLearn:ready && profile.entry, canComprehend:ready && !profile.entry, chance:odds.chance, chanceParts:odds.parts,
    risky:odds.risky, cost:profile.entry ? 0 : profile.rank.stones, prerequisiteXp,
    power:learned && !comprehensionEarly(player).includes(id) ? 1 : skillPower(odds.points, profile), fullAt:profile.entry ? null : pointsLabel(profile.full)};
}

// Chỉ gọi khi có thay đổi điểm, bài học hoặc cảnh giới.
export function availableSwordStudies(player) {
  return swordStudyOrder.filter(id => {
    const study = swordStudy(player, id);
    return study?.canLearn || study?.canComprehend;
  }).map(id => (skills.get(id) ?? swordPassives.find(skill => skill.id === id)).name);
}

// Cảm ngộ sau một trận luận kiếm hay qua cấm địa: thêm một lần Tâm Đắc cho bí kíp chưa ngộ, gần tầm tu vi nhất.
// most: cơ duyên chỉ đưa tới mức này, phần còn lại phải tự tham ngộ.
export const encounterInsight = Object.freeze({most:3, ahead:2});
export function gainInsight(player, odds, roll = Math.random) {
  if (roll() * 100 >= odds) return;
  const points = cultivationPoints(player.tier);
  const open = swordStudyOrder.filter(id => id !== domainSkillId && !manuals[id].profile.entry && !learnedSword(player, id) &&
    manuals[id].profile.gate <= points + encounterInsight.ahead && comprehensionInsight(player, id) < encounterInsight.most);
  if (!open.length) return;
  const id = open[Math.min(open.length - 1, Math.floor(roll() * open.length))];
  const state = (player.journeys ??= {})[comprehensionJourney] ??= {insight:{}};
  state.insight = {...state.insight, [id]:(state.insight?.[id] ?? 0) + 1};
  return {id, name:(skills.get(id) ?? swordPassives.find(skill => skill.id === id)).name, count:state.insight[id]};
}

function grantSwordSkill(player, id) {
  return skills.has(id) ? player.skillBook.learn(id, player.tier) : player.skillBook.sword.learnPassive(id);
}

// Máy chủ đã gieo thành công và lưu bản ghi: trình duyệt chỉ ghi nhận chiêu vào sổ.
export function acceptComprehendedSkill(player, id) {
  return Object.hasOwn(manuals, id) && !learnedSword(player, id) && grantSwordSkill(player, id);
}

// Học thẳng chỉ dành cho bí kíp nhập môn. Bí kíp khác phải Tham Ngộ (comprehendSwordSkill).
export function learnSwordSkill(player, id) {
  if (!swordStudy(player, id)?.canLearn) return false;
  return grantSwordSkill(player, id);
}

// Một lần Tham Ngộ. Khi chơi online, máy chủ gọi hàm này với số ngẫu nhiên của mình rồi lưu kết quả.
export function comprehendSwordSkill(player, id, {roll = Math.random, now = Date.now()} = {}) {
  const study = swordStudy(player, id);
  if (!study) return {ok:false, reason:'Không có bí kíp này.'};
  if (study.learned) return {ok:false, reason:'Đã lĩnh ngộ bí kíp này.'};
  // Màn hình đã ẩn nút, nhưng lệnh gửi thẳng lên máy chủ cũng phải bị chặn.
  if (id === domainSkillId) return {ok:false, reason:'Kiếm Vực chỉ học được bằng trận truyền thừa tại Tàng Vân Các.'};
  if (study.canLearn) return {ok:grantSwordSkill(player, id), success:true, chance:100, cost:0, learned:true};
  if (!study.hasManual) return {ok:false, reason:'Chưa có bí kíp. ' + study.requirements.find(r => r.kind === 'source' && !r.met)?.text};
  const result = rollComprehension(player, id, study.profile, {roll, now, prerequisiteXp:study.prerequisiteXp});
  if (result.ok && result.success) {
    const {material, count} = manuals[id].condition ?? {};
    if (material) player.equipment.materials[material] -= count;
    result.learned = grantSwordSkill(player, id);
  }
  return result;
}
