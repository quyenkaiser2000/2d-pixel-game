// Võ kỹ Trúc Cơ tung ra gần như không khựng người, dồn cả bộ vào một đối thủ thì trận tỷ thí quá ngắn.
const foundationDuelPower = .8;
const duelNote = `Lên người chơi chỉ còn ${foundationDuelPower * 100}% uy lực.`;

// Tầm theo điểm ảnh trong bản đồ, hồi chiêu theo giây. Mỗi dòng sát thương là một loại đòn.
function skill(dao, daoLevel, id, name, qiCost, cooldown, range, description, stages = []) {
  return Object.freeze({id, name, action:id, kind:'active', icon:id, dao, daoLevel, qiCost, cooldown,
    ...(!dao && stages.length && {duelPower:foundationDuelPower}),
    effect:Object.freeze({range}), description:!dao && stages.length ? `${description} ${duelNote}` : description, damageStages:Object.freeze(stages.map(stage => Object.freeze(stage)))});
}

export const daoSkills = Object.freeze([
  skill('khi', 1, 'tam-tai-phi-kiem', 'Tam Tài Phi Kiếm', 14, 9, 175,
    'Gọi ba phi kiếm hộ thân trong 6 giây. Từng thanh tự lao vào địch trong tầm.', [
      {name:'Phi kiếm ×3', count:3, damageMultiplier:1.05, description:'Mỗi thanh đánh một lần.'}
    ]),
  skill('khi', 2, 'truy-tinh-kiem', 'Truy Tinh Kiếm', 18, 11, 200,
    'Phóng phi kiếm đuổi theo mục tiêu. Ba nhát cùng trúng một địch sẽ kích nổ dấu kiếm.', [
      {name:'Truy kích ×3', count:3, damageMultiplier:.65, description:'Phi kiếm truy đuổi cùng một mục tiêu.'},
      {name:'Tinh bạo', damageMultiplier:1.85, description:'Dấu kiếm phát nổ sau nhát thứ ba.'}
    ]),
  skill('khi', 3, 'thien-ha-dao-quyen', 'Thiên Hà Đảo Quyển', 34, 36, 210,
    'Dòng kiếm theo bước chân trong 5 giây, giữ hướng phóng ban đầu và đẩy lùi địch trên đường kiếm.', [
      {name:'Kiếm triều ×10', count:10, damageMultiplier:.72, description:'Mỗi nhịp đánh các mục tiêu còn trong dòng kiếm.'}
    ]),

  skill('anh', 1, 'luu-tinh-kiem', 'Lưu Tinh Kiếm', 11, 6, 86,
    'Đâm nhanh ba nhát theo hướng ngắm. Nhát cuối xuyên qua hàng địch.', [
      {name:'Liên kích ×3', count:3, damageMultiplier:.9, description:'Hai nhát đầu dừng ở mục tiêu gần nhất.'}
    ]),
  skill('anh', 2, 'phong-loi-bo-kiem', 'Phong Lôi Bộ Kiếm', 19, 13, 168,
    'Lướt ba bước liên tiếp, chém địch trên đường. Mỗi bước có thể truyền một tia sét sang địch gần bên.', [
      {name:'Lướt chém ×3', count:3, damageMultiplier:.85, description:'Mỗi bước lướt đánh một lần.'},
      {name:'Lôi điện ×3', count:3, damageMultiplier:.4, description:'Mỗi bước truyền tối đa một tia sét.'}
    ]),
  skill('anh', 3, 'kinh-hong-nhat-thuan', 'Kinh Hồng Nhất Thuấn', 26, 25, 164,
    'Thoắt hiện sau lưng địch rồi tung một nhát chí mạng. Ưu tiên mục tiêu đang khóa.', [
      {name:'Nhất thuấn', damageMultiplier:3.8, description:'Uy lực trước khi tính chí mạng.'}
    ]),

  skill('cuong', 1, 'ban-thach-kiem-the', 'Bàn Thạch Kiếm Thế', 12, 9, 0,
    'Vào thế trong 2 giây, giảm 40% sát thương và phản lại ngay một nửa phần đã đỡ. Bấm lần nữa để thoát thế sớm.'),
  skill('cuong', 2, 'thuy-kinh-hoi-phong', 'Thủy Kính Hồi Phong', 12, 8, 0,
    'Dựng gương nước trong 0,6 giây. Phản lại đòn bắn đầu tiên về phía kẻ ra chiêu.'),
  skill('cuong', 3, 'kim-cuong-tran-kiem', 'Kim Cương Trấn Kiếm', 24, 22, 105,
    'Giáng kiếm xuống đất, tiêu hết Cương Khí để đánh địch quanh người. Mỗi tầng tăng 10% sát thương.', [
      {name:'Trấn kiếm', damageMultiplier:3.2, description:'Uy lực trước khi cộng Cương Khí.'}
    ]),

  // Võ kỹ Trúc Cơ: không thuộc đạo nào nên chọn đạo gì cũng dùng được.
  skill(null, 0, 'kiem-quang-phan-hoa', 'Kiếm Quang Phân Hóa', 26, 14, 190,
    'Phóng một thanh kiếm sáng theo hướng ngắm. Chạm địch hoặc hết tầm thì tách thành 6 kiếm ảnh, tự tìm địch quanh chỗ tách. ' +
    'Mỗi địch trúng tối đa 2 kiếm ảnh, nên càng đông địch càng mạnh.', [
      {name:'Chủ kiếm', damageMultiplier:2.2, description:'Trúng địch đầu tiên trên đường bay.'},
      {name:'Kiếm ảnh ×6', count:6, damageMultiplier:1.3, description:'Chia đều cho địch gần chỗ tách, mỗi địch tối đa 2.'}
    ]),
  skill(null, 0, 'ban-menh-phi-kiem', 'Bản Mệnh Phi Kiếm', 30, 30, 190,
    'Gọi phi kiếm bản mệnh bay theo người trong 12 giây. Cứ 0,8 giây kiếm tự lao vào địch gần nhất, ' +
    'trong lúc đó vẫn di chuyển và ra chiêu khác như thường.', [
      {name:'Phi kiếm ×15', count:15, damageMultiplier:.55, description:'Mỗi 0,8 giây một nhát.'}
    ]),
  skill(null, 0, 'chu-thien-kiem-tran', 'Chu Thiên Kiếm Trận', 34, 28, 180,
    'Dựng kiếm trận tại điểm chọn trong 4 giây. Mỗi nhịp gây sát thương và kéo địch về tâm trận, khi khép trận thì nổ. ' +
    'Boss không bị kéo.', [
      {name:'Kiếm khí ×8', count:8, damageMultiplier:.8, description:'Mỗi nửa giây trong trận.'},
      {name:'Khép trận', damageMultiplier:2.5, description:'Nhịp cuối, trúng địch còn trong trận.'}
    ]),
  skill(null, 0, 'kiem-cuong-bat-hoai', 'Kiếm Cương Bất Hoại', 30, 30, 0,
    'Vận kiếm cương thành khiên bằng 20% Máu tối đa trong 5 giây, phản lại 30% phần khiên đỡ được. ' +
    'Khiên cạn thì vỡ. Không dùng cùng lúc với Bàn Thạch Kiếm Thế hoặc Thủy Kính Hồi Phong.'),
  skill(null, 0, 'nhat-kiem-khai-thien', 'Nhất Kiếm Khai Thiên', 45, 60, 230,
    'Tụ lực gần 1 giây rồi bổ một kiếm dọc đường thẳng trước mặt. Đường kiếm hiện sẵn trên đất nên đối thủ có thể né, ' +
    'hãy ra chiêu khi địch bị khống chế.', [
      {name:'Khai thiên', damageMultiplier:13, description:'Trúng mọi địch trên đường kiếm.'}
    ])
]);
