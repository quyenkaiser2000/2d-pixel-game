import {combatSites} from './dung-nham/expedition-layout.js';

const camp=(id,name,art,area,hp,attack,defense,points,elite=false)=>Object.freeze({id,name,art,area,hp,attack,defense,points,elite});
export const huntCamps=new Map([
  ['rung-tuyet',[
    camp('han-nha-thu','Hàn Nha Thử','han-nha-thu','rung-tuyet',22,5,1,[[319,280],[353,284],[382,267]]),
    camp('tuyet-dinh-trung','Tuyết Đinh Trùng','tuyet-dinh-trung','rung-tuyet',26,4,3,[[635,154],[656,174],[679,149]]),
    camp('suong-bi-tru','Sương Bì Trư','suong-bi-tru','rung-tuyet',34,7,4,[[1148,378],[1163,401],[1201,402]]),
    camp('tuyet-dinh-tinh-anh','Tuyết Đinh Tinh Anh','tuyet-dinh-trung','rung-tuyet',119,11,5,[[700,208]],true)
  ]],
  ['lien-vu',[
    camp('thuy-tuc-oa','Thủy Tức Oa','han-nha-thu','lien-vu',82,13,6,[[1281,1660],[1432,1704]]),
    camp('vu-lan-ngu','Vụ Lân Ngư','tuyet-dinh-trung','lien-vu',108,16,7,[[1170,1530],[1352,1519]]),
    camp('lien-dam-yeu-ngu','Liên Đàm Yêu Ngư','tuyet-dinh-trung','lien-vu',440,24,10,[[1048,1411]],true),
    camp('nguyet-anh-chu','Nguyệt Ảnh Chu','tuyet-dinh-trung','lien-vu',620,61,24,[[1960,1280],[2040,1310]])
  ]],
  ['sa-mac',[
    camp('phong-nha-tru','Phong Nha Trư','suong-bi-tru','sa-mac',174,22,12,[[380,1040],[420,1040],[460,1020]]),
    camp('sa-giap-hat','Sa Giáp Hạt','tuyet-dinh-trung','sa-mac',210,26,16,[[540,1020],[500,1040]]),
    camp('sa-giap-thu-linh','Sa Giáp Thủ Lĩnh','tuyet-dinh-trung','sa-mac',790,39,20,[[620,1060]],true)
  ]],
  ['dung-nham',[
    camp('hoa-nham-tich','Hỏa Nham Tích','han-nha-thu','dung-nham',430,44,24,
      [[combatSites[0].center[0]-34,combatSites[0].center[1]],combatSites[0].center]),
    camp('xich-giap-trung','Xích Giáp Trùng','tuyet-dinh-trung','dung-nham',560,53,29,
      [[combatSites[1].center[0]+36,combatSites[1].center[1]],combatSites[1].center]),
    camp('dung-nham-hoa-tich','Dung Nham Hỏa Tích','suong-bi-tru','dung-nham',2075,92,34,[combatSites.at(-1).center],true)
  ]],
  ['vong-trieu',[
    camp('hai-giap-trung','Hải Giáp Trùng','tuyet-dinh-trung','vong-trieu',740,72,30,[[1190,632],[1280,642]])
  ]]
]);
export const huntSpecies=new Map([...huntCamps.values()].flat().map(species=>[species.id,species]));
