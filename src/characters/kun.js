import {groundMountBranch} from './ground-mount.js';

export const kunMountIds=['linh-ngu','van-ly','linh-kinh','hai-kinh','con-bac-minh-tien'];
export const kunNames=['Linh Ngư','Vân Lý','Linh Kình','Hải Kình','Côn Bắc Minh'];
const skills=[
  ['thuy-linh','Thủy Linh',2,5000,16000,'Hồi 1% máu tối đa mỗi giây.'],
  ['hai-trieu','Hải Triều',3,3000,18000,'Đòn đánh làm chậm người chơi và quái vùng 20% đến hết hiệu lực.'],
  ['huyen-thuy-giap','Huyền Thủy Giáp',3,4800,20000,'Tạo khiên bằng 10% máu tối đa.'],
  ['bac-minh-thon-phe','Bắc Minh Thôn Phệ',4,4500,22000,'Hồi 8% sát thương gây ra, tối đa 10% máu mỗi lần kích hoạt.'],
  ['con-bang-ngu-hai','Côn Bằng Ngự Hải',5,5000,32000,'Khi máu dưới 35%, hồi ngay 8% máu tối đa và giảm 25% sát thương nhận.']
].map(([id,name,tier,duration,cooldown,note])=>({id,name,tier,duration,cooldown,note,automatic:true}));
export const kunBranch=groundMountBranch({
  kind:'kun',journey:'kun',label:'Côn',names:kunNames,mountIds:kunMountIds,food:'thuc-an-linh-thu',
  finalNote:'Côn Bắc Minh · Thủy Liên hiện dưới thân. Có thể trang bị Vây Lam Ngọc và Vệt Sóng trong Túi đồ.',
  traits:['','Linh động','Tĩnh tâm','Thông tuệ'],traitNotes:['','Tăng 2% tốc độ cưỡi.','Giảm 1 giây hồi kỹ năng.','Nhận thêm kinh nghiệm mỗi lần cho ăn.'],
  attributes:{agility:'Thân pháp',spirit:'Linh lực',stamina:'Kiên cường'},
  talents:[{id:1,name:'Thuận Lưu',description:'Tăng 2% tốc độ cưỡi.'},{id:2,name:'Triều Sinh',description:'Giảm 2 giây hồi kỹ năng.'}],
  gear:[{id:'yen',name:'Yên Bích Hải',note:'Mỗi cấp tăng 0,8% tốc độ cưỡi.'},
    {id:'chau',name:'Châu Định Hải',note:'Mỗi cấp giảm 0,45 giây hồi kỹ năng.'}],
  skills,companionTier:3,canUseDeployedSkill:true
});
