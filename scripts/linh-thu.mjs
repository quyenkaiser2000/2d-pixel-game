import {recipe,restoreSpirit} from '../src/characters/linh-thu.js';
import {craneFeather,craneProfile,activeCraneRecord} from '../src/characters/crane.js';

export function managePet(player,branch,command,birdId,targetId) {
  const animal=(branch?.activeRecord??activeCraneRecord)(player);
  const fail=error=>({error});
  if(!animal||animal.id!==birdId) return fail('Hãy chọn lại linh thú.');
  const s=animal.spirit??=restoreSpirit(animal);
  const change=/^(mode|threshold|priority|auto|equip)-([0-3])$/.exec(command);
  if(change) {
    const [,op,key]=change,i=Number(key);
    if(op==='equip'&&s.gear[i].rank) s.gear[i].on=!s.gear[i].on;
    else if(i>2||op==='equip') return fail('Lựa chọn không hợp lệ.');
    else if(op==='auto') s.off^=1<<i;
    else if(op==='threshold') s.threshold=30+i*20;
    else s[op]=i;
  } else if(command==='boss') s.boss=!s.boss;
  else {
    const cost=recipe(s,command,branch?.fiber??craneFeather,animal.tier);
    const stock=player.equipment.materials;
    if(!cost||Object.entries(cost).some(([id,n])=>!(stock[id]>=n))) return fail('Thiếu nguyên liệu hoặc đã đạt tối đa.');
    const [op,key]=command.split('-');
    const item=s.gear[key];
    if(op==='forge'){
      if(!['0','1'].includes(targetId)) return fail('Chọn bộ linh trang.');
      Object.assign(item,{set:Number(targetId),rank:1,on:true});
    } else if(op==='temper') item.rank++;
    else if(op==='convert') item.set=1-item.set;
    else if(op==='refine') item.grade++;
    else if(op==='quality') s.grade++;
    else if(op==='tonic'){
      if(animal.bond>=100) return fail('Thân mật đã đầy.');
      animal.bond=Math.min(100,animal.bond+20);
    } else if(op==='revive'){
      if(!animal.deployed) return fail('Linh thú chưa xuất chiến.');
      s.medicine++;
    } else if(op==='evolution'){
      if((branch?.profile??craneProfile)(player).level<animal.tier*10) return fail('Chưa đạt cấp tiến hóa.');
      animal.tier++;
    }
    for(const [id,n] of Object.entries(cost)) stock[id]-=n;
  }
  return {message:command==='evolution'?'Tiến hóa thành công.':'Đã cập nhật linh thú.'};
}
