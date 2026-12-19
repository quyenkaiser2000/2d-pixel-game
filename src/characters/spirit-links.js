import {loadout} from './beast-gear.js';
import {linkedPair} from './resonance.js';
import {groundBranches} from './mount-stable.js';
import {growth} from './spirit-growth.js';

export const links={
  tiger:['Hổ Uy','Lôi kiếm','Quyền chấn','Lôi Ảnh'],
  crane:['Phong nhận','Đường gió','Phong quyền','Dẫn Phong'],
  deer:['Tụ Linh','Hoàn khí','Sinh Cơ','Thanh Tâm'],
  kun:['Thủy Ấn','Triều nổ','Bắc Minh','Thủy Giáp']
};
export function spiritLink(player) {
  const [a]=linkedPair(player);
  if (!a || a.tier<3) return null;
  const kind=groundBranches.find(b=>player.journeys[b.journey]?.slots?.includes(a))?.kind??'crane';
  const s=growth(a);
  const {suit}=loadout(player,a,kind);
  return {id:a.id,kind,suit,path:s.path,rank:s.rank,tier:a.tier,enabled:s.auto!==false,
    poise:(kind==='tiger'?5:2)+s.trial+(suit===0&&s.auto!==false?5:0),insight:Math.round(s.aptitude[4]+s.values[4]/3)};
}
export function linkType(cast) {
  if (cast?.swordId==='kiem-khi') return cast.index===2?1:0;
  if (cast?.swordId) return 3;
  if (['pha-son-quyen','tan-bo-chan-quyen','tran-nhac','phi-long-quyen','ban-long-vuc','thang-long-giang-the'].includes(cast?.skill?.id)) return 2;
  return -1;
}
