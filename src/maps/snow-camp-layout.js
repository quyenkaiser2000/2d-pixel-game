// Spawn numbers are persisted by chapter one. Always keep the original pack
// first and append outlying packs, even if one spawn is temporarily blocked.
export const snowHuntSites = [
  {id:'tuyet-dinh-trung', name:'Mỏ Hàn Tinh', x:1908, y:411, spawns:[[1861,422],[1913,375],[1951,426]]},
  {id:'han-nha-thu', name:'Thung Bạch Chi', x:2138, y:1402, spawns:[[2098,1372],[2124,1443],[2192,1391]]},
  {id:'suong-bi-tru', name:'Rừng Tùng Cổ', x:925, y:1534, spawns:[[874,1524],[958,1501],[942,1578]]}
];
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

export const snowClearings=[...Object.values(chapterCamps).flatMap(camp=>camp.sites),snowElite];
