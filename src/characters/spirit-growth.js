import {restoreArena} from './spirit-arena.js';
export const grades=['Phàm','Linh','Huyền','Địa','Thiên','Thần','Tiên'];
export const traits=['Lực','Thể','Cốt','Mẫn','Linh'];
export const paths={
  tiger:['Bạch Hổ','Tu La Ma Hổ'],crane:['Tiên Hạc','Phong Hạc'],
  deer:['Thần Lộc','Nguyệt Lộc'],kun:['Côn Bằng','Huyền Côn']
};
const limit=(v,max)=>Number.isSafeInteger(v)?Math.max(0,Math.min(max,v)):0;
export function growth(animal) {
  const s=animal.spirit??{};
  const values=traits.map((_,i)=>limit(s.values?.[i],147));
  const aptitude=traits.map((_,i)=>limit(s.aptitude?.[i],100)||
    Math.min(100,35+limit(animal.potential?.[i%4]-480,64)+(i===4?1:0)));
  const ranks=Object.fromEntries((animal.skills??[]).filter(id=>typeof id==='string' && /^[a-z-]+$/.test(id))
    .map(id=>[id,limit(s.ranks?.[id],9)]));
  const q=s.quest;
  const quest=q && Number.isSafeInteger(q.deadline)?{step:limit(q.step,6),answer:limit(q.answer,2),deadline:q.deadline}:undefined;
  const arena=restoreArena(q?.arena);
  if (quest && arena) quest.arena=arena;
  return {ranks,threshold:limit(s.threshold,3),...(quest?{quest}:{}),auto:s.auto!==false,gift:limit(s.gift,3),values,aptitude,grade:limit(s.grade,6),path:animal.tier>=4?limit(s.path,2):0,
    heart:limit(s.heart,900),rank:limit(s.rank,9),linked:s.linked===true,
    lock:limit(s.lock,5),trial:limit(s.trial,4)};
}

export const gifts={
  tiger:['Hổ Uy','Thiết Cốt','Lôi Bộ'],
  crane:['Phong Nhận','Vũ Hộ','Khinh Vân'],
  deer:['Lộc Giác','Sinh Cơ','Tụ Linh'],
  kun:['Hải Nha','Huyền Giáp','Hải Lưu']
};

export const recipes=[
  ['Linh Quả',1],['Linh Thú Đan',3],['Thân Mật Đan',2],['Tẩy Tủy Đan',2],
  ['Tẩy Linh Đan',3],['Định Linh Phù',3],['Yêu Đan',4],['Huyết Tinh',8],
  ['Mảnh Chân Huyết',2],['Chân Huyết',0],['Hồn Thạch',5],['Ngộ Tính Đan',2],
  ['Linh Thú Quyết',4],['Chuyển Sinh Đan',15]
].map(([label,cost],i)=>({id:'linh-thu-'+i,label,cost,available:true,source:'Linh Thú · Bồi dưỡng'}));
export const uses=['fruit','elixir','heart','reset','roll','','trial','trial','','trial','grade','rank','',''];
