const supply=(id,name,description,costs,effect,chance)=>Object.freeze({id,name,description,costs,effect,chance});
// Đan và tán có tỷ lệ luyện hỏng như mọi loại đan. Bùa, hương và đèn chỉ là ghép vật liệu nên luôn thành.
const powder=(...item)=>supply(...item,.8), strong=(...item)=>supply(...item,.65);
export const fieldSupplies=[
  powder('hoi-xuan-tan','Hồi Xuân Tán','Hồi 25% máu tối đa trong PvE.',{herb:2,'thanh-lien-tu':1},'hp'),
  powder('hoi-khi-tan','Hồi Khí Tán','Hồi 30% chân khí tối đa trong PvE.',{herb:1,'thuy-tuc-nang':2},'qi'),
  powder('duong-tuc-tan','Dưỡng Tức Tán','Hồi 35% thể lực tối đa trong PvE.',{herb:1,'da-suong-bi':1},'stamina'),
  powder('chi-huyet-tan','Chỉ Huyết Tán','Cắt chảy máu của dơi trong Động Băng Mạch.',{herb:2,'vu-lan':1},'bleed'),
  powder('on-mach-dan','Ôn Mạch Đan','Giảm 20% sát thương quái ở Rừng Tuyết và Băng Mạch trong 60 giây.',{herb:1,frost:1},'cold'),
  powder('thanh-nhiet-dan','Thanh Nhiệt Đan','Giảm 20% sát thương quái ở Dung Nham trong 60 giây.',{herb:1,'hoa-tinh':1},'heat'),
  powder('ti-doc-dan','Tị Độc Đan','Giảm 20% sát thương của Sa Giáp Hạt và Nguyệt Ảnh Chu trong 60 giây.',{herb:2,'xich-sa-thach':1},'poison'),
  supply('don-hanh-phu','Độn Hành Phù','Về điểm vào trong cùng bí cảnh hoặc Biển Bắc Minh khi đã rời giao tranh.',{'truc-bi':1,'vo-hai-loa':1,'hai-diem':1},'entrance'),
  supply('hoi-tong-phu','Hồi Tông Phù','Trở về Tông Môn khi đã rời giao tranh.',{'truc-bi':2,'trieu-ngoc':1},'home'),
  supply('linh-hoa-dang','Linh Hỏa Đăng','Soi sáng lối trong Động Băng Mạch trong 60 giây.',{'truc-bi':1,'hoa-tinh':1},'light'),
  supply('khinh-hanh-phu','Khinh Hành Phù','Tăng tốc chạy ngoài giao tranh trong 45 giây.',{'truc-bi':1,'day-hai-dang':2},'speed'),
  supply('tu-linh-huong','Tụ Linh Hương','Tích thêm linh khí bằng một nhịp tĩnh tu ngắn ở Linh Trì.',{herb:2,'linh-lo':2},'cultivation'),
  supply('dan-yeu-huong','Dẫn Yêu Hương','Gọi lại một quái thường đã bị hạ ở bãi săn gần bạn.',{herb:2,'hai-diem':1},'lure'),
  // Bản mạnh dùng nguyên liệu thủ lĩnh và vùng biển, chung hồi chiêu với bản thường.
  strong('dai-hoi-xuan-dan','Đại Hồi Xuân Đan','Hồi 50% máu tối đa trong PvE.',{herb:3,'lien-tam-chau':1},'hp-major'),
  strong('hai-linh-khi-dan','Hải Linh Khí Đan','Hồi 60% chân khí tối đa trong PvE.',{herb:2,'hai-linh-chau':1},'qi-major'),
  strong('lam-trieu-tan','Lam Triều Tán','Hồi 70% thể lực tối đa trong PvE.',{herb:1,'lam-trieu-sa':2},'stamina-major')
];
// Hiệu ứng gốc và mức hồi của bản mạnh.
export const supplyEffectBase=effect=>effect?.endsWith('-major')?effect.slice(0,-6):effect;
export const supplyRestoreShare=effect=>({hp:.25,qi:.3,stamina:.35,'hp-major':.5,'qi-major':.6,'stamina-major':.7})[effect];
export const fieldSupplyById=new Map(fieldSupplies.map(item=>[item.id,item]));

export const fieldPeaceMs=5000;
export const fieldSpeedActive=(until,lastCombatAt,now)=>until>now && now-lastCombatAt>=fieldPeaceMs;
