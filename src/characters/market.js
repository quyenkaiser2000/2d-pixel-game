import {equipmentMaterials,baseItemId,getEquipmentItem,getEnhancementLevel} from './equipment.js';
import {forgeSalePrice,forgeBoosters} from './equipment-crafting.js';
import {alchemyMaterials,pillRecipes} from './alchemy.js';
import {fieldSupplyById} from './field-supplies.js';

export const marketSlots=level=>level>=11?10:level>=9?7:level>=7?5:level>=5?3:0;
export const marketTax=total=>Math.ceil(total/20);
export const listingDuration=86400000;
const materials=new Map(equipmentMaterials.filter(m=>m.available).map(m=>[m.id,m]));
// Price in spirit stones per unit and daily units per item. Unknown items are bound.
const limits=new Map();
function band(min,max,daily,ids) {
  for (const id of ids.split(' ')) limits.set(id,{min,max,daily});
}
band(2,8,12,'fang hide truc-bi tung-moc-tam long-hac-rung thuc-an-linh-thu');
band(2,10,10,'linh-lo da-suong-bi thanh-lien-tu vu-lan hai-diem vo-hai-loa vun-linh-thiet');
band(3,14,10,'frost moon thorn scale day-hai-dang thuy-tuc-nang sa-thiet xich-sa-thach');
band(4,18,8,'linh-thiet hoa-tinh hac-dieu-thach giap-xich-nham lam-trieu-sa trieu-ngoc');
band(6,25,5,'phoi-tai-ren bang-toi-thach hoa-toi-thach tung-moc-chi-tuy sa-giap-hach');
band(10,40,3,'lien-tam-chau thanh-phong-linh-phan hai-linh-chau an-chuyen-ren phu-ho-ren');
band(16,64,2,'bang-mach-tinh-hach dung-hoa-tam han-suong-bang-tam cuc-linh-tuy');
band(25,90,1,'nguyet-hoa-linh-lo vay-con-to');
band(2,6,12,'alchemy:herb');
band(4,14,6,'alchemy:core alchemy:frost');
band(4,16,8,'hoi-xuan-tan hoi-khi-tan duong-tuc-tan chi-huyet-tan on-mach-dan thanh-nhiet-dan ti-doc-dan');
band(6,22,5,'don-hanh-phu hoi-tong-phu linh-hoa-dang khinh-hanh-phu tu-linh-huong dan-yeu-huong');
band(10,35,4,'dai-hoi-xuan-dan hai-linh-khi-dan lam-trieu-tan');
band(5,22,5,'pill:so-ky');
band(10,40,4,'pill:trung-ky');
band(18,65,2,'pill:hau-ky pill:ho-mach');
band(35,100,1,'pill:truc-co');
export const dailyUnits=marketSlots;
export function allowance(quota,item) {
  return Math.max(0,Math.min(quota.limit-quota.used,item.daily-(quota.items[item.id]??0),
    item.gear?quota.gearLimit-quota.gearUsed:Infinity));
}
const rare=new Set(['cuc-linh-tuy','phu-ho-ren','vay-con-to','dung-hoa-tam','bang-mach-tinh-hach','lien-tam-chau','an-chuyen-ren']);
const ores=new Set(['linh-thiet','frost','sa-thiet','xich-sa-thach','hac-dieu-thach','hoa-tinh','vun-linh-thiet','trieu-ngoc']);
const herbs=new Set(['linh-lo','thanh-lien-tu','tung-moc-tam','truc-bi','alchemy:herb']);
const labels=['Hạ phẩm','Trung phẩm','Thượng phẩm','Cực phẩm'];
export const marketKinds=['Trang bị','Đan dược','Linh thảo','Khoáng thạch','Nguyên liệu','Vật tư'];
export const marketGrades=labels;
export function marketItem(id) {
  const gear=getEquipmentItem(id);
  if (gear) {
    const floor=forgeSalePrice(gear);
    return {id:baseItemId(id),name:gear.name,kind:'Trang bị',grade:gear.qualityLabel.split(' · ').at(-1),
      min:floor,max:floor*(gear.minimumTier?8:5),daily:1,gear};
  }
  const supply=fieldSupplyById.get(id);
  const pill=pillRecipes.find(p=>'pill:'+p.id===id && p.id!=='nhap-mon');
  const herb=id.startsWith('alchemy:') && Object.hasOwn(alchemyMaterials,id.slice(8)) && alchemyMaterials[id.slice(8)];
  const material=materials.get(id)??forgeBoosters.find(b=>b.id===id);
  if (!limits.has(id) || !(pill || herb || supply || material)) return;
  const kind=pill || supply && /-(dan|tan)$/.test(id)?'Đan dược':supply?'Vật tư':
    herbs.has(id)?'Linh thảo':ores.has(id)?'Khoáng thạch':'Nguyên liệu';
  const grade=pill?({ 'so-ky':0,'trung-ky':1,'hau-ky':2,'ho-mach':2,'truc-co':3 })[pill.id]:
    rare.has(id)?2:supply || id==='alchemy:core' || id==='alchemy:frost' || id==='linh-thiet'?1:0;
  return {id,name:herb||pill?.name||supply?.name||material.label,kind,grade:labels[grade],
    description:supply?.description||material?.source||'Đan Phòng',...limits.get(id)};
}
export function marketStock(player) {
  const {equipment:e,cultivation:c}=player;
  const stock=new Map();
  function add(id,obj,key) {
    stock.set(id,{get count(){return obj[key]??0;},set count(value){obj[key]=value;}});
  }
  for (const id of Object.keys(e.materials)) add(id,e.materials,id);
  for (const {id} of forgeBoosters) add(id,e.materials,id);
  for (const key of Object.keys(alchemyMaterials)) add('alchemy:'+key,c.initiation.alchemy.materials,key);
  for (const {id} of pillRecipes) {
    if (id==='truc-co') add('pill:'+id,c,'breakthroughPills');
    else add('pill:'+id,c.initiation.alchemy.pills,id);
  }
  for (const id of e.inventory) stock.set(id,{count:1});
  return stock;
}

export function marketBag(player,locks) {
  const e=player.equipment,rows=[];
  for (const [id,{count}] of marketStock(player)) {
    if (!count || id.startsWith('da-hoc-')) continue;
    const item=marketItem(id);
    const reason=!item?'Không giao dịch':getEnhancementLevel(e,id)?'Đã cường hóa':
      Object.values(e.equipped).includes(id)?'Đang mặc':locks[id]>=count?'Đã khóa':'';
    const label=item?.name??materials.get(id)?.label;
    if (label) rows.push({id,label,count,reason,free:reason?0:count-(locks[id]||0)});
  }
  return rows;
}
