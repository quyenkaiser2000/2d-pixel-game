import {petStone} from './pet-eggs.js';

// Persist only player choices and investment. Combat values are always derived.
export const grades=['Phàm','Linh','Huyền','Địa','Thiên'];
// Phẩm gốc của từng loài. Mỗi con nâng thêm được tối đa hai phẩm.
export const baseGrade={crane:0,deer:1,tiger:2,kun:2};
export const gradeSteps=2;
export const topGrade=kind=>baseGrade[kind]+gradeSteps;
export const roles={crane:'Tăng tốc · Giải hiệu ứng',deer:'Trị liệu · Hồi phục',tiger:'Tăng sát thương · Hộ thân',kun:'Che chắn · Giảm sát thương'};
export const unlock=[1,2,4,3,5];
export const abilities={
  crane:[
    ['Thanh Phong','gio','Tăng 15% tốc độ di chuyển trong 4 giây.',14],
    ['Vũ Hộ','vu','Dựng khiên 10% sinh lực tối đa trong 6 giây.',18],
    ['Cửu Thiên Phong','vu-lan','Giải làm chậm và hồi 10% chân khí.',24],
    ['Khinh Vũ','han-vu','Thân pháp tăng 15 điểm.'],
    ['Thiên Âm','lien-tam-chau','Giảm 20% thời gian hồi chiêu.']
  ],
  deer:[
    ['Hồi Xuân','hoi-xuan-tan','Hồi ngay 10% máu cho chủ nhân.',12],
    ['Linh Thảo Quyết','son-loc-thao','Hồi 2% máu mỗi giây trong 5 giây.',20],
    ['Vạn Mộc Sinh','thanh-lien-tu','Hồi 12% máu cho chủ và đồng đội trong 140 bước.',30],
    ['Mộc Tâm','loc-ngoc-truc','Linh lực tăng 15 điểm.'],
    ['Sinh Sinh','loc-an-tien','Tăng 25% hiệu quả hồi máu.']
  ],
  tiger:[
    ['Hổ Thế','ho-phach','Khi giao tranh, tăng 10% sát thương đòn đánh và kỹ năng của chủ nhân trong 4 giây.',7],
    ['Hổ Bộ','fang','Khi di chuyển trong giao tranh, tăng 15% tốc độ cho chủ nhân trong 4 giây.',12],
    ['Bạch Hổ Khiếu','ho-an-than','Khi máu thấp, tạo khiên bằng 10% máu tối đa của chủ nhân trong 6 giây.',18],
    ['Săn Mồi','ho-an-lam','Tăng 8% bạo kích của Hổ để tính lực chiến.'],
    ['Hổ Uy','ho-an-huyen','Tăng 20% công kích của Hổ để tính lực chiến.']
  ],
  kun:[
    ['Huyền Thủy Giáp','huyen-thuy-giap','Dựng khiên 14% máu tối đa trong 6 giây.',16],
    ['Hải Triều','hai-trieu','Khi máu thấp, hồi 8% máu tối đa cho chủ nhân.',12],
    ['Bắc Minh Thôn Phệ','bac-minh-thon-phe','Khi giao tranh, giảm sát thương chủ nhân nhận trong 4 giây (20% khi đánh quái, 10% khi PvP).',24],
    ['Thủy Linh','thuy-linh','Phòng ngự tăng 12 điểm.'],
    ['Côn Bằng','con-bang-ngu-hai','Tăng 25% sinh lực.']
  ]
};
export function petSkillName(kind,i) {
  return abilities[kind]?.[i]?.[0];
}
export const slots=[
  ['Linh Giáp','tiger-giap','Thủ',3],['Linh Châu','kun-chau','Linh lực',4],
  ['Linh Hoàn','lien-tam-chau','Công',3],['Hộ Tâm Ngọc','trieu-ngoc','Máu',24]
];
export const sets=['Thiên Vệ','Phá Quân'];
const int=(v,max)=>Number.isInteger(v)&&v>=0?Math.min(max,v):0;
export function restoreSpirit(data,kind='crane') {
  const s=data?.spirit??{};
  const gear=slots.map((_,i)=>{
    const item=s.gear?.[i];
    const old=i===0?'yen':i===1?Object.keys(data?.gear??{}).find(k=>k!=='yen'):undefined;
    const rank=int(item?.rank??(old?data?.gear?.[old]:0),10);
    return {rank,set:int(item?.set,1),grade:int(item?.grade,4),on:rank>0 && (item?item.on!==false:!!data?.gearOn?.includes?.(old))};
  });
  return {gear,grade:Math.max(baseGrade[kind],int(s.grade,topGrade(kind))),threshold:[30,50,70].includes(s.threshold)?s.threshold:50,
    off:int(s.off,7),medicine:int(s.medicine,1e12)};
}
export function petStats(a,kind) {
  const s=a.spirit??restoreSpirit(a,kind);
  const p=a.attributes??{},t=a.tier,l=a.level??1;
  const scale=(1+s.grade*.08+(a.bond||0)/1000+Math.max(0,(a.aptitude??1920)-1920)/2500);
  const counts=sets.map((_,set)=>s.gear.filter(g=>g.on&&g.set===set).length);
  const [guard,magic,power,life]=s.gear.map((g,i)=>g.on?slots[i][3]*(g.rank+g.grade*2):0);
  const sub=s.gear.reduce((n,g)=>n+(g.on?g.grade:0),0);
  const hp=Math.round((85+14*l+life+9*(p.life??p.stamina??0))*scale*(kind==='kun'&&t===5?1.25:1)*(counts[0]>=2?1.15:1));
  const attack=Math.round((5+1.1*l+power+(p.power??0))*scale*(kind==='tiger'?(t===5?1.44:1.2):1)*(counts[1]>=2?1.15:1));
  const defense=Math.round((3+l*.6+guard+(p.guard??0)+(kind==='kun'&&t>=3?12:0))*scale*(counts[0]===4?1.25:1));
  const spirit=Math.round((6+l+magic+(p.spirit??0)+(kind==='deer'&&t>=3?15:0))*scale);
  const agility=10+l+(p.agility??0)+(kind==='crane'&&t>=3?15:0)+(a.trait===1?5:0)+sub;
  const crit=5+(kind==='tiger'&&t>=3?8:0)+(counts[1]===4?12:0);
  return {hp,attack,defense,spirit,agility,crit,counts,power:Math.round(hp/4+attack*5+defense*3+spirit*2+agility+crit*4)};
}
// Thú Linh Thạch cho từng việc: tiến hóa 23, nâng hai phẩm 18, bốn món đồ lên +10 là 52, nâng phẩm bốn món là 40.
export const evolutionCost=[2,4,7,10];
export const gradeCost=[6,12];
const temperCost=rank=>rank<7?1:2;
export function recipe(s,id,kind,tier) {
  const stones=count=>({[petStone]:count});
  if(id==='evolution') return tier<5?stones(evolutionCost[tier-1]):undefined;
  if(id==='quality') return s.grade<topGrade(kind)?stones(gradeCost[s.grade-baseGrade[kind]]):undefined;
  if(id==='tonic') return {'hoi-xuan-tan':1};
  if(id==='revive') return {'dai-hoi-xuan-dan':1};
  const [,op,i]=/^(forge|temper|refine|convert)-([0-3])$/.exec(id)??[];
  const g=s.gear[i];
  if(op==='forge'&&!g.rank || op==='convert'&&g.rank) return stones(1);
  if(op==='temper'&&g.rank&&g.rank<10) return stones(temperCost(g.rank));
  if(op==='refine'&&g.rank&&g.grade<4) return stones(g.grade+1);
}
