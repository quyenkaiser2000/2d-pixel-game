import {randomBytes,randomInt} from 'node:crypto';
import {capacity,mainStats,price} from '../src/characters/beast-gear.js';
import {craneFeather} from '../src/characters/crane.js';

export function gearAction(player,animal,kind,branch,command){
 const items=player.journeys.armory?.items??[];
 const stock=player.equipment.materials;
 const [op,id,arg]=command.split(':');
 const invalid={error:'Thao tác trang bị không hợp lệ.'};
 const craft=/^craft:[0-5]:[0-3]$/.test(command);
 if(!craft&&!/^(?:(?:level|grade|roll|lock|equip|remove|salvage):[a-f0-9]{16}|gem:[a-f0-9]{16}:[1-5]|inherit:[a-f0-9]{16}:[a-f0-9]{16})$/.test(command)) return invalid;
 const g=items.find(it=>it.id===id);
 const current=items.find(it=>it.owner===animal.id&&it.slot===g?.slot);
 const locked={error:'Hãy mở khóa trang bị trước.'};
 if(craft){
  if(items.length>=capacity) return {error:'Kho trang bị đã đầy.'};
 }else{
  if(!g) return invalid;
  if(op!=='lock'&&g.locked) return locked;
  if(op==='equip'&&current?.locked) return locked;
  if(op==='equip'&&g===current||op==='remove'&&g!==current||op==='salvage'&&g.owner) return invalid;
  if(op==='inherit'&&(!current||current.id!==arg||current.locked||g.owner||current.level<=g.level)) return invalid;
  if(op==='grade'&&g.grade===4||op==='level'&&g.level===15||op==='gem'&&g.gem===Number(arg)) return invalid;
 }
 const cost=Object.entries(price(op,g,branch?.fiber??craneFeather));
 if(cost.some(([key,n])=>(stock[key]??0)<n)) return {error:'Chưa đủ nguyên liệu.'};
 for(const [key,n] of cost) stock[key]-=n;
 const roll=(slot,old)=> {
  const choices=[0,1,2,3,4].filter(i=>i!==mainStats[slot]&&i!==old);
  return choices[randomInt(choices.length)];
 };
 let message='Đã cập nhật trang bị.';
 switch(op){
  case 'craft':
   items.push({id:randomBytes(8).toString('hex'),kind,slot:+id,set:+arg,grade:0,level:0,sub:roll(+id),gem:0,owner:null,locked:false});
   message='Đã rèn trang bị mới trong kho.';
   break;
  case 'equip':if(current) current.owner=null; g.owner=animal.id;break;
  case 'remove':g.owner=null;break;
  case 'grade':g.grade++;break;
  case 'level':g.level++;break;
  case 'roll':g.sub=roll(g.slot,g.sub);break;
  case 'gem':g.gem=+arg;break;
  case 'lock':g.locked=!g.locked;break;
  case 'inherit':[current.level,g.level]=[g.level,current.level];break;
  case 'salvage':{
   const amount=1+g.grade+Math.floor(g.level/3);
   stock['linh-thiet']=(stock['linh-thiet']??0)+amount;
   items.splice(items.indexOf(g),1);
   message='Đã phân giải, nhận '+amount+' Linh Thiết.';
   break;
  }
 }
 player.journeys.armory={items};
 return {message,gifts:[]};
}
