import {randomInt} from 'node:crypto';
import {craneXpThresholds,craneFeather} from '../src/characters/crane.js';
import {mountStableSlots} from '../src/characters/mount-stable.js';
import {recipes,uses,growth,grades,paths,traits} from '../src/characters/spirit-growth.js';
import {available,levelOf} from '../src/characters/resonance.js';

export function trainSpirit(player,animal,kind,branch,id,roll=()=>randomInt(35,101)) {
  if (!animal) return {error:'Hãy chọn Linh Thú.'};
  const s=growth(animal);
  const material=branch?.fiber??craneFeather;
  const stock=player.equipment.materials;
  let cost=0;
  let message='Đã bồi dưỡng Linh Thú.';
  if (/^craft([0-9]|1[0-3])$/.test(id)) {
    const item=recipes[Number(id.slice(5))];
    const source=item.cost?material:recipes[8].id;
    const needed=item.cost||8;
    if ((stock[source]??0)<needed) return {error:'Thiếu nguyên liệu.'};
    stock[source]-=needed;
    stock[item.id]=(stock[item.id]??0)+1;
    return {message:'Đã chế tạo '+item.label+'.',gifts:[]};
  }
  if (id==='auto') {
    s.auto=!s.auto;
  } else if (/^build[0-4]$/.test(id) && available(animal)>0) {
    s.values[Number(id.at(-1))]+=available(animal);
  } else if (id==='fruit'||id==='elixir') {
    const cap=animal.tier===1?craneXpThresholds[4]:craneXpThresholds.at(-1);
    const item=recipes[uses.indexOf(id)];
    if (animal.xp>=cap || !(stock[item.id]>0)) return {error:'Thiếu vật phẩm hoặc đã đủ EXP.'};
    stock[item.id]--;
    animal.xp=Math.min(cap,animal.xp+(id==='fruit'?30:100));
  } else if (id==='link') {
    for (const other of mountStableSlots(player)) if (other?.spirit?.linked) other.spirit.linked=false;
    s.linked=true;
    message='Đã liên kết chính. Xuống thú vẫn giữ cộng hưởng.';
  } else if (/^point[0-4]$/.test(id) && available(animal)>0) {
    s.values[Number(id.at(-1))]++;
  } else if (/^gift[123]$/.test(id) && animal.tier>=2 && s.gift!==Number(id.at(-1))) {
    cost=s.gift?4:0;
    s.gift=Number(id.at(-1));
  } else if (id==='reset' && s.values.some(Boolean)) {
    cost=2;
    s.values.fill(0);
  } else if (id==='grade' && s.grade<6) {
    cost=5*(++s.grade);
    message='Đạt phẩm chất '+grades[s.grade]+'.';
  } else if (id==='heart' && s.heart<900) {
    cost=2;
    s.heart+=Math.min(50,900-s.heart);
  } else if (/^train-[a-z-]+$/.test(id) && Object.hasOwn(s.ranks,id.slice(6)) && s.ranks[id.slice(6)]<9) {
    cost=2*(++s.ranks[id.slice(6)]);
  } else if (/^threshold[0-3]$/.test(id)) {
    s.threshold=Number(id.at(-1));
  } else if (id==='rank' && s.rank<9 && animal.skills.length) {
    cost=2*(++s.rank);
  } else if (/^lock[0-5]$/.test(id)) {
    s.lock=Number(id.at(-1));
  } else if (id==='roll') {
    cost=s.lock?6:3;
    s.aptitude=traits.map((_,i)=>s.lock===i+1?s.aptitude[i]:Math.max(s.aptitude[i],roll()));
  } else if (/^path[12]$/.test(id) && animal.tier>=4 && s.path!==Number(id.at(-1))) {
    cost=s.path?15:0;
    s.path=Number(id.at(-1));
    message='Đã chọn '+paths[kind][s.path-1]+'.';
  } else if (id==='trial' && s.trial<4 && animal.tier>s.trial+1 &&
      levelOf(animal)>=[5,15,30,50][s.trial] && animal.bond+s.heart>=[50,100,300,600][s.trial]) {
    cost=4*(++s.trial);
    message='Đột phá tầng '+s.trial+'.';
  } else return {error:'Chưa đủ điều kiện bồi dưỡng.'};
  // Offer crafted supplies first. Older inventories can still pay in local materials.
  const index=id.startsWith('train-')?11:id==='trial'?[6,7,7,9][s.trial-1]:id.startsWith('gift')?12:id.startsWith('path')?13:uses.indexOf(id);
  const item=recipes[index];
  const debit=[];
  if (cost && item) {
    const count=index===9?1:Math.floor(cost/item.cost);
    const used=Math.min(count,stock[item.id]??0);
    if (used) {
      debit.push([item.id,used]);
      cost-=used*(item.cost||16);
    }
    if (id==='roll' && s.lock && stock[recipes[5].id]>0 && cost>=3) {
      debit.push([recipes[5].id,1]);
      cost-=3;
    }
  }
  if ((stock[material]??0)<cost) return {error:'Thiếu nguyên liệu của loài này.'};
  for (const [key,count] of debit) stock[key]-=count;
  if (cost) stock[material]-=cost;
  animal.spirit=s;
  return {message,gifts:[]};
}
