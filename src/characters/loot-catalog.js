import {huntLookById} from './hunt-cosmetics.js';
const material=(id,name,area)=>Object.freeze({id,name,area});
export const iceBracersPlan='ban-ve-bang-mach';
export const kunFinMarks='an-san-con';
export const wolfEncounterExtras=Object.freeze({stones:12,core:1,frost:1,fragments:1});
export const regionalMaterials=Object.freeze([
  material('tung-moc-tam','Tùng Mộc Tâm','Tông Môn'),
  material('truc-bi','Trúc Bì','Khê Trúc'),
  material('linh-lo','Linh Lộ','Khu tĩnh tu'),
  material('da-suong-bi','Da Sương Bì','Rừng Tuyết'),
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
  material('lam-trieu-sa','Lam Triều Sa','Trấn Vọng Triều · Biển Bắc Minh'),
  material('hai-linh-chau','Hải Linh Châu','Trấn Vọng Triều · Côn Tổ Bắc Minh'),
  material(kunFinMarks,'Ấn Săn Côn','Biển Bắc Minh'),
  material('vay-con-to','Vảy Côn Tổ','Biển Bắc Minh')
]);

const reward=(id,name,count=1)=>Object.freeze({id,name,count});
const chance=(odds,gift)=>Object.freeze({odds,gift});
const token=(id,name)=>reward(id,name);
const ordinary=(name,main,side)=>({name,limit:60,window:'hour',separate:[chance(65,main),chance(12,side)]});
const leader=(name,core,common,booster,plan,gear)=>({name,limit:4,window:'hour',minShare:.15,
  guaranteed:[core,common],
  bonus:[chance(5,booster),chance(3,plan),chance(2,gear)]
});
export const lootSources=Object.freeze({
  'han-nha-thu':ordinary('Hàn Nha Thử',reward('fang','Nanh Tuyết Lang'),reward('linh-thiet','Linh Thiết')),
  'tuyet-dinh-tinh-anh':{name:'Tuyết Đinh Tinh Anh',limit:8,window:'hour',
    guaranteed:[reward('frost','Hàn tinh'),reward('linh-thiet','Linh Thiết')],
    bonus:[chance(15,reward('alchemy:frost','Hàn Tinh Luyện Đan')),chance(4,reward('phu-ho-ren','Phù Hộ Rèn')),
      chance(1,token('ban-ve-phap-y-suong-liep','Bản Vẽ Pháp Y Sương Liệp'))]},
  'tuyet-dinh-trung':ordinary('Tuyết Đinh Trùng',reward('frost','Hàn tinh'),reward('linh-thiet','Linh Thiết')),
  'suong-bi-tru':ordinary('Sương Bì Trư',reward('da-suong-bi','Da Sương Bì'),reward('hide','Da Tuyết Lang')),
  'thuy-tuc-oa':ordinary('Thủy Tức Oa',reward('thuy-tuc-nang','Thủy Tức Nang'),reward('thanh-lien-tu','Thanh Liên Tử')),
  'vu-lan-ngu':ordinary('Vụ Lân Ngư',reward('vu-lan','Vụ Lân'),reward('thanh-lien-tu','Thanh Liên Tử')),
  'lien-dam-yeu-ngu':leader('Liên Đàm Yêu Ngư',reward('lien-tam-chau','Liên Tâm Châu'),reward('vu-lan','Vụ Lân',3),
    reward('thanh-phong-linh-phan','Thanh Phong Linh Phấn'),token('ban-ve-ngoc-boi-lien-vu','Bản Vẽ Ngọc Bội Liên Vụ'),
    reward('gear:hoang-lien-vu-pendant','Ngọc Bội Liên Vụ')),
  'phong-nha-tru':ordinary('Phong Nha Trư',reward('thorn','Gai Phong Nha'),reward('sa-thiet','Sa Thiết')),
  'sa-giap-hat':ordinary('Sa Giáp Hạt',reward('xich-sa-thach','Xích Sa Thạch'),reward('linh-thiet','Linh Thiết')),
  'sa-giap-thu-linh':leader('Sa Giáp Thủ Lĩnh',reward('sa-giap-hach','Sa Giáp Hạch'),reward('sa-thiet','Sa Thiết',3),
    reward('thanh-phong-linh-phan','Thanh Phong Linh Phấn'),token('ban-ve-phap-y-tran-sa','Bản Vẽ Pháp Y Trấn Sa'),
    reward('gear:hoang-tran-sa-armor','Pháp Y Trấn Sa')),
  'hoa-nham-tich':ordinary('Hỏa Nham Tích',reward('hoa-tinh','Hỏa Tinh'),reward('hac-dieu-thach','Hắc Diệu Thạch')),
  'xich-giap-trung':ordinary('Xích Giáp Trùng',reward('giap-xich-nham','Giáp Xích Nham'),reward('hoa-tinh','Hỏa Tinh')),
  'dung-nham-hoa-tich':leader('Dung Nham Hỏa Tích',reward('dung-hoa-tam','Dung Hỏa Tâm'),reward('hoa-tinh','Hỏa Tinh',4),
    reward('nguyet-hoa-linh-lo','Nguyệt Hoa Linh Lộ'),token('ban-ve-phap-y-xich-lo','Bản Vẽ Pháp Y Xích Lô'),
    reward('gear:hoang-xich-lo-armor','Pháp Y Xích Lô')),
  'nguyet-anh-chu':ordinary('Nguyệt Ảnh Chu',reward('moon','Tơ Nguyệt Ảnh'),reward('nguyet-hoa-linh-lo','Nguyệt Hoa Linh Lộ')),
  'hai-giap-trung':ordinary('Hải Giáp Trùng',reward('lam-trieu-sa','Lam Triều Sa'),reward('hai-linh-chau','Hải Linh Châu')),
  'tuyet-lang':{name:'Tuyết Lang',limit:12,window:'hour',guaranteed:[reward('fang','Nanh Tuyết Lang',2),reward('hide','Da Tuyết Lang',2),
    reward('frost','Hàn tinh'),reward('linh-thiet','Linh Thiết',2)],
    extraRewards:[reward('linh-thach','Linh Thạch',wolfEncounterExtras.stones),
      reward('alchemy:core','Yêu Đan Tuyết Lang',wolfEncounterExtras.core),
      reward('alchemy:frost','Hàn Tinh Luyện Đan',wolfEncounterExtras.frost),
      reward('root-fragment','Mảnh linh căn',wolfEncounterExtras.fragments)],
    separate:[chance(.5,reward('cuc-linh-tuy','Cực Linh Tủy')),chance(12,reward('phu-ho-ren','Phù Hộ Rèn')),
      chance(.5,token('kiem-bach-nha','Kiếm Bạch Nha'))]},
  'pvp-victory':{name:'Đấu Kiếm',limit:3,guaranteed:[reward('an-kiem-dau','Ấn Kiếm Đấu')]},
  'ice-bat':{
    name:'Hàn Dực Băng Bức',limit:3,window:'run',
    separate:[chance(65,reward('frost','Hàn tinh')),chance(12,reward('linh-thiet','Linh Thiết'))]
  },
  'ice-boss':{
    name:'Hàn Băng Huyền Thú',
    guaranteed:[reward('bang-mach-tinh-hach','Băng Mạch Tinh Hạch'),reward('frost','Hàn tinh',2),reward('linh-thach','Linh Thạch',15)],
    bonus:[chance(6,reward('han-suong-bang-tam','Hàn Sương Băng Tâm')),chance(2,token(iceBracersPlan,'Bản Vẽ Băng Mạch')),
      chance(1,reward('gear:hoang-bang-mach-bracers','Hộ Uyển Băng Mạch')),chance(.5,token('kiem-quang-bang-vu','Kiếm Quang Băng Vũ'))]
  },
  'kun-boss':{
    name:'Côn Tổ Bắc Minh',limit:2,minDamage:160,
    guaranteed:[reward('vay-con-to','Vảy Côn Tổ'),reward(kunFinMarks,'Ấn Săn Côn')],
    bonus:[chance(5,reward('hai-linh-chau','Hải Linh Châu')),chance(.75,reward('gear:hoang-bac-minh-pendant','Ngọc Bội Bắc Minh')),
      chance(.25,token('vay-lam-ngoc','Vây Lam Ngọc'))]
  }
});

export const lootCollectibles=[
  ...Object.values(lootSources).flatMap(source=>(source.bonus??[]).map(({gift})=>gift))
    .filter(({id})=>id.startsWith('ban-ve-') || !huntLookById.has(id) && id==='an-kiem-dau'),
  token('an-kiem-dau','Ấn Kiếm Đấu')
];

const cosmeticExchange=(id,cost)=>({
  id:'doi-'+id,cost,gift:token(id,huntLookById.get(id).name),unique:true,
  counter:['vay-con-to',kunFinMarks].includes(cost.id)?'tide':undefined
});
const slots=[['weapon','Kiếm'],['armor','Pháp Y'],['bracers','Hộ Uyển'],['boots','Hài'],['ring','Nhẫn'],['pendant','Ngọc Bội']];
export const lootExchanges=Object.freeze([
  {id:'lien-vu-ngoc-boi',cost:reward('lien-tam-chau','Liên Tâm Châu',3),gift:reward('gear:hoang-lien-vu-pendant','Ngọc Bội Liên Vụ')},
  {id:'tran-sa-phap-y',cost:reward('sa-giap-hach','Sa Giáp Hạch',3),gift:reward('gear:hoang-tran-sa-armor','Pháp Y Trấn Sa')},
  {id:'xich-lo-phap-y',cost:reward('dung-hoa-tam','Dung Hỏa Tâm',3),gift:reward('gear:hoang-xich-lo-armor','Pháp Y Xích Lô')},
  ...slots.map(([slot,name])=>({id:'bang-mach-'+slot,cost:reward('bang-mach-tinh-hach','Băng Mạch Tinh Hạch',3),
    gift:reward('gear:hoang-bang-mach-'+slot,name+' Băng Mạch'),
    extra:slot==='weapon'?reward('bang-toi-thach','Băng Tôi Thạch',1):undefined})),
  {id:'bang-mach-bracers-upgrade',requires:'hoang-bang-mach-bracers',fromGrade:'thuong',
    plan:iceBracersPlan,keepEnhancement:1,cost:reward('bang-mach-tinh-hach','Băng Mạch Tinh Hạch',3),
    extra:reward('bang-toi-thach','Băng Tôi Thạch'),gift:reward('gear:hoang-bang-mach-cuc-bracers','Hộ Uyển Băng Mạch Cực phẩm')},
  ...slots.map(([slot,name])=>({id:'bac-minh-'+slot,counter:'tide',cost:reward('vay-con-to','Vảy Côn Tổ',4),requires:'hoang-vong-trieu-'+slot,
    gift:reward('gear:hoang-bac-minh-'+slot,name+' Bắc Minh'),
    extra:slot==='pendant'?reward('hai-linh-chau','Hải Linh Châu',1):reward('lam-trieu-sa','Lam Triều Sa',2)})),
  cosmeticExchange('tho-san-tuyet-lam',reward('fang','Nanh Tuyết Lang',12)),
  cosmeticExchange('khung-tuyet-nha',reward('fang','Nanh Tuyết Lang',20)),
  cosmeticExchange('ao-choang-da-soi',reward('hide','Da Tuyết Lang',18)),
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
  if (source.bonus?.length) {
    let draw=roll()*100;
    for (const {odds,gift} of source.bonus) {
      if (draw<odds) { result.push(gift); break; }
      draw-=odds;
    }
  }
  return result;
}
