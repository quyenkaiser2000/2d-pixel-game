export const trials={
  tiger:['Hổ Vương','Phá thế trước khi Hổ Vương phản đòn',['Vồ','Đỡ','Phá thế'],['Lộ sườn','Vung trảo','Thủ thế']],
  crane:['Vượt đường gió','Bay sang làn an toàn',['Trái','Giữa','Phải'],['Gió đẩy sang phải','Hai bên có đá','Gió đẩy sang trái']],
  deer:['Bảo vệ linh mộc','Chọn phép hóa giải nguy cơ',['Tưới','Kết giới','Thanh tẩy'],['Rễ khô','Yêu thú tới','Nhiễm độc']],
  kun:['Thủy trận','Vượt ba dạng sóng',['Lặn','Nhảy','Dựng giáp'],['Sóng cao','Xoáy ngầm','Đá ngầm']],
  sky:['Thiên Kiếp','Hóa giải từng đợt thiên lôi',['Thổ','Thủy','Mộc'],['Thủy kiếp','Hỏa kiếp','Thổ kiếp']]
};
export function requirement(t) {
  return {tier:t+2,level:[5,15,30,50][t],bond:[50,100,300,600][t],rounds:3+t};
}
export function challenge(kind,s) {
  const q=s.quest;
  const [name,goal,choices,omens]=trials[s.trial===3? 'sky':kind];
  return {name,goal,choices,omen:q?omens[q.answer]:'',...requirement(s.trial)};
}
