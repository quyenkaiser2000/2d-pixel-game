import {difficultyModes} from '../difficulty.js';
import {iceVeinMapId,rooms} from './layout.js';
import {iceBatIds} from './bat-rules.js';
import {iceBoss} from './boss-rules.js';

/* Quái canh Dược Cốc và Mỏ Hàn Tinh. Bãi Nghỉ và cầu băng để trống cho đội nghỉ, Hồ Lõi chỉ có boss.
   art, wild: hình quái Rừng Tuyết dùng lại. Hạ hết quái thì phong ấn ở mỏ mở. */
const line=(name,reach,width,windup,recovery,extra)=>({name,shape:'line',reach,width,windup,recovery,...extra});
const circle=(name,reach,windup,recovery,extra)=>({name,shape:'circle',reach,windup,recovery,...extra});
const power={normal:{hp:110,attack:22,defense:8},elite:{hp:380,attack:34,defense:11},mini:{hp:1200,attack:48,defense:14}};
const species=(rank,type,name,art,scale,attacks,look)=>Object.freeze({id:`${iceVeinMapId}-${rank}-${type}`,rank,name,art,scale,attacks,
  area:iceVeinMapId,trial:iceVeinMapId,elite:rank!=='normal',points:[],color:'#bdeaff',...power[rank],...look});

export const icePackSpecies=[
  species('normal',0,'Hàn Nha Thử','han-nha-thu',1.15,[line('Cắn táp',34,14,560,860)]),
  species('normal',1,'Băng Tàm','tuyet-dinh-trung',1.15,[line('Phun tơ băng',84,13,700,1050)],
    {wild:'bang-tam',tint:'hue-rotate(95deg) saturate(1.3) brightness(1.15)'}),
  species('normal',2,'Tuyết Đinh Trùng','tuyet-dinh-trung',1.15,[line('Phun băng',80,13,680,980)]),
  species('normal',3,'Sương Bì Trư','suong-bi-tru',1.15,[line('Húc xé tuyết',92,18,760,1250,{charge:66})]),
  species('elite',0,'Bạch Vĩ Thử Vương','han-nha-thu',1.2,[line('Quẫy đuôi tuyết',62,20,720,1100),circle('Sương mù hồ ảnh',64,900,1250)],
    {wild:'bach-vi-thu',tint:'grayscale(.75) brightness(1.35)'}),
  species('elite',1,'Thiết Giáp Sương Trư','suong-bi-tru',1.2,[line('Húc nanh',104,22,800,1300,{charge:62}),circle('Dậm đất băng',70,960,1400)],
    {tint:'saturate(1.5) brightness(.92)'}),
  species('mini',0,'Trấn Mỏ Trư Vương','suong-bi-tru',1.75,[line('Phá Sơn Húc',138,30,880,1300,{charge:58}),circle('Hàn Địa Chấn',86,1050,1500),
    circle('Băng Trụ Trồi',66,1000,1450,{aim:180})],{wild:'han-son-tru',tint:'grayscale(.55) brightness(.78) contrast(1.2)'})
];
const byId=new Map(icePackSpecies.map(s=>[s.id,s]));
export const iceGuardianSpecies=icePackSpecies.at(-1).id;

// [loại quái thường, x, y, loại tinh anh đi cùng]
const camps=[
  [0,620,8060],[1,760,8130],[0,1010,7750,0],[0,1620,7750],[1,1800,7720],[1,2060,7490,0],
  [2,3180,6820],[3,3360,6470,1],[2,3420,6740],[2,3920,6640],[3,4080,6370,1],[3,4330,6290]
];
export function icePackSpawns() {
  const slots=[], add=(rank,type,x,y,pack)=>slots.push({species:byId.get(`${iceVeinMapId}-${rank}-${type}`),x,y,pack});
  camps.forEach(([type,x,y,elite],pack)=>{
    for (const side of [-1,1]) add('normal',type,x+side*42,y+side*14,pack);
    if (elite!==undefined) add('elite',elite,x,y-62,pack);
  });
  add('mini',0,3610,6620,camps.length);
  return slots;
}

// Bảng tiến độ dùng chung với ba bí cảnh kia. Hàng thứ tư là ba con dơi canh cửa thứ hai.
export const icePlan=Object.freeze({id:iceVeinMapId,name:'Động Băng Mạch',color:'#9fe4ff',boss:iceBoss.name,bossArea:rooms.lake.name,
  counts:Object.freeze([...['normal','elite','mini'].map(rank=>icePackSpawns().filter(slot=>slot.species.rank===rank).length),iceBatIds.length])});
export const iceStep=progress=>progress.crystal?'Hạ dơi băng':'Phá phong ấn mỏ';

export function icePackStats({hp,attack,defense,attacks},mode,size) {
  const rule=difficultyModes[mode];
  return {hp:Math.round(hp*rule.hp*(1+.35*(size-1))),attack:Math.round(attack*rule.damage),defense:Math.round(defense*rule.armor),
    attacks:attacks.map(move=>({...move,windup:Math.round(move.windup/rule.speed),recovery:Math.round(move.recovery/rule.speed)}))};
}
