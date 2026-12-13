import {getSkillCatalog} from './skill-catalog.js';
import {cultivationTiers} from '../characters/cultivation-tiers.js';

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
  passive('thu-tran', 'Thủ Trận', 8, 'Kiếm Vực hoặc Lưỡng Nghi Hồi Kiếm đánh trúng hoàn 12 thể lực để lướt thoát vây.')
]);

const skills = new Map(getSkillCatalog('kiem-tu').map(skill => [skill.id, skill]));
const basics = 'kiem-khi';

export function swordRank(xp) {
  return masteryThresholds.findLastIndex(min => xp >= min) + 1;
}

export function swordQiCost(player, skill) {
  if (!skills.has(skill?.id) || !skill.qiCost) return skill?.qiCost ?? 0;
  const xp = player?.skillBook?.sword?.xp(skill.id) ?? 0;
  const discount = Number(xp >= masteryThresholds[2]) + Number(xp >= masteryThresholds[4]);
  return Math.max(0, skill.qiCost - discount);
}

export function staminaOnHit(rank) {
  return [0, 0, 1, 1, 2, 3][rank] ?? 0;
}

export function swordMastery(player, id) {
  const skill = skills.get(id);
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

// Bí kíp mở theo mốc hành trình hoặc bài luyện tương đương, kể cả với hồ sơ cũ bỏ qua nhập môn.
function manual(grade, source, practice, tier = 0, condition) {
  return {grade, source, practice, tier, condition};
}
const lesson = (flag, title, xp) => ({flag, title, id:basics, xp});
const train = (id, xp) => ({id, xp});
const manuals = {
  'kiem-khi':manual('Hoàng giai Hạ cấp', 'Kiếm sư Hứa An', 'Nối ba thức ở sân gỗ. Xuyên Tuyết trúng đích được thêm 1 điểm.'),
  'tang-phong-bo':manual('Hoàng giai Hạ cấp', 'Sân gỗ Tông Môn', 'Kéo đường lao qua một hàng mục tiêu.', 0, lesson('lesson-dash', 'Lướt qua sân gỗ', 5)),
  'kiem-khi-ho-the':manual('Huyền giai Hạ cấp', 'Bài luyện hộ thể', 'Chặn thành công một kỹ năng của đối thủ.', 1, train(basics, 8)),
  'luong-nghi-hoi-kiem':manual('Huyền giai Hạ cấp', 'Bí kíp Rừng Tuyết', 'Canh để hai mục tiêu cùng lọt vào trận.', 1, lesson('bridge', 'Qua cầu Rừng Tuyết', 15)),
  'linh-kiem-ho-than':manual('Huyền giai Trung cấp', 'Tàng Vân Các', 'Giữ mục tiêu trong tầm linh kiếm khi di chuyển.', 2, {work:'library-errand', title:'Mực son Tàng Vân', id:basics, xp:20}),
  'ngu-kiem-phi-hong':manual('Huyền giai Thượng cấp', 'Bài luyện ngự kiếm', 'Kéo vòng kiếm đón hướng di chuyển của đối thủ.', 2, train('tang-phong-bo', 10)),
  'kim-lang-phe':manual('Huyền giai Thượng cấp', 'Bí kíp Tuyết Lang', 'Đặt vòng đón trước khi Kim Lang khép hàm.', 3, lesson('wolf', 'Hạ Tuyết Lang', 60)),
  'kiem-vuc':manual('Huyền giai Thượng cấp', 'Thử luyện kiếm trận', 'Mở trận giữa cụm mục tiêu để luyện kiếm vực.', 3, train('luong-nghi-hoi-kiem', 15)),
  'thien-kiem-tram':manual('Địa giai Hạ cấp', 'Bia Thiên Kiếm', 'Chém trúng nửa gần của dải kiếm được thêm 1 điểm.', 4, train('ngu-kiem-phi-hong', 15)),
  'thien-kiem-liet-dia':manual('Địa giai Trung cấp', 'Truyền thừa Thiên Kiếm', 'Đặt tâm kiếm đúng lên mục tiêu được thêm 1 điểm.', 5, train('thien-kiem-tram', 15)),
  'nhat-kiem-cach-the':manual('Địa giai Hạ cấp', 'Kiếm quyết Cách Thế', 'Giữ để tụ lực, thả để lướt xuyên mục tiêu. Vết chém nổ sau khi dừng.', 2, train('tang-phong-bo', 15)),
  'kiem-dan-tinh-ha':manual('Địa giai Trung cấp', 'Kiếm trận Tinh Hà', 'Đặt tâm xoáy để gom địch trước khi phát nổ.', 3, train('luong-nghi-hoi-kiem', 15)),
  'van-kiem-quy-tong':manual('Địa giai Thượng cấp', 'Truyền thừa Vạn Kiếm', 'Giữ mục tiêu trong trận đến nhát thần kiếm cuối. Bốn đợt phi kiếm cùng tính một lần luyện.', 5, train('ngu-kiem-phi-hong', 60)),
  'dan-khi-quy-kiem':manual('Hoàng giai Trung cấp', 'Kiếm sư Hứa An', 'Gán vào ô tâm pháp rồi nối ba thức Kiếm Khí.', 0, lesson('lesson-sword', 'Ba thức liên hoàn', 3)),
  'dap-tuyet':manual('Hoàng giai Thượng cấp', 'Sân gỗ Tông Môn', 'Lướt sát địch rồi chém ngay.', 0, train('tang-phong-bo', 5)),
  'kiem-tam':manual('Địa giai Hạ cấp', 'Bia Thiên Kiếm', 'Giữ mục tiêu gần khi bổ kiếm.', 0, train('thien-kiem-tram', 10)),
  'kiem-anh':manual('Huyền giai Trung cấp', 'Tàng Vân Các', 'Nối đòn đánh thường sau nhát linh kiếm.', 0, train('linh-kiem-ho-than', 10)),
  'tu-khi':manual('Huyền giai Hạ cấp', 'Một kiếm, hai cọc', 'Thử một lần lao xuyên hai cọc.', 1, train('tang-phong-bo', 15)),
  'thu-tran':manual('Huyền giai Trung cấp', 'Thử luyện kiếm trận', 'Dựng kiếm trận để lấy sức thoát vây.', 0, train('luong-nghi-hoi-kiem', 10))
};

export const swordStudyOrder = Object.freeze(Object.keys(manuals));

export function swordStudy(player, id) {
  if (player?.classId !== 'kiem-tu' || !Object.hasOwn(manuals, id)) return;
  const {grade, source, practice, tier, condition} = manuals[id];
  const {skillBook:book} = player;
  const learned = skills.has(id) ? book.hasLearned(id) : book.sword.hasLearned(id);
  const requirements = [];
  if (tier) requirements.push({text:'Luyện Khí tầng ' + tier, met:cultivationTiers.findIndex(t => t.id === player.tier.id) >= tier - 1});
  if (condition) {
    const {flag, work, title, id:prerequisite, xp} = condition;
    const chapter = player.journeys?.['chuong-1'];
    const done = (flag && chapter?.flags?.includes(flag)) || (work && chapter?.work?.some(key => key.startsWith(work + '/')));
    const points = book.sword.xp(prerequisite);
    const text = (title ? title + ' hoặc ' : '') + skills.get(prerequisite).name + ' ' + Math.min(points, xp) + '/' + xp + ' điểm';
    requirements.push({text, met:Boolean(done || points >= xp)});
  }
  return {grade, source, requirements, canLearn:!learned && requirements.every(r => r.met), learned, practice};
}

// Chỉ gọi khi có thay đổi điểm, bài học hoặc cảnh giới.
export function availableSwordStudies(player) {
  return swordStudyOrder.filter(id => swordStudy(player, id)?.canLearn)
    .map(id => (skills.get(id) ?? swordPassives.find(skill => skill.id === id)).name);
}

export function learnSwordSkill(player, id) {
  if (!swordStudy(player, id)?.canLearn) return false;
  return skills.has(id) ? player.skillBook.learn(id, player.tier) : player.skillBook.sword.learnPassive(id);
}
