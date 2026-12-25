// Spawn numbers are persisted by chapter one. Always keep the original pack
// first and append outlying packs, even if one spawn is temporarily blocked.
export const snowHuntSites = [
  {id:'tuyet-dinh-trung', name:'Mỏ Hàn Tinh', x:1908, y:411, spawns:[[1861,422],[1913,375],[1951,426]]},
  {id:'han-nha-thu', name:'Thung Bạch Chi', x:2138, y:1402, spawns:[[2098,1372],[2124,1443],[2192,1391]]},
  {id:'suong-bi-tru', name:'Rừng Tùng Cổ', x:925, y:1534, spawns:[[874,1524],[958,1501],[942,1578]]}
];
// Bãi quái mới ở phần Rừng Tuyết mở rộng. Số thứ tự spawn được nhiệm vụ đếm, chỉ nối thêm ở cuối.
export const snowWildSites = [
  {id:'bach-vi-thu', name:'Hang Thử Sương', x:444, y:1400, spawns:[[397,1411],[449,1364],[487,1415]]},
  {id:'bang-tam', name:'Bãi Kén Băng', x:1762, y:1732, spawns:[[1715,1743],[1767,1696],[1805,1747]]},
  {id:'han-son-tru', name:'Hang Trư Vương', x:2226, y:558, spawns:[[2226,558]]}
];
// Vùng nhiệm vụ: các trại chương một và bãi quái mới, khóa theo mã loài.
export const snowWildCamps = Object.fromEntries(snowWildSites.map(site=>[site.id,{x:site.x,y:site.y,spawns:site.spawns,sites:[site]}]));
// Phù Ảnh tụ ở bãi giấy phù cháy dở, chỉ có trên máy chủ. Không đánh trước.
export const sealRuin={id:'phu-anh', name:'Bãi Phù Tàn', x:300, y:1050, spawns:[[258,1036],[342,1028],[292,1090],[352,1082]]};
export const snowElite={id:'tuyet-dinh-tinh-anh', name:'Khe Hàn Sương', x:1220, y:1045};

function chapterCamp(id,name,x,y,spawns) {
  const sites=[{id,name,x,y,spawns},...snowHuntSites.filter(site=>site.id===id)];
  return {x,y,spawns,sites};
}

export const chapterCamps = {
  'han-nha-thu':chapterCamp('han-nha-thu','Bờ Đông',389,554,[[350,552],[406,519],[411,591]]),
  'tuyet-dinh-trung':chapterCamp('tuyet-dinh-trung','Bờ Nam hồ băng',766,308,[[724,300],[790,277],[784,347]]),
  'suong-bi-tru':chapterCamp('suong-bi-tru','Suối Cạn',1083,586,[[1038,613],[1087,540],[1124,605]])
};

// Các khoảng trống có từ lúc gieo rừng. Thêm một chỗ vào đây là cả khu rừng bị gieo lại khác đi,
// nên bãi mở sau (Bãi Phù Tàn) chỉ đốn cây tại chỗ.
export const seededClearings=[...Object.values(chapterCamps).flatMap(camp=>camp.sites),snowElite,...snowWildSites];
export const snowClearings=[...seededClearings,sealRuin];
export const snowQuestCamps={...chapterCamps,...snowWildCamps};
