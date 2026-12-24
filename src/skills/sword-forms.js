// A form is chosen per loadout. Server snapshots and live archives use the same rules.
export const swordFormThreshold = 60;

function branch(id, name, description, trigger, reward) {
  return Object.freeze({id, name, description, trigger, reward});
}

function pair(focus, flow) {
  return Object.freeze([branch('focus', ...focus), branch('flow', ...flow)]);
}

const forms = new Map([
  ['kiem-khi', pair(
    ['Tụ Ý', 'Xuyên Tuyết trúng đích nhận thêm 10 Kiếm Ý.', 'finisher', 10],
    ['Hồi Khí', 'Xuyên Tuyết trúng đích hoàn thêm 2 chân khí.', 'finisher', 2])],
  ['tang-phong-bo', pair(
    ['Xuyên Phong', 'Lao xuyên hai mục tiêu nhận thêm 14 Kiếm Ý.', 'multiple', 14],
    ['Hồi Phong', 'Lao trúng đích rồi chém Kiếm Khí trong 3 giây để hoàn 5 chân khí.', 'follow', 5])],
  ['kiem-khi-ho-the', pair(
    ['Kiếm Cốt', 'Chặn được một chiêu nhận thêm 14 Kiếm Ý.', 'first', 14],
    ['Nạp Khí', 'Chặn được một chiêu hoàn 7 chân khí.', 'first', 7])],
  ['luong-nghi-hoi-kiem', pair(
    ['Lưỡng Cực', 'Đánh trúng hai mục tiêu nhận thêm 12 Kiếm Ý.', 'multiple', 12],
    ['Quy Nguyên', 'Nhịp trúng đầu tiên hoàn 4 chân khí.', 'first', 4])],
  ['linh-kiem-ho-than', pair(
    ['Kiếm Minh', 'Linh kiếm đầu tiên trúng đích nhận thêm 8 Kiếm Ý.', 'first', 8],
    ['Song Hành', 'Sau khi linh kiếm trúng đích lần đầu, chém Kiếm Khí trong 3 giây để hoàn 7 chân khí.', 'follow', 7])],
  ['ngu-kiem-phi-hong', pair(
    ['Truy Ảnh', 'Phi kiếm đầu tiên trúng đích nhận thêm 8 Kiếm Ý.', 'first', 8],
    ['Tán Hoa', 'Cả tràng trúng hai mục tiêu khác nhau hoàn 8 chân khí.', 'multiple', 8])],
  ['kim-lang-phe', pair(
    ['Phá Quân', 'Quét trúng đích nhận thêm 9 Kiếm Ý.', 'first', 9],
    ['Tảo Trận', 'Quét trúng hai mục tiêu hoàn 9 chân khí.', 'multiple', 9])],
  ['kiem-vuc', pair(
    ['Vạn Ảnh', 'Ghim trúng hai mục tiêu khác nhau nhận thêm 15 Kiếm Ý.', 'multiple', 15],
    ['Trận Nhãn', 'Nhịp trúng đầu tiên hoàn 6 chân khí.', 'first', 6])],
  ['thien-kiem-tram', pair(
    ['Cận Trảm', 'Bổ trúng nửa gần nhận thêm 12 Kiếm Ý.', 'precision', 12],
    ['Khai Sơn', 'Chém trúng hai mục tiêu hoàn 9 chân khí.', 'multiple', 9])],
  ['thien-kiem-liet-dia', pair(
    ['Phá Tâm', 'Giáng trúng tâm nhận thêm 14 Kiếm Ý.', 'precision', 14],
    ['Dư Chấn', 'Đánh trúng hai mục tiêu trong cùng lần giáng kiếm hoàn 9 chân khí.', 'multiple', 9])],
  ['tam-tai-phi-kiem', pair(
    ['Tam Quang', 'Phi kiếm đầu tiên trúng đích nhận thêm 8 Kiếm Ý.', 'first', 8],
    ['Hợp Khí', 'Phi kiếm trúng hai mục tiêu khác nhau hoàn 6 chân khí.', 'multiple', 6])],
  ['truy-tinh-kiem', pair(
    ['Truy Nguyệt', 'Nhát truy kích đầu tiên trúng đích nhận thêm 9 Kiếm Ý.', 'first', 9],
    ['Dẫn Tinh', 'Nhát truy kích đầu tiên trúng đích hoàn 5 chân khí.', 'first', 5])],
  ['thien-ha-dao-quyen', pair(
    ['Đại Triều', 'Đánh trúng hai mục tiêu nhận thêm 16 Kiếm Ý.', 'multiple', 16],
    ['Nghịch Lưu', 'Nhịp trúng đầu tiên hoàn 8 chân khí.', 'first', 8])],
  ['luu-tinh-kiem', pair(
    ['Xuyên Tinh', 'Đâm trúng hai mục tiêu nhận thêm 12 Kiếm Ý.', 'multiple', 12],
    ['Phi Tinh', 'Nhát trúng đầu tiên hoàn 3 chân khí.', 'first', 3])],
  ['phong-loi-bo-kiem', pair(
    ['Lôi Bộ', 'Nhát trúng đầu tiên nhận thêm 9 Kiếm Ý.', 'first', 9],
    ['Liên Lôi', 'Đánh trúng hai mục tiêu khác nhau hoàn 7 chân khí.', 'multiple', 7])],
  ['kinh-hong-nhat-thuan', pair(
    ['Hồng Quang', 'Chém trúng đích nhận thêm 13 Kiếm Ý.', 'first', 13],
    ['Vô Thanh', 'Chém trúng đích hoàn 7 chân khí.', 'first', 7])],
  ['ban-thach-kiem-the', pair(
    ['Thạch Tâm', 'Đỡ được đòn đầu tiên nhận thêm 10 Kiếm Ý.', 'first', 10],
    ['Trầm Khí', 'Đỡ được đòn đầu tiên hoàn 4 chân khí.', 'first', 4])],
  ['thuy-kinh-hoi-phong', pair(
    ['Minh Kính', 'Phản được đòn bắn nhận thêm 14 Kiếm Ý.', 'first', 14],
    ['Hồi Lan', 'Phản được đòn bắn hoàn 6 chân khí.', 'first', 6])],
  ['kim-cuong-tran-kiem', pair(
    ['Địa Chấn', 'Giáng trúng hai mục tiêu nhận thêm 15 Kiếm Ý.', 'multiple', 15],
    ['Trấn Tâm', 'Giáng trúng đích hoàn 7 chân khí.', 'first', 7])],
  ['kiem-quang-phan-hoa', pair(
    ['Quần Ảnh', 'Trúng hai mục tiêu khác nhau nhận thêm 14 Kiếm Ý.', 'multiple', 14],
    ['Tụ Quang', 'Chủ kiếm hoặc kiếm ảnh đầu tiên trúng đích hoàn 7 chân khí.', 'first', 7])],
  ['ban-menh-phi-kiem', pair(
    ['Kiếm Linh', 'Nhát đầu tiên trúng đích nhận thêm 14 Kiếm Ý.', 'first', 14],
    ['Dưỡng Kiếm', 'Nhát đầu tiên trúng đích hoàn 8 chân khí.', 'first', 8])],
  ['chu-thien-kiem-tran', pair(
    ['Chu Thiên', 'Đánh trúng hai mục tiêu nhận thêm 16 Kiếm Ý.', 'multiple', 16],
    ['Tuần Hoàn', 'Nhịp trúng đầu tiên hoàn 8 chân khí.', 'first', 8])],
  ['kiem-cuong-bat-hoai', pair(
    ['Cương Mãnh', 'Đỡ được đòn đầu tiên nhận thêm 14 Kiếm Ý.', 'first', 14],
    ['Cương Nhu', 'Đỡ được đòn đầu tiên hoàn 8 chân khí.', 'first', 8])],
  ['nhat-kiem-khai-thien', pair(
    ['Phá Thiên', 'Chém trúng hai mục tiêu nhận thêm 20 Kiếm Ý.', 'multiple', 20],
    ['Hồi Nguyên', 'Chém trúng đích hoàn 10 chân khí.', 'first', 10])],
  ['van-kiem-quy-tong', pair(
    ['Thiên Trụ', 'Thần kiếm mạnh hơn 20%, bốn đợt phi kiếm yếu đi 20%.'],
    ['Kiếm Vũ', 'Bốn đợt phi kiếm mạnh hơn 35%, thần kiếm yếu đi 20%.'])],
  ['nhat-kiem-cach-the', pair(
    ['Đoạn Không', 'Bấm nhanh giảm 10% sát thương, giữ đủ lực tăng 20%.'],
    ['Vô Ảnh', 'Bấm nhanh tăng 35% sát thương, giữ đủ lực giảm 12%.'])],
  ['kiem-dan-tinh-ha', pair(
    ['Tinh Bạo', 'Vụ nổ mạnh hơn 18%, lực hút giảm 25%.'],
    ['Hấp Tinh', 'Lực hút tăng 30%, sát thương vụ nổ giảm 10%.'])]
]);

const ultimates = new Map([
  ['van-kiem-quy-tong', 'Thiên Môn · Thần kiếm kết trận gây thêm 50% sát thương.'],
  ['nhat-kiem-cach-the', 'Phá Giới · Vết chém phát nổ gây thêm 50% sát thương theo mức tụ lực.'],
  ['kiem-dan-tinh-ha', 'Thiên Hà · Tăng 25% lực hút và 40% sát thương vụ nổ.']
]);

export const swordForms = id => forms.get(id) ?? [];
export const swordUltimate = id => ultimates.get(id);

export function swordForm(archive, id) {
  if (!forms.has(id)) return null;
  if (typeof archive?.form === 'function') return archive.form(id);
  if (!(archive?.mastery?.[id] >= swordFormThreshold)) return null;
  const chosen = archive.forms?.[id];
  return chosen === 'focus' || chosen === 'flow' ? chosen : null;
}

export function swordFormReward(archive, event, branchId) {
  if (swordForm(archive, event.skill) !== branchId) return;
  const choice = forms.get(event.skill)[branchId === 'focus' ? 0 : 1];
  if (!choice.trigger) return;
  if (choice.trigger === 'follow' ? event.first : event[choice.trigger]) return choice;
}

// Damage and displacement must match in the preview, local combat and server simulation.
export function swordArtMultiplier({action, form, empowered, charge=0}, multiplier, final) {
  const focus = form === 'focus', flow = form === 'flow';
  if (action === 'myriad-swords') {
    const scale = final ? (focus ? 1.2 : flow ? .8 : 1) : (focus ? .8 : flow ? 1.35 : 1);
    return multiplier * scale * (empowered && final ? 1.5 : 1);
  }
  if (action === 'rift-slash') {
    const held = Math.max(0, Math.min(1, charge));
    const scale = focus ? .9 + .3 * held : flow ? 1.35 - .47 * held : 1;
    return multiplier * scale * (empowered ? 1.5 : 1);
  }
  if (action === 'star-vortex') {
    return multiplier * (focus ? 1.18 : flow ? .9 : 1) * (empowered ? 1.4 : 1);
  }
  return multiplier;
}

export function vortexPullScale({form, empowered}) {
  return (form === 'focus' ? .75 : form === 'flow' ? 1.3 : 1) * (empowered ? 1.25 : 1);
}
