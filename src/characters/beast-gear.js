// Stat order follows resonance.keys. Set thresholds stack at 2, 4 and 6.
export const attributes=['Công','Sinh lực','Phòng','Thể lực','Chân khí'];
export const quality=['Phàm','Linh','Huyền','Địa','Thiên'];
export const species={crane:'Hạc',deer:'Lộc',tiger:'Hổ',kun:'Côn'};
export const capacity=48;
export const sets=[
 {name:'Phá Quân',stats:[0,0],effect:'+5 phá thế và +5% sát thương liên kết'},
 {name:'Huyền Vũ',stats:[1,2],effect:'Tạo khiên 4% sinh lực trong 4,5 giây'},
 {name:'Thanh Phong',stats:[3,4],effect:'Giảm 20% hồi liên kết và hoàn 200 ms lướt trong PvE'},
 {name:'Trường Sinh',stats:[1,4],effect:'Hồi 2% sinh lực'}
];
export const mainStats=[1,2,0,3,4,0];
export function slots(kind){
 return ['Yên','Giáp',kind==='tiger'?'Nanh':'Linh khí',
   ({crane:'Linh vũ',kun:'Vây',tiger:'Vuốt',deer:'Móng'})[kind],'Chuông','Linh châu'];
}
export function restoreArmory(saved,animals){
 const items=[],seen=new Set(),used=new Set();
 const owners=new Set(animals.filter(Boolean).map(a=>a.id));
 for(const g of Array.isArray(saved?.items)?saved.items:[]){
  if(items.length>=capacity) break;
  if(typeof g?.id!=='string'||!/^[a-f0-9]{16}$/.test(g.id)||seen.has(g.id)||typeof g.kind!=='string'||!Object.hasOwn(species,g.kind)) continue;
  const item={id:g.id,kind:g.kind};
  const limits={slot:5,set:3,grade:4,level:15,sub:4,gem:5};
  if(!Object.entries(limits).every(([key,max])=>Number.isInteger(g[key])&&g[key]>=0&&g[key]<=max)) continue;
  for(const key in limits) item[key]=g[key];
  const key=g.owner+'#'+g.slot;
  item.owner=owners.has(g.owner)&&!used.has(key)?g.owner:null;
  item.locked=g.locked===true;
  used.add(key);
  seen.add(item.id);
  items.push(item);
 }
 return {items};
}
export function price(op,g,fiber){
 switch(op){
  case 'craft':return {[fiber]:4,'linh-thiet':2};
  case 'level':return {[fiber]:1+Math.floor(g.level/3),'linh-thiet':1+Math.floor(g.level/5)};
  case 'grade':return {[fiber]:5*(1+g.grade),'linh-thiet':3*(1+g.grade)};
  case 'roll':return {[fiber]:3};
  case 'gem':return {'linh-thu-10':1,'linh-thiet':3};
  default:return {};
 }
}
export function pieceStats(g,kind){
 const main=mainStats[g.slot];
 const primary=4+g.grade*2+g.level+2*Math.floor(g.level/3);
 return [[main,Math.round(primary*(g.kind===kind?1.25:1))],[g.sub,2+g.grade],...(g.gem?[[g.gem-1,6]]:[])];
}
export function loadout(player,a,kind){
 const items=(player.journeys.armory?.items??[]).filter(g=>g.owner===a.id);
 const counts=sets.map(()=>0),stats=attributes.map(()=>0);
 for(const g of items){
  counts[g.set]++;
  for(const [stat,n] of pieceStats(g,kind)) stats[stat]+=n;
 }
 counts.forEach((count,i)=>{
  if(count>=2) stats[sets[i].stats[0]]+=10;
  if(count>=4) stats[sets[i].stats[1]]+=20;
 });
 return {items,counts,stats,suit:counts.indexOf(6)};
}
