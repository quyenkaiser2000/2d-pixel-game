// 7 võ kỹ Kiếm Tu mới đã thiết kế, chưa chơi được. Có đủ hồ sơ Tham Ngộ để hiện trong cây kỹ năng.
// Khi dựng xong bộ máy chiêu, mỗi bộ chuyển sang skill-catalog.js và sword-study.js.
import {manualProfile} from './comprehension.js';

const design = (id, name, branch, profile, source, description, twist, extra = {}) =>
  Object.freeze({id, name, branch, kind:'active', profile, source, description, twist, ...extra});
const p = manualProfile;

export const swordDesigns = Object.freeze([
  design('han-suong-kiem-khi', 'Hàn Sương Kiếm Khí', 'kiem-thuat', p('hoang', 3, 3, 5, 6, ['thuy']), 'Rơi từ Băng Bức trong hang băng',
    'Chém hình quạt phía trước, làm chậm 30% trong 2 giây.',
    'Biến thể Băng Phong: đóng băng 0,5 giây thay vì làm chậm.'),
  design('kiem-lao-toa', 'Kiếm Lao Tỏa', 'kiem-tran', p('huyen', 2, 6, 9, 11, ['tho']), 'Tàn quyển 2 mảnh trong Tháp',
    'Tám thanh kiếm cắm thành lồng. Kẻ địch trong lồng không lướt ra được trong 2 giây.',
    'Hợp kích với Kiếm Vực: lồng hiện ngay khi trận khép.'),
  design('huyen-anh-kiem-tran', 'Huyễn Ảnh Kiếm Trận', 'kiem-tran', p('huyen', 3, 8, 10, 12, ['thuy']), 'Kỳ ngộ ẩn bên hồ Khe Trúc',
    'Gọi hai ảo ảnh đánh theo với 50% sát thương. Trúng đòn thì ảo ảnh vỡ.',
    'Ngồi thiền bên hồ lúc trăng tròn mới thấy bí kíp.'),
  design('cuu-u-toa-hon-tran', 'Cửu U Tỏa Hồn Trận', 'kiem-tran', p('thien', 2, 38, 46, 55, ['hoa']), 'Chưa rõ',
    'Chín cột kiếm khóa một vùng lớn. Kẻ địch bên trong không hồi Máu được.',
    'Người tham ngộ thất bại dễ tẩu hỏa hơn bình thường.'),
  design('liet-diem-tram', 'Liệt Diễm Trảm', 'trong-kiem', p('huyen', 1, 4, 7, 9, ['hoa']), 'Kỳ ngộ ở Sa Mạc lúc giữa trưa',
    'Bổ xuống để lại vệt lửa 3 giây, đốt mỗi 0,5 giây.',
    'Đốn ngộ hệ Hỏa: vệt lửa lan theo hướng gió.'),
  design('son-ha-nhat-kiem', 'Sơn Hà Nhất Kiếm', 'trong-kiem', p('dia', 1, 12, 18, 25, ['tho']), 'Truyền thừa ở Kiếm Trủng',
    'Tụ lực 2 giây rồi bổ nứt đất dài 300. Càng xa người ra chiêu càng mạnh.',
    'Tham ngộ ngay tại Kiếm Trủng được cộng tỷ lệ.'),
  design('vo-tuong-kiem', 'Vô Tướng Kiếm', 'ky-ngo', p('hoang', 1, 1, 6, 10), 'Ẩn',
    'Phẩm thấp nhưng sát thương tăng theo Chân khí còn lại. Không ai biết ai đã viết nó.',
    'Phẩm Hoàng giai Hạ phẩm mà mốc ngộ lại ở tầng 6.',
    {hidden:true, hint:'Hạ Tuyết Lang mà chỉ dùng Kiếm Khí.'})
]);
