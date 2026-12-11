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

const swordSilhouettes={
  'kiem-bach-nha':[[5,-1],[12,-5],[16,-3],[23,-7],[36,-3],[26,2],[16,1],[11,4]],
  'kiem-quang-bang-vu':[[5,1],[10,-2],[19,-9],[27,-7],[40,-2],[28,2],[18,5],[12,2]],
  'kiem-truc-tap':[[5,-1],[10,-3],[30,-3],[34,-1],[30,1],[10,1]]
};
export function drawHuntSword(ctx,look) {
  const points=swordSilhouettes[look.id];
  if (!points) return;
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
  ctx.fillStyle=look.color;
  ctx.fill();
  ctx.fillStyle='#effbff';
  if (look.id==='kiem-quang-bang-vu') {
    ctx.fillRect(19,-11,2,2);
    ctx.fillRect(28,-9,2,2);
    ctx.fillRect(34,2,2,2);
  } else if (look.id==='kiem-truc-tap') {
    ctx.fillStyle='#6e7c43';
    for (const x of [13,20,27]) ctx.fillRect(x,-3,1,4);
  }
}
