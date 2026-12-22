// Cây kỹ năng: hàng là nhánh (lối đánh), cột là phẩm giai. Không gắn cứng với cảnh giới:
// mỗi nút mang hồ sơ Tham Ngộ riêng (ngưỡng thử, mốc ngộ) nên Luyện Khí vẫn thấy được bộ Huyền giai dễ ngộ.
// Chỉ chứa dữ liệu hiển thị và đường nối. Điều kiện thật nằm ở sword-study.js, foundation-skills.js, comprehension.js.
import {foundationSkills} from './foundation-skills.js';
import {manualProfile} from './comprehension.js';
import {skillGrades} from './skill-grades.js';
import {daoSkills} from './dao-catalog.js';
import {swordManualProfile, swordPassives} from './sword-study.js';
import {swordDesigns} from './sword-designs.js';

const column = (gradeId, open) => {
  const grade = skillGrades.find(item => item.id === gradeId);
  return Object.freeze({id:gradeId, label:grade.name, color:grade.color, open});
};
// Cột theo giai. Tiên và Thần giai để trống, gấp lại tới khi có bí kíp.
export const skillTreeColumns = Object.freeze([
  column('hoang', true), column('huyen', true), column('dia', true), column('thien', true), column('tien', false), column('than', false)
]);
const columnOrder = new Map(skillTreeColumns.map(({id}, index) => [id, index]));

export const cultivationPaths = Object.freeze([
  Object.freeze({id:'can-co', name:'Căn Cơ', open:true, note:'Kỹ năng nền tảng dùng cho mọi loại tu. Thụ động luôn bật.'}),
  Object.freeze({id:'kiem-tu', name:'Kiếm Tu', open:true, note:'Sáu nhánh võ kỹ và một nhánh tâm pháp. Mỗi bí kíp có độ khó riêng.'}),
  Object.freeze({id:'the-tu', name:'Thể Tu', open:false, note:'Chưa khai mở.'}),
  Object.freeze({id:'phu-tu', name:'Phù Tu', open:false, note:'Chưa khai mở.'})
]);

// status: live = chơi được, designed = đã thiết kế đủ (sword-designs.js), planned = mới có tên, sealed = cảnh giới chưa khai mở.
// requires: nút đi trước (vẽ đường nối). order: thứ tự phẩm để kiểm đường nối không đi ngược.
function place(id, name, status, requires, profile, extra = {}) {
  return Object.freeze({id, name, status, requires:Object.freeze(requires), profile, rank:profile.rank,
    column:profile.rank.grade, order:profile.rank.order, gate:profile.gate, ...extra});
}
const node = (id, name, requires = []) => {
  const profile = swordManualProfile(id);
  if (!profile) throw new Error(`Thiếu bí kíp cho ${id}`);
  return place(id, name, 'live', requires, profile);
};
// Chiêu mới có tên: phẩm suy từ tầng dự kiến. Tầng 1–2 Hoàng Hạ ... tầng 10 Huyền Thượng.
const plannedRank = level => level <= 2 ? ['hoang', 1] : level <= 4 ? ['hoang', 2] : level <= 6 ? ['hoang', 3]
  : level <= 8 ? ['huyen', 1] : level === 9 ? ['huyen', 2] : ['huyen', 3];
const planned = (id, name, level, requires = [], rank = plannedRank(level)) =>
  place(id, name, 'planned', requires, manualProfile(rank[0], rank[1], level, level + 2, level + 4));
// Chiêu của cảnh giới chưa mở: Địa giai, ngưỡng Trúc Cơ.
const sealed = (id, name) => place(id, name, 'sealed', [], manualProfile('dia', 1, 11, 15, 20), {realm:'Trúc Cơ'});
const designed = id => {
  const item = swordDesigns.find(entry => entry.id === id);
  return place(item.id, item.name, 'designed', [], item.profile, {design:item});
};
// Trong mỗi đạo, tầng sau nối với chính chiêu đã học ở tầng trước.
function daoNodes(dao) {
  return daoSkills.filter(skill => skill.dao === dao)
    .map(({id, name}, i, chain) => node(id, name, i ? [chain[i - 1].id] : []));
}
const designsFor = branchId => swordDesigns.filter(item => item.branch === branchId).map(item => designed(item.id));
const branch = (id, name, role, nodes) => Object.freeze({id, name, role,
  nodes:Object.freeze([...nodes].sort((a, b) => a.order - b.order || a.gate - b.gate))});

export const swordTree = Object.freeze([
  branch('kiem-thuat', 'Kiếm Thuật', 'Cận chiến, cơ động', [
    node('kiem-khi', 'Kiếm Khí'),
    node('tang-phong-bo', 'Phá Phong Kiếm'),
    planned('doan-mach-kiem', 'Đoạn Mạch Kiếm', 2, ['kiem-khi']),
    node('nhat-kiem-cach-the', 'Nhất Kiếm Cách Thế', ['tang-phong-bo']),
    planned('luu-van-tam-diep', 'Lưu Vân Tam Điệp', 4, ['tang-phong-bo']),
    planned('nhat-tuyen-doan-giang', 'Nhất Tuyến Đoạn Giang', 9, ['nhat-kiem-cach-the'], ['huyen', 3]),
    planned('phan-quang-hoa-anh', 'Phân Quang Hóa Ảnh', 10, ['nhat-tuyen-doan-giang'], ['dia', 1]),
    sealed('kiem-quang-phan-hoa', 'Kiếm Quang Phân Hóa'),
    ...daoNodes('anh'),
    ...designsFor('kiem-thuat')
  ]),
  branch('ngu-kiem', 'Ngự Kiếm', 'Phi kiếm, tầm xa', [
    planned('phi-kiem-thuat', 'Phi Kiếm Thuật', 1),
    node('linh-kiem-ho-than', 'Linh Kiếm Hộ Thân'),
    node('ngu-kiem-phi-hong', 'Ngự Kiếm Phi Hồng', ['tang-phong-bo']),
    planned('ngu-kiem-phi-hanh', 'Ngự Kiếm Phi Hành', 4, ['phi-kiem-thuat']),
    planned('truy-hon-kiem', 'Truy Hồn Kiếm', 6, ['linh-kiem-ho-than'], ['huyen', 2]),
    node('van-kiem-quy-tong', 'Vạn Kiếm Quy Tông', ['ngu-kiem-phi-hong']),
    planned('kiem-ha-bon-luu', 'Kiếm Hà Bôn Lưu', 9, ['truy-hon-kiem'], ['huyen', 3]),
    sealed('ban-menh-phi-kiem', 'Bản Mệnh Phi Kiếm'),
    ...daoNodes('khi'),
    ...designsFor('ngu-kiem')
  ]),
  branch('kiem-tran', 'Kiếm Trận', 'Vùng, khống chế', [
    node('luong-nghi-hoi-kiem', 'Lưỡng Nghi Hồi Kiếm'),
    planned('toa-phong-an', 'Tỏa Phong Ấn', 4, ['luong-nghi-hoi-kiem'], ['huyen', 1]),
    node('kiem-vuc', 'Kiếm Vực', ['luong-nghi-hoi-kiem']),
    node('kiem-dan-tinh-ha', 'Kiếm Dẫn Tinh Hà', ['luong-nghi-hoi-kiem']),
    planned('tu-tuong-kiem-tran', 'Tứ Tượng Kiếm Trận', 8, ['kiem-vuc'], ['huyen', 3]),
    planned('bat-quai-me-tung-tran', 'Bát Quái Mê Tung Trận', 10, ['tu-tuong-kiem-tran'], ['dia', 1]),
    sealed('chu-thien-kiem-tran', 'Chu Thiên Kiếm Trận'),
    ...designsFor('kiem-tran')
  ]),
  branch('ho-kiem', 'Hộ Kiếm', 'Phòng thủ, phản đòn', [
    node('kiem-khi-ho-the', 'Kiếm Khí Hộ Thể', ['kiem-khi']),
    planned('phan-phong-thuc', 'Phản Phong Thức', 3, ['kiem-khi-ho-the'], ['hoang', 3]),
    planned('hoanh-kiem-doan-luu', 'Hoành Kiếm Đoạn Lưu', 5, ['phan-phong-thuc'], ['huyen', 1]),
    planned('kiem-tam-bat-dong', 'Kiếm Tâm Bất Động', 7, ['hoanh-kiem-doan-luu'], ['huyen', 2]),
    planned('kiem-cuong-phan-chan', 'Kiếm Cương Phản Chấn', 10, ['kiem-tam-bat-dong']),
    sealed('kiem-cuong-bat-hoai', 'Kiếm Cương Bất Hoại'),
    ...daoNodes('cuong'),
    ...designsFor('ho-kiem')
  ]),
  branch('trong-kiem', 'Trọng Kiếm', 'Bổ mạnh, dồn sát thương', [
    planned('liet-thach-thuc', 'Liệt Thạch Thức', 2, ['kiem-khi']),
    node('thien-kiem-tram', 'Thiên Kiếm Trảm', ['ngu-kiem-phi-hong']),
    node('thien-kiem-liet-dia', 'Thiên Kiếm Liệt Địa', ['thien-kiem-tram']),
    planned('kiem-pha-thuong-khung', 'Kiếm Phá Thương Khung', 12, ['thien-kiem-liet-dia'], ['dia', 2]),
    sealed('nhat-kiem-khai-thien', 'Nhất Kiếm Khai Thiên'),
    ...designsFor('trong-kiem')
  ]),
  branch('ky-ngo', 'Kỳ Ngộ', 'Chiêu từ thủ lĩnh và khám phá', [
    node('kim-lang-phe', 'Hoành Tảo Thiên Quân'),
    planned('bang-phach-kiem', 'Băng Phách Kiếm', 5),
    planned('hoa-lien-kiem', 'Hỏa Liên Kiếm', 7),
    ...designsFor('ky-ngo')
  ]),
  branch('tam-phap', 'Tâm Pháp', 'Thụ động, 3 ô', [
    ...swordPassives.map(({id, name}) => node(id, name)),
    planned('phong-nhan', 'Phong Nhận', 3),
    planned('hau-phat-che-nhan', 'Hậu Phát Chế Nhân', 4),
    planned('linh-kiem-thong-tam', 'Linh Kiếm Thông Tâm', 5),
    planned('tran-tam-kien-co', 'Trận Tâm Kiên Cố', 6),
    planned('trong-kiem-vo-phong', 'Trọng Kiếm Vô Phong', 6),
    planned('quy-nhat-kiem-y', 'Quy Nhất Kiếm Ý', 7),
    planned('kiem-tam-thong-minh', 'Kiếm Tâm Thông Minh', 8),
    planned('vo-nga-kiem-y', 'Vô Ngã Kiếm Ý', 10),
    sealed('o-tam-phap-4', 'Ô tâm pháp thứ 4'),
    ...designsFor('tam-phap')
  ])
]);

const foundationRequires = {'truy-phong-bo':['khinh-than-thuat'], 'co-ban-boi-nguyen':['linh-khi-ho-thuan'],
  'hoi-xuan-thuat':['dieu-tuc-phap'], 'than-thuc-tao-quet':['linh-muc-thuat']};
const foundationLive = ids => ids.map(id => node(id, foundationSkills.find(item => item.id === id).name, foundationRequires[id]));
// Ngũ Hành Quy Nguyên mở khi thức tỉnh đủ năm linh căn, không qua Tham Ngộ.
const convergence = (requires) => place('ngu-hanh-quy-nguyen', 'Ngũ Hành Quy Nguyên', 'live', requires, manualProfile('hoang', 3, 3, 3, 3));

export const foundationTree = Object.freeze([
  branch('than-phap', 'Thân Pháp', 'Di chuyển', [
    ...foundationLive(['khinh-than-thuat', 'truy-phong-bo']),
    planned('thuan-bo', 'Thuấn Bộ', 5, ['truy-phong-bo'])
  ]),
  branch('dieu-tuc', 'Điều Tức', 'Hồi phục', [
    ...foundationLive(['dieu-tuc-phap', 'hoi-xuan-thuat']),
    planned('ngung-than-quyet', 'Ngưng Thần Quyết', 6, ['hoi-xuan-thuat'])
  ]),
  branch('ho-than', 'Hộ Thân', 'Chống chịu', foundationLive(['linh-khi-ho-thuan', 'co-ban-boi-nguyen'])),
  branch('than-thuc', 'Thần Thức', 'Do thám', foundationLive(['linh-muc-thuat', 'than-thuc-tao-quet'])),
  branch('ngu-hanh', 'Ngũ Hành', 'Theo linh căn', [
    planned('kim-quang-pha', 'Kim Quang Phá', 3),
    planned('moc-linh-hoi-sinh', 'Mộc Linh Hồi Sinh', 3),
    planned('thuy-kinh-thuat', 'Thủy Kính Thuật', 3),
    planned('hoa-cau-thuat', 'Hỏa Cầu Thuật', 3),
    planned('tho-thuan-thuat', 'Thổ Thuẫn Thuật', 3),
    convergence(['kim-quang-pha', 'moc-linh-hoi-sinh', 'thuy-kinh-thuat', 'hoa-cau-thuat', 'tho-thuan-thuat'])
  ])
]);

export function skillTreeFor(pathId) {
  if (pathId === 'kiem-tu') return swordTree;
  if (pathId === 'can-co') return foundationTree;
  return Object.freeze([]);
}

export function skillTreeNodes(pathId) {
  return skillTreeFor(pathId).flatMap(item => item.nodes.map(entry => ({...entry, branch:item.id})));
}
