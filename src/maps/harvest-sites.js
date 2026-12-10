import {kheDrillSite,kheDrillMap,kheDrillTarget} from './khe-truc-drill.js';
const node=(id,name,map,x,y,gifts,cooldown=90_000)=>Object.freeze({id,name,map,x,y,gifts,cooldown});
const item=(id,name,count=1)=>({id,name,count});
const once=Infinity;

export const harvestSites=[
  node('tung-moc','Gốc tùng linh','tong-mon',889,1590,[item('tung-moc-tam','Tùng Mộc Tâm'),item('truc-bi','Trúc Bì')]),
  node('truc-bi','Bụi trúc linh','tong-mon',904,1571,[item('truc-bi','Trúc Bì',2)]),
  node('linh-lo','Giọt sương Linh Trì','tieu-vu',639,701,[item('linh-lo','Linh Lộ',2)]),
  node('thanh-lien','Đài sen xanh','lien-vu',1324,1740,[item('thanh-lien-tu','Thanh Liên Tử',2)]),
  node('vu-lan','Vũng nước Liên Vụ','lien-vu',1390,1605,[item('vu-lan','Vụ Lân'),item('thanh-lien-tu','Thanh Liên Tử')]),
  node('hang-hai-diem','Giỏ hàng ven bến','vong-trieu',701,300,[item('hai-diem','Hải Diêm',2),item('day-hai-dang','Dây Hải Đằng')]),
  node('truc-vot','Hàng trục vớt','vong-trieu',768,325,[item('vo-hai-loa','Vỏ Hải Loa'),item('trieu-ngoc','Triều Ngọc')]),
  node('sa-thiet','Vỉa quặng lộ thiên','sa-mac',540,1040,[item('sa-thiet','Sa Thiết',2),item('xich-sa-thach','Xích Sa Thạch')]),
  node('vay-han-tinh','Vảy hàn tinh bên vách hang','dong-bang-mach',2496,1777,[item('scale','Vảy Hàn Tinh')]),
  node('hoa-tinh','Tinh thể Miệng Núi','dung-nham',306,522,[item('hoa-tinh','Hỏa Tinh',2),item('hac-dieu-thach','Hắc Diệu Thạch')]),
  node('lam-trieu','Bãi cát triều','bac-minh',606,1109,[item('lam-trieu-sa','Lam Triều Sa',2)]),
  node(kheDrillSite,'Bia luyện phản kích',kheDrillMap,kheDrillTarget.x,kheDrillTarget.y,[item('ban-ve-tung-moc-kiem','Bản Vẽ Tùng Mộc Kiếm'),item('kiem-truc-tap','Kiếm Trúc Tập')],once),
  node('ban-ve-suong-liep','Dấu tích thợ săn','rung-tuyet',1171,388,[item('ban-ve-phap-y-suong-liep','Bản Vẽ Pháp Y Sương Liệp')],once),
  node('ban-ve-vong-trieu','Sổ hàng bến cảng','vong-trieu',735,282,[item('ban-ve-hai-vong-trieu','Bản Vẽ Hài Vọng Triều')],once),
  node('ban-ve-thanh-phong','Ghi chép trên đá','sa-mac',648,1028,[item('ban-ve-kiem-thanh-phong','Bản Vẽ Kiếm Thanh Phong')],once),
  node('di-vat-tran-uyen','Mảnh bia Trấn Uyên','tong-mon',2702,1590,[item('manh-bia-tran-uyen','Mảnh Bia Trấn Uyên')],once),
  node('di-vat-vong-trieu','La bàn cổ','vong-trieu',755,291,[item('la-ban-co','La Bàn Cổ Vọng Triều')],once),
  node('di-vat-sa-mac','Ấn cát','sa-mac',622,1043,[item('an-cat','Ấn Cát Xích Phong')],once),
  node('di-vat-bac-minh','Vảy hóa thạch','bac-minh',1053,1154,[item('vay-hoa-thach','Vảy Hóa Thạch Bắc Minh')],once)
];
export const nearHarvest=(map,position,range=30)=>position && harvestSites.find(site=>
  site.map===map && Math.hypot(position.x-site.x,position.y-site.y)<=range);
export const kheDrillHarvest=harvestSites.find(site=>site.id===kheDrillSite);

export const tideExchange={map:'vong-trieu',x:731,y:307,name:'Quầy đổi Bắc Minh'};
export const nearTideExchange=(map,position,range=38)=>position && map===tideExchange.map &&
  Math.hypot(position.x-tideExchange.x,position.y-tideExchange.y)<=range;
