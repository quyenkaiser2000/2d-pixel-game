// Hồi II · Sổ trực bị cạo (Luyện Khí tầng 4–6): lời dẫn, dấu vết và phần thưởng.
// Luật ghi bước nằm ở chapter-one.js, câu đố ở act-two-puzzles.js, trận riêng ở src/story.
const sect = 'tong-mon';
const forest = 'rung-tuyet';
const lake = 'lien-vu';

// Linh thạch và nguyên liệu luyện đan thưởng một lần cho mỗi bước chính tuyến.
export const actTwoRewards = {token:12, rubbing:10, posts:12, rescue:25};
export const actTwoGifts = {
  token:{herb:4, frost:1},
  rubbing:{herb:4},
  posts:{core:2, 'bang-tam':2},
  rescue:{herb:8, core:4, frost:2, 'bang-tam':2}
};

export const actTwoSteps = {
  token:{step:'snow-token', event:'token', title:'Lệnh bài dưới tuyết', map:forest, icon:'snow',
    objective:'Trở lại Rừng Tuyết, lần theo dấu Mạc Tầm bên bờ suối và tìm hộp tuần tra bị vùi.'},
  rubbing:{step:'sect-rubbing', event:'rubbing', title:'Nét khắc ở góc bài', map:sect, icon:'scroll',
    objective:'Đưa Lệnh Bài Khuyết cho Thủ các Kỷ Tàng ở Tàng Vân Các để dập ấn và đọc nét khắc ở góc khuyết.'},
  posts:{step:'lake-posts', event:'posts', title:'Cọc lũ mất dấu', map:lake, icon:'ice',
    objective:'Đến Liên Vụ Đàm tìm ba cọc báo lũ của đội tuần.'},
  rescue:{step:'lake-rescue', event:'rescue', title:'Ống tre trên cọc lũ', map:lake, icon:'ice',
    objective:'Mạc Tầm bị rễ giữ chân bên cọc lũ gãy ở Liên Vụ Đàm. Lội vào bãi rễ cứu người: đánh tan Thanh Đằng Yêu Tướng, hoặc mở lạch nước dụ nó về ổ.'}
};

// Bước hoàn thành trong cảnh riêng: chỉ ghi khi thắng cảnh đó, máy chủ giữ kết quả.
export const sceneEvents = ['rescue'];

// Bước phải xem đủ dấu vết trước khi chốt. `ordered`: dấu sau chỉ hiện khi đã xem dấu trước.
// `objective` là cách tìm dấu đó, `found` là lời báo khi xem xong, `last` là việc cuối khi đã đủ dấu.
export const clueTrails = {
  'snow-token':{ordered:true, label:'Dấu Mạc Tầm',
    list:[
      {id:'vet-ung', objective:'Về Rừng Tuyết, xem bờ đông con suối ngay phía nam cầu.',
        found:'Vết ủng kéo lê, chân trái lún sâu hơn hẳn. Người này bị thương và đi xuôi theo dòng suối.'},
      {id:'vach-vo', objective:'Đi xuôi dòng. Người bị thương sẽ phải vịn vào thân cây.',
        found:'Ba vạch khắc trên vỏ tùng, vạch cuối chỉ sang bờ bên kia. Đúng ký hiệu ở trạm tuần.'},
      {id:'day-bao', objective:'Qua bãi đá cạn ở đường tuần sơn, tìm tiếp trên bờ nam.',
        found:'Đoạn dây báo tết ba nút, buộc ngang cành thấp. Nút cuối quay về cây tùng sát mép nước phía trước.'}
    ],
    last:'Đào chỗ tuyết mới đắp dưới gốc tùng sát suối.'},
  'lake-posts':{label:'Cọc lũ',
    objective:'Tìm hai cọc báo lũ còn nguyên ở Liên Vụ Đàm và đọc chữ khắc trên thân cọc.',
    list:[
      {id:'coc-mot', found:'Cọc thứ nhất còn nguyên. Thân cọc khắc: “Nhất hạ dòng, đứng nơi nước đi về.”'},
      {id:'coc-hai', found:'Cọc thứ hai còn nguyên. Thân cọc khắc: “Nhị trung dòng. Tam đầu dòng, đứng nơi nước tới.”'}
    ],
    last:'Cọc thứ ba đứng ở đầu dòng nhưng đã gãy. Vải trên cọc bay theo gió, còn bè sen trôi theo nước. Nhìn chiều bè trôi rồi tìm chỗ cọc gãy.'}
};
