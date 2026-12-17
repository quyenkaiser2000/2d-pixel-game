import {kingArts} from './wolf-king.js';
import {qiRefiningTiers} from '../characters/cultivation-tiers.js';

// Stable slots keep pack members on opposite flanks. Close straight in for the hit.
export function pursuitPoint(mob,target,slot,reach,canWalk) {
  const dx=target.x-mob.x, dy=target.y-mob.y, distance=Math.hypot(dx,dy);
  if (!slot || distance<=reach+5) return target;
  const offset=Math.min(28,(distance-reach)*.85)*(slot%2 ? 1 : -1);
  const x=target.x-dy/distance*offset, y=target.y+dx/distance*offset;
  return canWalk(x,y) ? {x,y} : target;
}

function variant(name,level,hpFactor,guard,color) {
  const {maxHp,attack,defense}=qiRefiningTiers[level-1].stats;
  return {name,level,maxHp:Math.round(maxHp*hpFactor),attack:attack+2,defense:defense+2,guard,color};
}

export const wolfRanks=[
  variant('Tuyết Lang',1,.78,0,'#97e4ef'),
  variant('Tuyết Lang Tinh Anh',2,1.1,36,'#6cead2'),
  variant('Tuyết Lang Biến Dị',3,1.25,44,'#e1a1ff'),
  variant('Tuyết Lang Vương',4,1.65,75,'#ffce73')
];

export function freshWolf(rank) {
  return {rank,art:'',chain:0,hp:wolfRanks[rank].maxHp,poise:wolfRanks[rank].guard,broken:0,impact:0,critical:false,damage:0};
}

export function wolfCue(wolf,dodged) {
  if (!wolf.hp) return ['down','Đã hạ',0];
  if (wolf.broken>0) return ['break','Phá thế · Bạo kích',wolf.broken/2];
  if (wolf.art) {
    const skill=kingArts[wolf.art];
    return ['danger',skill.label+(wolf.chain?' · '+wolf.chain+'/3':''),wolf.age/skill.windup];
  }
  switch (wolf.state) {
    case 'windup': return ['danger','Sắp vồ · Lướt ngang',wolf.age/.64];
    case 'biteWindup': return ['danger','Sắp cắn · Lùi lại',wolf.age/.32];
    case 'lunge': return ['danger','Đang vồ',1];
    case 'recover': return wolf.age<.6
      ? ['open',dodged?'Né thành công · Bạo kích':'Hở thế · Bạo kích',1-wolf.age/.6]
      : ['open','Phản công',1-wolf.age/1.22];
    case 'bite': return ['open',dodged?'Đã né cú cắn':'Phản công',1-wolf.age/.52];
    case 'evade': return ['move','Lách đòn',0];
    default: return ['move',!wolf.target?'Tuần tra':
      wolf.rank>=2 && wolf.hp<=wolfRanks[wolf.rank].maxHp/2?'Cuồng nộ · Tăng tốc':'Áp sát',0];
  }
}
