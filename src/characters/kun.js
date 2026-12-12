import {groundMountBranch} from './ground-mount.js';

export const kunMountIds=['linh-ngu','van-ly','linh-kinh','hai-kinh','con-bac-minh-tien'];
export const kunNames=['Linh Ngư','Vân Lý','Linh Kình','Hải Kình','Côn Bắc Minh'];
const map='lien-vu';
const point=(id,name,x,y)=>({id:'kun-'+id,name,map,x,y,range:28});
const wildSites=Array.from({length:4},(_,i)=>({id:'kun-hoang-'+(i+1),map,kind:'kun'}));
const trails=[
  ['Lướt qua đài sen','ngoc-van-ly',250,[[1630,1560],[1590,1470],[1680,1430]]],
  ['Theo dòng tinh tú','ngoc-linh-kinh',700,[[1590,1490],[1510,1380],[1550,1250]]],
  ['Vượt sóng Bắc Minh','an-hai-kinh',1300,[[1540,1480],[1660,1410],[1780,1350]]]
].map(([label,reward,xp,path],i)=>({tier:i+2,label,reward,xp,
  points:path.map(([x,y],j)=>point('song-'+i+'-'+j,label+' · Mốc '+(j+1),x,y))}));
const fiber='thuy-lan';
const enhance='ngoc-hai-luu';
const forage='Bãi Thủy Lân';
const materials=[
  [fiber,'Thủy Lân',forage],['ngoc-linh-ngu','Ngọc Linh Ngư','Chăm sóc Linh Ngư'],
  ['ngoc-van-ly','Ngọc Vân Lý',trails[0].label],['ngoc-linh-kinh','Ngọc Linh Kình',trails[1].label],
  ['an-hai-kinh','Hải Kình Ấn',trails[2].label],[enhance,'Ngọc Hải Lưu',forage+' từ bậc 4 hoặc Theo dòng tinh tú']
].map(([id,label,source])=>({id,label,source:source+' · Liên Vụ Đàm'}));
const skills=[
  ['thuy-linh','Thủy Linh',2,5000,16000,'Hồi 1% máu tối đa mỗi giây.'],
  ['hai-trieu','Hải Triều',3,3000,18000,'Đòn đánh làm chậm người chơi và quái vùng 20% đến hết hiệu lực.'],
  ['huyen-thuy-giap','Huyền Thủy Giáp',3,4800,20000,'Tạo khiên bằng 10% máu tối đa.'],
  ['bac-minh-thon-phe','Bắc Minh Thôn Phệ',4,4500,22000,'Hồi 8% sát thương gây ra, tối đa 10% máu mỗi lần kích hoạt.'],
  ['con-bang-ngu-hai','Côn Bằng Ngự Hải',5,5000,32000,'Khi máu dưới 35%, hồi ngay 8% máu tối đa và giảm 25% sát thương nhận.']
].map(([id,name,tier,duration,cooldown,note])=>({id,name,tier,duration,cooldown,note,automatic:true}));
export const kunBranch=groundMountBranch({
  kind:'kun',journey:'kun',label:'Côn',map,mapName:'Liên Vụ Đàm',names:kunNames,mountIds:kunMountIds,
  finalNote:'Côn Bắc Minh · Thủy Liên hiện dưới thân. Có thể trang bị Vây Lam Ngọc và Vệt Sóng trong Túi đồ.',
  wildSites,wildSite:id=>wildSites.find(site=>site.id===id),flockBounds:{left:1660,right:1820,top:1570,bottom:1690},
  flockGuide:point('dan-hoang','Bãi Linh Ngư',1740,1630),forage,fiber,materials,food:'thuc-an-linh-thu',
  sites:[point('hai-thao',forage,1640,1780),point('cham-soc','Linh Ngư bị thương',1790,1780),...trails.flatMap(t=>t.points)],
  trails,trailPoint:id=>trails.find(t=>t.points.some(p=>p.id===id)),
  trials:[{level:5,fiber:6,item:'ngoc-linh-ngu',site:'kun-cham-soc',label:'Chăm sóc Linh Ngư bị thương'},
    ...trails.map(({label,reward,points},i)=>({level:[12,22,35][i],fiber:[10,16,24][i],item:reward,site:points[0].id,label,
      extra:i===2?'vay-con-to':undefined}))],
  traits:['','Linh động','Tĩnh tâm','Thông tuệ'],traitNotes:['','Tăng 2% tốc độ cưỡi.','Giảm 1 giây hồi kỹ năng.','Nhận thêm kinh nghiệm mỗi lần cho ăn.'],
  attributes:{agility:'Thân pháp',spirit:'Linh lực',stamina:'Kiên cường'},
  talents:[{id:1,name:'Thuận Lưu',description:'Tăng 2% tốc độ cưỡi.'},{id:2,name:'Triều Sinh',description:'Giảm 2 giây hồi kỹ năng.'}],
  gear:[{id:'yen',name:'Yên Bích Hải',cost:{[fiber]:12,[enhance]:1},enhance,note:'Mỗi cấp tăng 0,8% tốc độ cưỡi.'},
    {id:'chau',name:'Châu Định Hải',cost:{[fiber]:16,[enhance]:1},enhance,note:'Mỗi cấp giảm 0,45 giây hồi kỹ năng.'}],
  skills,companionTier:3,canUseDeployedSkill:true
});
