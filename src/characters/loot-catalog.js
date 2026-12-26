import {huntLookById} from './hunt-cosmetics.js';
const material=(id,name,area)=>Object.freeze({id,name,area});
export const kunFinMarks='an-san-con';
// Lượt thưởng Trấn Uyên mỗi người mỗi ngày: mỗi khung giờ một lượt (tideWindows).
export const tideTurns=2;
export const wolfFactor=rank=>[1,2,3,5][rank]??1;
export const wolfStones=Object.freeze([5,7,10,13]);
export function wolfQuantity(id,rank){
  if(id==='linh-thach')return wolfStones[rank]??wolfStones[0];
  return ['fang','hide','alchemy:core'].includes(id)?wolfFactor(rank):1;
}
export function rollWolf(rank,roll=Math.random){
  const materials={};
  let core=0;
  for(const {id} of rollLoot(lootSources['tuyet-lang'],roll)){
    if(id==='alchemy:core')core=wolfQuantity(id,rank);
    else materials[id]=wolfQuantity(id,rank);
  }
  return {materials,core,stones:wolfQuantity('linh-thach',rank)};
}
export const regionalMaterials=Object.freeze([
  material('tung-moc-tam','Tùng Mộc Tâm','Tông Môn'),
  material('truc-bi','Trúc Bì','Tông Môn'),
  material('linh-lo','Linh Lộ','Khu tĩnh tu'),
  material('da-suong-bi','Da Sương Bì','Rừng Tuyết'),
  material('tuyet-vi-mao','Tuyết Vĩ Mao','Rừng Tuyết'),
  material('bang-tam-ti','Băng Tàm Ti','Rừng Tuyết'),
  material('han-tru-bi','Da Trư Vương','Rừng Tuyết'),
  material('thanh-lien-tu','Thanh Liên Tử','Liên Vụ Đàm'),
  material('vu-lan','Vụ Lân','Liên Vụ Đàm'),
  material('thuy-tuc-nang','Thủy Tức Nang','Liên Vụ Đàm'),
  material('lien-tam-chau','Liên Tâm Châu','Liên Vụ Đàm'),
  material('hai-diem','Hải Diêm','Trấn Vọng Triều'),
  material('vo-hai-loa','Vỏ Hải Loa','Trấn Vọng Triều'),
  material('day-hai-dang','Dây Hải Đằng','Trấn Vọng Triều'),
  material('trieu-ngoc','Triều Ngọc','Trấn Vọng Triều'),
  material('sa-thiet','Sa Thiết','Xích Phong Sa Mạc'),
  material('xich-sa-thach','Xích Sa Thạch','Xích Phong Sa Mạc'),
  material('sa-giap-hach','Sa Giáp Hạch','Xích Phong Sa Mạc'),
  material('bang-mach-tinh-hach','Băng Mạch Tinh Hạch','Động Băng Mạch'),
  material('hoa-tinh','Hỏa Tinh','Dung Nham'),
  material('hac-dieu-thach','Hắc Diệu Thạch','Dung Nham'),
  material('giap-xich-nham','Giáp Xích Nham','Dung Nham'),
  material('dung-hoa-tam','Dung Hỏa Tâm','Dung Nham'),
  material('loi-van-thiet','Lôi Văn Thiết','Thiên Lôi Cổ Điện'),
  material('tang-kiem-thiet','Táng Kiếm Thiết','Kiếm Trủng'),
  material('lam-trieu-sa','Lam Triều Sa','Trấn Vọng Triều · Biển Bắc Minh'),
  material('hai-linh-chau','Hải Linh Châu','Trấn Vọng Triều · Côn Tổ Bắc Minh'),
  material(kunFinMarks,'Ấn Săn Côn','Biển Bắc Minh'),
  material('vay-con-to','Vảy Côn Tổ','Biển Bắc Minh')
]);

const reward=(id,name,count=1)=>Object.freeze({id,name,count});
const chance=(odds,gift)=>Object.freeze({odds,gift});
const token=(id,name)=>reward(id,name);
const ordinary=(name,main,side,primary=65,secondary=12)=>({
  name,limit:60,window:'hour',separate:[chance(primary,main),chance(secondary,side)]
});
const fragment=chance(8,reward('root-fragment','Mảnh Linh Căn'));
// Đồ hiếm (Huyền phẩm trở lên) của boss và bí cảnh không bao giờ rơi chắc chắn. Trong bí cảnh tỷ lệ còn nhân
// theo độ khó (1 / 1,5 / 2), nên mức gốc giữ dưới 50 để Cực hạn vẫn chưa chạm 100%.
const huyen=(...item)=>chance(45,reward(...item));
const dia=(...item)=>chance(35,reward(...item));
const thien=(...item)=>chance(30,reward(...item));
// Phần chỉ rơi cho người đã Trúc Cơ. odds và counts theo độ khó Thường / Khó / Cực hạn.
const drop=(gift,odds,counts)=>Object.freeze({gift,odds,counts});
const foundation=(id,name,counts,odds=[50,65,80])=>drop(reward('alchemy:'+id,name),odds,counts);
// Quặng rèn đồ Huyền cấp. Mức khó hơn cho nhiều hơn, vì phẩm món rèn ra là ngẫu nhiên nên phải rèn nhiều lần.
const metal=(id,name)=>drop(reward(id,name),[50,65,80],[4,6,9]);
const scroll=(id,name,odds=[30,45,60])=>drop(reward(id,name),odds,[1]);
export const atMode=(list,mode)=>list[Math.min(mode,list.length-1)];
export const foundationDrops=source=>[source.metal,source.foundation,source.scroll].flat().filter(Boolean);
// Mỗi món quay riêng.
export const foundationGifts=(source,mode=0,roll=Math.random)=>foundationDrops(source)
  .filter(({odds})=>roll()*100<atMode(odds,mode)).map(({gift,counts})=>({...gift,count:atMode(counts,mode)}));
const leader=(name,core,common,booster,plan)=>({name,limit:4,window:'hour',minShare:.15,
  guaranteed:[common],
  separate:[core,fragment],bonus:[chance(booster.id==='nguyet-hoa-linh-lo'?1:12,booster),chance(3,plan)]
});
export const lootSources=Object.freeze({
  'truc-nha-thu':{name:'Trúc Nha Thử',limit:16,window:'hour',
    guaranteed:[reward('thuc-an-linh-thu','Thức Ăn Linh Thú'),reward('long-hac-rung','Lông Hạc Rụng')]},

  'truc-nha-tran-gio':{name:'Trúc Nha Trấn Gió',limit:4,window:'hour',
    guaranteed:[reward('long-hac-rung','Lông Hạc Rụng',2)],
    bonus:[huyen('hac-van-thach','Vân Thạch'),chance(35,reward('hac-bi-kip-vu-ho','Bí kíp Vũ Hộ')),chance(25,reward('hac-bi-kip-dan-phong','Bí kíp Dẫn Phong'))]},
  'truc-nha-pha-gio':{name:'Trúc Nha Phá Gió',limit:8,window:'hour',
    guaranteed:[reward('thuc-an-linh-thu','Thức Ăn Linh Thú'),reward('long-hac-rung','Lông Hạc Rụng')]},
  'han-nha-thu':ordinary('Hàn Nha Thử',reward('fang','Nanh Tuyết Lang'),reward('linh-thiet','Linh Thiết'),65,35),
  'tuyet-dinh-tinh-anh':{name:'Tuyết Đinh Tinh Anh',limit:8,window:'hour',
    guaranteed:[reward('linh-thiet','Linh Thiết',2)],separate:[fragment,chance(18,reward('frost','Hàn tinh'))],
    bonus:[chance(20,reward('alchemy:frost','Hàn Tinh Dược')),chance(4,reward('phu-ho-ren','Phù Hộ Rèn')),
      chance(1,token('ban-ve-phap-y-suong-liep','Bản Vẽ Pháp Y Sương Liệp'))]},
  'tuyet-dinh-trung':ordinary('Tuyết Đinh Trùng',reward('frost','Hàn tinh'),reward('linh-thiet','Linh Thiết'),18,35),
  // Quái mới ở phần Rừng Tuyết mở rộng: nguồn nguyên liệu luyện đan tiến tầng.
  'bach-vi-thu':{name:'Bạch Vĩ Thử',limit:60,window:'hour',
    separate:[chance(45,reward('alchemy:tuyet-lien','Tuyết Liên Tử')),chance(30,reward('tuyet-vi-mao','Tuyết Vĩ Mao')),
      chance(6,reward('alchemy:herb','Linh thảo'))]},
  'bang-tam':{name:'Băng Tàm',limit:60,window:'hour',
    separate:[chance(45,reward('alchemy:bang-tam','Băng Tàm Dịch')),chance(30,reward('bang-tam-ti','Băng Tàm Ti')),
      chance(18,reward('alchemy:frost','Hàn Tinh Dược'))]},
  'han-son-tru':{name:'Hàn Sơn Trư Vương',limit:6,window:'hour',minShare:.15,
    guaranteed:[reward('da-suong-bi','Da Sương Bì',2)],
    separate:[huyen('alchemy:tru-dam','Trư Vương Đởm'),huyen('han-tru-bi','Da Trư Vương'),fragment,chance(25,reward('alchemy:core','Yêu Đan Tuyết Lang')),chance(5,reward('phu-ho-ren','Phù Hộ Rèn'))]},
  'suong-bi-tru':ordinary('Sương Bì Trư',reward('da-suong-bi','Da Sương Bì'),reward('hide','Da Tuyết Lang'),70,35),
  'thuy-tuc-oa':ordinary('Thủy Tức Oa',reward('thuy-tuc-nang','Thủy Tức Nang'),reward('thanh-lien-tu','Thanh Liên Tử'),70,35),
  'vu-lan-ngu':ordinary('Vụ Lân Ngư',reward('vu-lan','Vụ Lân'),reward('thanh-lien-tu','Thanh Liên Tử'),70,35),
  'thanh-dang-trung':{name:'Thanh Đằng Trùng',limit:60,window:'hour',
    separate:[chance(45,reward('thanh-lien-tu','Thanh Liên Tử')),chance(30,reward('alchemy:herb','Linh thảo')),chance(12,reward('linh-thiet','Linh Thiết'))]},
  'phu-anh':{name:'Phù Ảnh',limit:60,window:'hour',
    separate:[chance(40,reward('alchemy:herb','Linh thảo')),chance(18,reward('alchemy:frost','Hàn Tinh Dược')),chance(4,reward('phu-ho-ren','Phù Hộ Rèn'))]},
  'lien-dam-yeu-ngu':leader('Liên Đàm Yêu Ngư',huyen('lien-tam-chau','Liên Tâm Châu'),reward('vu-lan','Vụ Lân',3),
    reward('thanh-phong-linh-phan','Thanh Phong Linh Phấn'),token('ban-ve-ngoc-boi-lien-vu','Bản Vẽ Ngọc Bội Liên Vụ')),
  'phong-nha-tru':ordinary('Phong Nha Trư',reward('thorn','Gai Phong Nha'),reward('sa-thiet','Sa Thiết'),70,40),
  'sa-giap-hat':ordinary('Sa Giáp Hạt',reward('xich-sa-thach','Xích Sa Thạch'),reward('linh-thiet','Linh Thiết'),45,35),
  'sa-giap-thu-linh':leader('Sa Giáp Thủ Lĩnh',huyen('sa-giap-hach','Sa Giáp Hạch'),reward('sa-thiet','Sa Thiết',3),
    reward('thanh-phong-linh-phan','Thanh Phong Linh Phấn'),token('ban-ve-phap-y-tran-sa','Bản Vẽ Pháp Y Trấn Sa')),
  'hoa-nham-tich':ordinary('Hỏa Nham Tích',reward('hoa-tinh','Hỏa Tinh'),reward('hac-dieu-thach','Hắc Diệu Thạch'),70,35),
  'xich-giap-trung':ordinary('Xích Giáp Trùng',reward('giap-xich-nham','Giáp Xích Nham'),reward('hoa-tinh','Hỏa Tinh'),45,65),
  'dung-nham-hoa-tich':leader('Dung Nham Hỏa Tích',huyen('dung-hoa-tam','Dung Hỏa Tâm'),reward('hoa-tinh','Hỏa Tinh',4),
    reward('nguyet-hoa-linh-lo','Nguyệt Hoa Linh Lộ'),token('ban-ve-phap-y-xich-lo','Bản Vẽ Pháp Y Xích Lô')),
  'nguyet-anh-chu':ordinary('Nguyệt Ảnh Chu',reward('moon','Tơ Nguyệt Ảnh'),reward('nguyet-hoa-linh-lo','Nguyệt Hoa Linh Lộ'),18,1),
  'hai-giap-trung':ordinary('Hải Giáp Trùng',reward('lam-trieu-sa','Lam Triều Sa'),reward('hai-linh-chau','Hải Linh Châu'),45,6),
  'tuyet-lang':{name:'Tuyết Lang',limit:12,window:'hour',rankIVShare:.10,guaranteed:[],
    extraRewards:[reward('linh-thach','Linh Thạch',wolfStones[0])],
    separate:[chance(.5,reward('cuc-linh-tuy','Cực Linh Tủy')),chance(5,reward('phu-ho-ren','Phù Hộ Rèn')),
      chance(.5,token('kiem-bach-nha','Kiếm Bạch Nha')),chance(75,reward('hide','Da Tuyết Lang')),
      chance(65,reward('fang','Nanh Tuyết Lang')),chance(40,reward('alchemy:core','Yêu Đan Tuyết Lang')),
      chance(15,reward('frost','Hàn Tinh'))]},
  'pvp-victory':{name:'Đấu Kiếm',limit:3,guaranteed:[reward('an-kiem-dau','Ấn Kiếm Đấu')]},
  'ice-bat':{
    name:'Hàn Dực Băng Bức',limit:3,window:'run',
    separate:[chance(65,reward('frost','Hàn tinh')),chance(12,reward('linh-thiet','Linh Thiết')),
      chance(20,reward('alchemy:frost','Hàn Tinh Dược'))]
  },
  'van-moc':{name:'Vạn Niên Thụ Yêu',guaranteed:[reward('thanh-lien-tu','Thanh Liên Tử',4),reward('linh-thach','Linh Thạch',20)],
    foundation:foundation('tinh-moc','Ất Mộc Tinh',[3,4,5]),
    bonus:[huyen('lien-tam-chau','Liên Tâm Châu'),fragment,chance(15,reward('thanh-phong-linh-phan','Thanh Phong Linh Phấn'))]},
  'xich-diem':{name:'Xích Diễm Ma Viên',guaranteed:[reward('hoa-tinh','Hỏa Tinh',4),reward('linh-thach','Linh Thạch',25)],
    foundation:foundation('tinh-hoa','Bính Hỏa Tinh',[3,4,5]),
    bonus:[huyen('dung-hoa-tam','Dung Hỏa Tâm'),fragment,chance(7,reward('phu-ho-ren','Phù Hộ Rèn'))]},
  'thien-loi':{name:'Cửu Thiên Lôi Long',guaranteed:[reward('linh-thach','Linh Thạch',30)],
    metal:metal('loi-van-thiet','Lôi Văn Thiết'),foundation:foundation('loi-tuy','Lôi Tủy',[4,6,9]),scroll:scroll('tan-quyen-loi-tran','Tàn Quyển Lôi Trận'),
    bonus:[dia('hai-linh-chau','Hải Linh Châu'),huyen('trieu-ngoc','Triều Ngọc',3),fragment,chance(8,reward('phu-ho-ren','Phù Hộ Rèn'))]},
  'kiem-trung':{name:'Vạn Kiếm Khôi',guaranteed:[reward('linh-thiet','Linh Thiết',3),reward('linh-thach','Linh Thạch',30)],
    metal:metal('tang-kiem-thiet','Táng Kiếm Thiết'),foundation:foundation('tinh-kim','Canh Kim Tinh',[3,4,5]),scroll:scroll('tan-quyen-tang-kiem','Tàn Quyển Táng Kiếm'),
    bonus:[fragment,chance(8,reward('phu-ho-ren','Phù Hộ Rèn'))]},
  'hau-tho-thach-quan':{name:'Hậu Thổ Thạch Quân',limit:2,minShare:.1,
    guaranteed:[reward('xich-sa-thach','Xích Sa Thạch',4),reward('linh-thach','Linh Thạch',15)],
    foundation:foundation('tinh-tho','Mậu Thổ Tinh',[3],[50]),scroll:scroll('tan-quyen-tho-cuong','Tàn Quyển Thổ Cương',[35]),
    bonus:[huyen('sa-giap-hach','Sa Giáp Hạch'),fragment,chance(6,reward('phu-ho-ren','Phù Hộ Rèn'))]},
  // Cơ duyên: trận riêng từng người, mỗi nơi 1 lượt đồ mỗi ngày. Nguyên liệu quý chỉ rơi theo tỷ lệ.
  'tuyet-lang-vuong':{name:'Tuyết Lang Vương',limit:1,
    guaranteed:[reward('hide','Da Tuyết Lang',3),reward('linh-thach','Linh Thạch',8)],
    bonus:[chance(60,reward('alchemy:core','Yêu Đan Tuyết Lang',3)),chance(50,reward('fang','Nanh Tuyết Lang',4)),chance(35,reward('alchemy:frost','Hàn Tinh Dược',2)),
      fragment,chance(5,reward('phu-ho-ren','Phù Hộ Rèn'))]},
  'mac-tam':{name:'Mạc Tầm tạ ơn',limit:1,
    guaranteed:[reward('linh-thach','Linh Thạch',12)],
    bonus:[chance(70,reward('alchemy:herb','Linh thảo',5)),chance(50,reward('alchemy:bang-tam','Băng Tàm Dịch',3)),chance(40,reward('alchemy:core','Yêu Đan Tuyết Lang',2)),fragment]},
  'kiem-tu-an-gia':{name:'Kiếm tu ấn giả',limit:1,
    guaranteed:[reward('linh-thach','Linh Thạch',8)],
    bonus:[chance(50,reward('alchemy:herb','Linh thảo',4)),chance(5,reward('phu-ho-ren','Phù Hộ Rèn'))]},
  'han-khi-tran-uyen':{name:'Hàn khí Trấn Uyên',limit:1,
    guaranteed:[reward('linh-thach','Linh Thạch',8)],
    bonus:[chance(55,reward('alchemy:frost','Hàn Tinh Dược',2)),chance(45,reward('alchemy:tuyet-lien','Tuyết Liên Tử',2)),chance(40,reward('frost','Hàn tinh',2)),fragment]},
  'ta-hanh':{name:'Tạ Hành',limit:1,
    guaranteed:[reward('linh-thach','Linh Thạch',10)],
    bonus:[chance(50,reward('lam-trieu-sa','Lam Triều Sa',2)),chance(6,reward('phu-ho-ren','Phù Hộ Rèn'))]},
  'trieu-tich-xa-quan':{name:'Triều Tịch Xà Quân',limit:1,
    guaranteed:[reward('lam-trieu-sa','Lam Triều Sa',2),reward('linh-thach','Linh Thạch',14)],
    bonus:[chance(60,reward('alchemy:core','Yêu Đan Tuyết Lang',5)),chance(35,reward('alchemy:tru-dam','Trư Vương Đởm')),huyen('trieu-ngoc','Triều Ngọc'),
      chance(12,reward('hai-linh-chau','Hải Linh Châu')),fragment,chance(6,reward('phu-ho-ren','Phù Hộ Rèn'))]},
  'han-nguyet-tran-linh':{name:'Hàn Nguyệt Trấn Linh',limit:1,
    guaranteed:[reward('linh-thach','Linh Thạch',16)],
    bonus:[chance(65,reward('frost','Hàn tinh',2)),chance(50,reward('alchemy:frost','Hàn Tinh Dược',3)),chance(45,reward('alchemy:tuyet-lien','Tuyết Liên Tử',2)),chance(30,reward('moon','Tơ Nguyệt Ảnh')),
      chance(10,reward('nguyet-hoa-linh-lo','Nguyệt Hoa Linh Lộ')),fragment,chance(6,reward('phu-ho-ren','Phù Hộ Rèn'))]},
  'thanh-dang-yeu-tuong':{name:'Thanh Đằng Yêu Tướng',limit:1,
    guaranteed:[reward('thanh-lien-tu','Thanh Liên Tử',3),reward('linh-thach','Linh Thạch',10)],
    bonus:[chance(60,reward('alchemy:herb','Linh thảo',4)),huyen('lien-tam-chau','Liên Tâm Châu'),chance(40,reward('alchemy:frost','Hàn Tinh Dược',2)),
      fragment,chance(6,reward('phu-ho-ren','Phù Hộ Rèn'))]},
  // Ba nơi của người Trúc Cơ: lượng Tinh và Lôi Tủy luôn ít hơn một chuyến bí cảnh mức Thường.
  'dong-phu-kiem-tu':{name:'Động phủ dưới cát',limit:1,
    guaranteed:[reward('linh-thach','Linh Thạch',16)],scroll:scroll('tan-quyen-tang-kiem','Tàn Quyển Táng Kiếm',[30]),
    bonus:[chance(50,reward('sa-thiet','Sa Thiết',3)),chance(40,reward('linh-thiet','Linh Thiết',3)),fragment,chance(6,reward('phu-ho-ren','Phù Hộ Rèn'))]},
  'hoa-quy-ngan-nam':{name:'Hỏa Quy Ngàn Năm',limit:1,
    guaranteed:[reward('linh-thach','Linh Thạch',16)],foundation:foundation('tinh-hoa','Bính Hỏa Tinh',[2],[45]),
    bonus:[chance(60,reward('alchemy:core','Yêu Đan Tuyết Lang',6)),chance(50,reward('hoa-tinh','Hỏa Tinh',3)),huyen('dung-hoa-tam','Dung Hỏa Tâm'),
      fragment,chance(6,reward('phu-ho-ren','Phù Hộ Rèn'))]},
  'hac-giao-do-kiep':{name:'Hắc Giao độ kiếp',limit:1,
    guaranteed:[reward('linh-thach','Linh Thạch',16)],foundation:[foundation('tinh-thuy','Quý Thủy Tinh',[2],[45]),foundation('loi-tuy','Lôi Tủy',[3],[45])],
    bonus:[chance(20,reward('root-fragment','Mảnh Linh Căn')),huyen('trieu-ngoc','Triều Ngọc',2),chance(12,reward('hai-linh-chau','Hải Linh Châu')),chance(6,reward('phu-ho-ren','Phù Hộ Rèn'))]},
  'ice-boss':{
    name:'Hàn Băng Huyền Thú',
    guaranteed:[reward('linh-thach','Linh Thạch',15)],
    foundation:foundation('tinh-thuy','Quý Thủy Tinh',[3,4,5]),
    bonus:[dia('bang-mach-tinh-hach','Băng Mạch Tinh Hạch'),huyen('frost','Hàn tinh',2),huyen('alchemy:frost','Hàn Tinh Dược',2),fragment,chance(6,reward('han-suong-bang-tam','Hàn Sương Băng Tâm')),
      chance(.5,token('kiem-quang-bang-vu','Kiếm Quang Băng Vũ'))]
  },
  // Mốc Nhật Vụ quên nhận ở ngày cũ, máy chủ chuyển vào Thưởng chờ nhận.
  'daily-quest':{name:'Nhật Vụ Tông Môn'},
  ...Object.fromEntries(Array.from({length:10},(_,i)=>['tide-wave-'+(i+1),{
    name:'Trấn uyên · Đợt '+(i+1),limit:tideTurns,guaranteed:[reward('linh-thach','Linh Thạch',2)]
  }])),
  'tide-top':{name:'Trấn uyên · Top 10',limit:tideTurns,guaranteed:[reward('trieu-ngoc','Triều Ngọc',2)]},
  // Ai trúng do drawScrolls quyết định theo hạng. limit là số trận mỗi ngày được tính.
  'tide-scroll':{name:'Ma Uyên · Tàn quyển',limit:tideTurns,guaranteed:[]},
  'tran-uyen-thu-trieu':{
    name:'Trấn uyên',limit:tideTurns,
    guaranteed:[reward('linh-thach','Linh Thạch',30)],bonus:[huyen('trieu-ngoc','Triều Ngọc',3)]
  },
  'kun-boss':{
    name:'Côn Tổ Bắc Minh',limit:2,minDamage:160,
    guaranteed:[reward('lam-trieu-sa','Lam Triều Sa',3)],
    bonus:[thien('vay-con-to','Vảy Côn Tổ'),chance(60,reward(kunFinMarks,'Ấn Săn Côn')),fragment,chance(5,reward('hai-linh-chau','Hải Linh Châu')),
      chance(.25,token('vay-lam-ngoc','Vây Lam Ngọc'))]
  }
});

export const lootCollectibles=[
  ...Object.values(lootSources).flatMap(source=>(source.bonus??[]).map(({gift})=>gift))
    .filter(({id})=>id.startsWith('ban-ve-') || !huntLookById.has(id) && id==='an-kiem-dau'),
  token('an-kiem-dau','Ấn Kiếm Đấu')
];

const cosmeticExchange=(id,cost)=>({
  id:'doi-'+id,cost,gift:token(id,huntLookById.get(id).name),
  counter:['vay-con-to',kunFinMarks].includes(cost.id)?'tide':undefined
});
export const lootExchanges=Object.freeze([
  cosmeticExchange('tho-san-tuyet-lam',reward('fang','Nanh Tuyết Lang',12)),
  cosmeticExchange('khung-tuyet-nha',reward('fang','Nanh Tuyết Lang',20)),
  cosmeticExchange('pha-bang',reward('bang-mach-tinh-hach','Băng Mạch Tinh Hạch',4)),
  cosmeticExchange('khung-huyen-bang',reward('bang-mach-tinh-hach','Băng Mạch Tinh Hạch',6)),
  cosmeticExchange('han-vu',reward('bang-mach-tinh-hach','Băng Mạch Tinh Hạch',5)),
  cosmeticExchange('vet-song-con',reward('vay-con-to','Vảy Côn Tổ',6)),
  cosmeticExchange('bac-minh-tran-hai',reward('vay-con-to','Vảy Côn Tổ',6)),
  cosmeticExchange('vay-lam-ngoc',reward(kunFinMarks,'Ấn Săn Côn',30)),
  cosmeticExchange('khung-hai-trieu',reward('vay-con-to','Vảy Côn Tổ',8)),
  cosmeticExchange('kiem-dau',reward('an-kiem-dau','Ấn Kiếm Đấu',8)),
  cosmeticExchange('khung-vo-dai',reward('an-kiem-dau','Ấn Kiếm Đấu',12)),
  cosmeticExchange('bua-ren-linh-hoa',reward('linh-thiet','Linh Thiết',20))
]);

export function rollLoot(source,roll=Math.random) {
  const result=[...source.guaranteed??[]];
  for (const {odds,gift} of source.separate??[]) if (roll()*100<odds) result.push(gift);
  // Difficulty affects bonus odds. Each item has its own roll.
  for (const {odds,gift} of source.bonus??[]) if (roll()*100<odds) result.push(gift);
  return result;
}
