const look=(id,name,slot,color,rarity='rare')=>Object.freeze({id,name,slot,color,rarity});
export const huntCosmetics=[
  look('tho-san-tuyet-lam','Thợ Săn Tuyết Lâm','title','#d7ebfc'),
  look('khung-tuyet-nha','Khung Tuyết Nha','frame','#97cde8'),
  look('ao-choang-da-soi','Áo Choàng Da Sói','cloak','#a9bbcd'),
  look('kiem-bach-nha','Kiếm Bạch Nha','sword','#dcecf6','epic'),
  look('pha-bang','Phá Băng','title','#88eaff'),
  look('khung-huyen-bang','Khung Huyền Băng','frame','#71d4ed'),
  look('kiem-quang-bang-vu','Kiếm Quang Băng Vũ','sword','#7eeeff','epic'),
  look('han-vu','Bước Chân Hàn Vụ','trail','#94dfff'),
  look('bac-minh-tran-hai','Bắc Minh Trấn Hải','title','#7eccf2','epic'),
  look('khung-hai-trieu','Khung Hải Triều','frame','#67d6e4','epic'),
  look('vet-song-con','Vệt Sóng Côn Bắc Minh','mountWake','#72e4ff'),
  look('vay-lam-ngoc','Vây Lam Ngọc','mountFin','#79e9dc','legendary'),
  look('kiem-truc-tap','Kiếm Trúc Tập','sword','#bbdd77','common'),
  look('kiem-dau','Kiếm Đấu','title','#e8c280'),
  look('khung-vo-dai','Khung Võ Đài','frame','#ddad6a'),
  look('bua-ren-linh-hoa','Búa Rèn Linh Hỏa','forge','#ffbb77')
];
export const huntLookById=new Map(huntCosmetics.map(look=>[look.id,look]));
export const huntLookKey=id=>'mac-'+id;
export function activeHuntLooks(materials={}) {
  return huntCosmetics.filter(({id})=>materials[id]>0 && materials[huntLookKey(id)]===1).map(({id})=>id);
}

export function equippedHuntLook(player,slot) {
  const active=player?.huntLooks??activeHuntLooks(player?.equipment?.materials);
  return active.map(id=>huntLookById.get(id)).find(look=>look?.slot===slot);
}
