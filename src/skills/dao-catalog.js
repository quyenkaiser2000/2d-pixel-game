// Tầm theo điểm ảnh trong bản đồ, hồi chiêu theo giây. Mỗi dòng sát thương là một loại đòn.
function skill(dao, daoLevel, id, name, qiCost, cooldown, range, description, stages = []) {
  return Object.freeze({id, name, action:id, kind:'active', icon:id, dao, daoLevel, qiCost, cooldown,
    effect:Object.freeze({range}), description, damageStages:Object.freeze(stages.map(stage => Object.freeze(stage)))});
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
    ])
]);
