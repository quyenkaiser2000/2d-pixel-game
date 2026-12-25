// Hồi II · Sổ trực bị cạo (Luyện Khí tầng 4–6): lời dẫn, chuyến săn và phần thưởng.
// Luật ghi bước nằm ở chapter-one.js, các trận trong cảnh riêng nằm ở src/story.
const sect = 'tong-mon';
const forest = 'rung-tuyet';
const lake = 'lien-vu';

// Linh thạch và nguyên liệu luyện đan thưởng một lần cho mỗi bước chính tuyến.
export const actTwoRewards = {token:12, unseal:10, posts:12, rescue:25, escort:20, ledger:15, wind:15};
export const actTwoGifts = {
  token:{herb:4, frost:1},
  unseal:{herb:4},
  posts:{core:2, 'bang-tam':2},
  rescue:{herb:8, core:4, frost:2, 'bang-tam':2},
  escort:{herb:4, core:2, 'bang-tam':2},
  ledger:{herb:4, frost:1},
  wind:{core:2, frost:1, 'bang-tam':1},
  'snow-silver':{'tuyet-lien':3, frost:2},
  'lake-channel':{'bang-tam':3},
  'seal-layers':{herb:6, core:2}
};

export const actTwoSteps = {
  token:{step:'snow-token', event:'token', title:'Lệnh bài dưới tuyết', map:forest, icon:'snow',
    objective:'Mạc Tầm chôn hộp tuần tra dưới gốc tùng sát suối Rừng Tuyết. Tuyết Lang Vương đang nằm giữ chỗ đó, hạ nó để lấy hộp.'},
  unseal:{step:'sect-unseal', event:'unseal', title:'Nét khắc ở góc bài', map:sect, icon:'scroll', pill:'giai-han',
    objective:'Mang Giải Hàn Đan tới gặp Thủ các Kỷ Tàng ở Tàng Vân Các để mở Lệnh Bài Khuyết.'},
  posts:{step:'lake-posts', event:'posts', title:'Cọc lũ mất dấu', map:lake, icon:'ice',
    objective:'Đến Liên Vụ Đàm, đánh đuổi yêu thú đang chiếm ba cọc báo lũ của đội tuần.'},
  rescue:{step:'lake-rescue', event:'rescue', title:'Ống tre trên cọc lũ', map:lake, icon:'ice',
    objective:'Mạc Tầm bị rễ giữ chân bên cọc lũ gãy ở Liên Vụ Đàm. Lội vào bãi rễ, hạ Thanh Đằng Yêu Tướng để cứu người.'},
  escort:{step:'lake-escort', event:'escort', title:'Dìu người qua bến vắng', map:lake, icon:'ice',
    objective:'Gặp Mạc Tầm bên cọc lũ gãy ở Liên Vụ Đàm rồi hộ tống người bị thương qua bến. Yêu thú sẽ chặn đường ba đợt.'},
  ledger:{step:'sect-ledger', event:'ledger', title:'Hai bản sổ cùng một giờ', map:sect, icon:'scroll',
    objective:'Gặp Thủ các Kỷ Tàng ở Tàng Vân Các. Ấn giả trong sổ trực đã hóa thành kiếm tu, đấu tay đôi và đánh tan nó.'},
  wind:{step:'sect-wind', event:'wind', title:'Một hơi giữa gió lạnh', map:sect, icon:'meditation',
    objective:'Gặp Hộ pháp Yến Thạch ở Trấn Uyên. Trụ giữa hàn khí, đánh tan năm đợt hàn linh để rèn kinh mạch.'}
};

// Bước hoàn thành trong cảnh riêng: chỉ ghi khi thắng cảnh đó, máy chủ giữ kết quả.
export const sceneEvents = ['token', 'rescue', 'escort', 'ledger', 'wind'];

/* Chuyến săn trên bản đồ chung, theo mã bước chính tuyến hoặc mã việc phụ. Hạ lần lượt từng bầy, đếm theo số con.
   place: chỗ của bầy đó, cleared: lời báo khi hạ xong bầy. auto: đủ số là xong, không phải quay lại bấm nhận. */
export const huntTasks = {
  'lake-posts':{auto:true, list:[
    {species:'thuy-tuc-oa', name:'Thủy Tức Oa', count:3, place:'quanh cọc lũ phía nam Liên Vụ Đàm', cleared:'Cọc lũ phía nam đã sạch bóng yêu thú. Bầy kế tiếp là Vụ Lân Ngư ở cọc giữa.'},
    {species:'vu-lan-ngu', name:'Vụ Lân Ngư', count:3, place:'quanh cọc lũ giữa đầm', cleared:'Cọc giữa đã trống. Mặt nước phía tây bắc cuộn lên: Liên Đàm Yêu Ngư đang quấn cọc cuối cùng.'},
    {species:'lien-dam-yeu-ngu', name:'Liên Đàm Yêu Ngư', count:1, place:'đang quấn cọc lũ thứ ba', cleared:'Dây báo trên ba cọc rung cùng một nhịp. Có người đang gõ vào cọc gãy ở đầu dòng.'}
  ]},
  'snow-silver':{list:[
    {species:'tuyet-dinh-tinh-anh', name:'Tuyết Đinh Tinh Anh', count:1, place:'ở Khe Hàn Sương', cleared:'Yêu thú canh hoa đã gục. Hái Ngân Tuyết Hoa trước khi con khác tới.'}
  ]},
  'lake-channel':{auto:true, list:[
    {species:'thanh-dang-trung', name:'Thanh Đằng Trùng', count:6, place:'ở Lạch sen cũ, phía bắc Liên Vụ Đàm', cleared:'Ổ trùng đã sạch. Bãi rễ mất nguồn nuôi, từ nay Thanh Đằng Yêu Tướng yếu đi một phần.'}
  ]},
  'seal-layers':{auto:true, list:[
    {species:'phu-anh', name:'Phù Ảnh', count:5, place:'ở Bãi Phù Tàn trong Rừng Tuyết', cleared:'Tàn phù đã thu đủ, đem về Tàng Vân Các đối với dấu trong sổ.'}
  ]}
};
