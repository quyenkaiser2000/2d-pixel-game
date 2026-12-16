// 15 võ kỹ Kiếm Tu mới đã thiết kế, chưa chơi được. Có đủ hồ sơ Tham Ngộ để hiện trong cây kỹ năng.
// Khi dựng xong bộ máy chiêu, mỗi bộ chuyển sang skill-catalog.js và sword-study.js.
import {manualProfile} from './comprehension.js';

const design = (id, name, branch, profile, source, description, twist, extra = {}) =>
  Object.freeze({id, name, branch, kind:'active', profile, source, description, twist, ...extra});
const p = manualProfile;

export const swordDesigns = Object.freeze([
  design('luu-tinh-kiem', 'Lưu Tinh Kiếm', 'kiem-thuat', p('hoang', 2, 2, 3, 4, ['kim']), 'Tàng Vân Các, tầng hai',
    'Ba nhát đâm chớp nhoáng theo hướng ngắm. Nhát thứ ba xuyên qua mục tiêu đầu tiên.',
    'Đốn ngộ hệ Kim: nhát thứ ba nổ thành mảnh kiếm.'),
  design('han-suong-kiem-khi', 'Hàn Sương Kiếm Khí', 'kiem-thuat', p('hoang', 3, 3, 5, 6, ['thuy']), 'Rơi từ Băng Bức trong hang băng',
    'Chém hình quạt phía trước, làm chậm 30% trong 2 giây.',
    'Biến thể Băng Phong: đóng băng 0,5 giây thay vì làm chậm.'),
  design('phong-loi-bo-kiem', 'Phong Lôi Bộ Kiếm', 'kiem-thuat', p('huyen', 2, 6, 8, 10, ['kim']), 'Tàn quyển 3 mảnh từ thủ lĩnh Rừng Tuyết',
    'Lướt ba lần liên tiếp. Mỗi lần để lại một tia lôi nảy sang mục tiêu gần nhất.',
    'Học từ tàn quyển 2/3 chỉ lướt được hai lần.'),
  design('kinh-hong-nhat-thuan', 'Kinh Hồng Nhất Thuấn', 'kiem-thuat', p('dia', 2, 15, 22, 30, ['kim']), 'Kỳ ngộ ẩn',
    'Thoắt hiện sau lưng mục tiêu đang khóa, nhát chém chắc chắn chí mạng.',
    'Không ai thấy bí kíp này hai lần ở cùng một nơi.'),
  design('tam-tai-phi-kiem', 'Tam Tài Phi Kiếm', 'ngu-kiem', p('hoang', 2, 2, 4, 5, ['moc']), 'Kiếm sư Hứa An',
    'Ba phi kiếm xoay quanh người 6 giây, tự lao vào kẻ địch đến gần.',
    'Đốn ngộ hệ Mộc: mỗi thanh trúng đích hồi một chút Máu.'),
  design('truy-tinh-kiem', 'Truy Tinh Kiếm', 'ngu-kiem', p('huyen', 1, 4, 6, 8, ['kim']), 'Người bán dạo ở Vọng Triều (có thể là Ngụy bản)',
    'Phi kiếm đuổi theo mục tiêu đang khóa. Trúng ba lần liên tiếp thì dấu kiếm phát nổ.',
    'Ngụy bản học ra chiêu đuổi sai mục tiêu, hiếm khi ngộ ngược thành chiêu đuổi hai mục tiêu.'),
  design('thien-ha-dao-quyen', 'Thiên Hà Đảo Quyển', 'ngu-kiem', p('thien', 1, 32, 40, 45, ['thuy']), 'Truyền thừa Thiên giai',
    'Ngàn phi kiếm cuộn như sông trong 5 giây, đẩy lùi mọi kẻ địch trên đường.',
    'Chỉ hiện trong cây khi đã lĩnh ngộ một bộ Địa giai.'),
  design('kiem-lao-toa', 'Kiếm Lao Tỏa', 'kiem-tran', p('huyen', 2, 6, 9, 11, ['tho']), 'Tàn quyển 2 mảnh trong Tháp',
    'Tám thanh kiếm cắm thành lồng. Kẻ địch trong lồng không lướt ra được trong 2 giây.',
    'Hợp kích với Kiếm Vực: lồng hiện ngay khi trận khép.'),
  design('huyen-anh-kiem-tran', 'Huyễn Ảnh Kiếm Trận', 'kiem-tran', p('huyen', 3, 8, 10, 12, ['thuy']), 'Kỳ ngộ ẩn bên hồ Khe Trúc',
    'Gọi hai ảo ảnh đánh theo với 50% sát thương. Trúng đòn thì ảo ảnh vỡ.',
    'Ngồi thiền bên hồ lúc trăng tròn mới thấy bí kíp.'),
  design('cuu-u-toa-hon-tran', 'Cửu U Tỏa Hồn Trận', 'kiem-tran', p('thien', 2, 38, 46, 55, ['hoa']), 'Chưa rõ',
    'Chín cột kiếm khóa một vùng lớn. Kẻ địch bên trong không hồi Máu được.',
    'Người tham ngộ thất bại dễ tẩu hỏa hơn bình thường.'),
  design('ban-thach-kiem-the', 'Bàn Thạch Kiếm Thế', 'ho-kiem', p('hoang', 3, 3, 5, 7, ['tho']), 'Bài luyện hộ thể',
    'Giữ thế kiếm tối đa 2 giây, giảm 40% sát thương nhận vào. Thả ra phản lại một nửa phần đã đỡ.',
    'Đốn ngộ hệ Thổ: thả thế kiếm làm choáng 0,5 giây.'),
  design('thuy-kinh-hoi-phong', 'Thủy Kính Hồi Phong', 'ho-kiem', p('huyen', 2, 6, 9, 11, ['thuy']), 'Sư phụ lang thang truyền',
    'Trong 0,6 giây, phản lại một phi kiếm hoặc đòn bắn về phía người ra chiêu.',
    'Qua thử thách của sư phụ được cộng 30% tỷ lệ tham ngộ.'),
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
