// speed: quái và boss vận đòn, nghỉ đòn nhanh hơn. armor: hệ số thủ. Hai chiêu vùng xanh, vùng đỏ giữ nguyên thời gian để đội kịp chạy.
export const difficultyModes=Object.freeze([
  {name:'Thường',hp:1,damage:1,speed:1,armor:1,revives:5,rare:1,first:15,hint:'70% tụ vào vùng xanh, 30% né vùng đỏ. Cả đội né đúng sẽ phá thế.'},
  {name:'Khó',hp:1.6,damage:1.3,speed:1.15,armor:1.2,revives:3,rare:1.5,first:30,hint:'70% tụ vào xanh, 30% né đỏ. Chiêu lặp sau 28 giây, cả đội né đúng để phá thế.'},
  {name:'Cực hạn',hp:2.4,damage:1.6,speed:1.3,armor:1.5,revives:1,rare:2,first:50,hint:'70% tụ vào xanh, 50% cuồng nộ, 30% né đỏ. Chiêu lặp sau 22 giây.'}
]);
