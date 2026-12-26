import {materialGrades,materialGradeName} from './material-grades.js';
import {equipmentMaterials,baseItemId,getEquipmentItem,getEnhancementLevel} from './equipment.js';
import {forgeSalePrice,forgeBoosters} from './equipment-crafting.js';
import {alchemyMaterials,pillRecipes,pillQualities,pillGrades,pillCount,effectText} from './alchemy.js';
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
band(2,8,12,'fang hide truc-bi tung-moc-tam thuc-an-linh-thu');
band(2,10,10,'linh-lo da-suong-bi thanh-lien-tu vu-lan hai-diem vo-hai-loa vun-linh-thiet');
band(3,14,10,'frost moon thorn scale day-hai-dang thuy-tuc-nang sa-thiet xich-sa-thach');
band(4,18,8,'linh-thiet hoa-tinh hac-dieu-thach giap-xich-nham lam-trieu-sa trieu-ngoc');
band(6,25,5,'phoi-tai-ren bang-toi-thach hoa-toi-thach tung-moc-chi-tuy sa-giap-hach');
band(8,32,4,'loi-van-thiet tang-kiem-thiet');
band(10,40,3,'lien-tam-chau thanh-phong-linh-phan hai-linh-chau an-chuyen-ren phu-ho-ren');
band(16,64,2,'bang-mach-tinh-hach dung-hoa-tam han-suong-bang-tam cuc-linh-tuy');
band(25,90,1,'nguyet-hoa-linh-lo vay-con-to');
band(60,240,2,'trung-loc');
band(150,600,2,'tan-quyen-kiem-vuc trung-ho trung-con');
band(2,6,12,'alchemy:herb');
band(4,14,6,'alchemy:core alchemy:frost');
band(12,48,3,'alchemy:loi-tuy');
band(18,70,2,'alchemy:tinh-kim alchemy:tinh-moc alchemy:tinh-thuy alchemy:tinh-hoa alchemy:tinh-tho');
band(4,16,8,'hoi-xuan-tan hoi-khi-tan duong-tuc-tan chi-huyet-tan on-mach-dan thanh-nhiet-dan ti-doc-dan');
band(6,22,5,'don-hanh-phu hoi-tong-phu linh-hoa-dang khinh-hanh-phu tu-linh-huong dan-yeu-huong');
band(10,35,4,'dai-hoi-xuan-dan hai-linh-khi-dan lam-trieu-tan');
// Giá mỗi viên theo thứ tự Hạ, Trung, Thượng, Cực. Cả bốn phẩm dùng chung hạn mức.
const pillCatalog=new Map();
function pricePill(id,daily,...prices) {
  const recipe=pillRecipes.find(r=>r.id===id);
  const family='pill:'+id;
  for (const [i,{id:quality,label}] of pillQualities.entries()) {
    // Lô hàng và thư trước 6.5 chỉ có mã loại, không lưu phẩm chất.
    const key=i===0?family:family+':'+quality;
    const [min,max]=prices[i];
    const base={
      surplus:'Dùng khi tiến tầng Luyện Khí.',
      foundation:'Dùng khi đột phá Trúc Cơ.',
      guard:'Giữ tu vi nếu đột phá Trúc Cơ hoặc ngưng Giả Đan thất bại.',
      layer:'Dùng khi tiến tầng Trúc Cơ.',
      fusion:'Dùng khi dung hợp hành mới vào Đạo Cơ.'
    }[recipe.effect];
    const description=[base,effectText(recipe.effect,quality)].filter(Boolean).join(' · ');
    pillCatalog.set(key,{id:key,family,pill:id,quality,grade:label,name:recipe.name,kind:'Đan dược',
      description,min,max,daily});
  }
}
pricePill('so-ky',5,[5,22],[12,30],[20,42],[32,60]);
pricePill('trung-ky',4,[10,40],[22,53],[36,72],[55,98]);
pricePill('hau-ky',2,[18,65],[36,82],[58,108],[85,145]);
pricePill('ho-mach',2,[18,65],[38,88],[62,115],[95,160]);
pricePill('truc-co',1,[35,100],[65,135],[100,180],[150,240]);
pricePill('ngung-nguyen-so',3,[40,110],[60,140],[85,180],[120,240]);
pricePill('ngung-nguyen-trung',3,[60,160],[90,200],[125,255],[170,330]);
pricePill('ngung-nguyen-hau',2,[90,230],[130,290],[180,360],[240,450]);
pricePill('ket-nguyen',1,[150,380],[210,470],[290,580],[380,720]);
for (const id of ['canh-kim','at-moc','quy-thuy','binh-hoa','mau-tho']) pricePill(id,4,[36,110],[55,140],[78,175],[105,220]);
pricePill('tu-khi',5,[6,16],[10,22],[16,30],[23,40]);
pricePill('ngung-than',3,[10,26],[18,36],[26,48],[38,68]);
pricePill('thanh-tam',2,[16,38],[26,52],[40,70],[58,98]);
export const pillPairLimit=3;
export const marketFamily=id=>pillCatalog.get(id)?.family??id;
export const dailyUnits=marketSlots;
export function allowance(quota,item) {
  return Math.max(0,Math.min(quota.limit-quota.used,item.daily-(quota.items[marketFamily(item.id)]??0),
    item.gear?quota.gearLimit-quota.gearUsed:Infinity));
}
const ores=new Set(['linh-thiet','frost','sa-thiet','xich-sa-thach','hac-dieu-thach','hoa-tinh','vun-linh-thiet','trieu-ngoc']);
const herbs=new Set(['linh-lo','thanh-lien-tu','tung-moc-tam','truc-bi','alchemy:herb']);
const labels=['Hạ phẩm','Trung phẩm','Thượng phẩm','Cực phẩm'];
export const marketKinds=['Trang bị','Đan dược','Linh thảo','Khoáng thạch','Nguyên liệu','Vật tư'];
export const marketGrades=[...Object.values(materialGrades),...labels];
export function marketItem(id) {
  if (pillCatalog.has(id)) return pillCatalog.get(id);
  const gear=getEquipmentItem(id);
  if (gear) {
    const floor=forgeSalePrice(gear);
    return {id:baseItemId(id),name:gear.name,kind:'Trang bị',grade:gear.qualityLabel.split(' · ').at(-1),
      min:floor,max:floor*(gear.minimumTier?8:5),daily:1,gear};
  }
  const supply=fieldSupplyById.get(id);
  const herb=id.startsWith('alchemy:') && Object.hasOwn(alchemyMaterials,id.slice(8)) && alchemyMaterials[id.slice(8)];
  const material=materials.get(id)??forgeBoosters.find(b=>b.id===id);
  if (!limits.has(id) || !(herb || supply || material)) return;
  const kind=supply && /-(dan|tan)$/.test(id)?'Đan dược':supply?'Vật tư':
    herbs.has(id)?'Linh thảo':ores.has(id)?'Khoáng thạch':'Nguyên liệu';
  const grade=materialGradeName(id)??labels[supply?1:0];
  return {id,name:herb||supply?.name||material.label,kind,grade,
    description:supply?.description||material?.source||'Đan Phòng',...limits.get(id)};
}
// Lịch sử và thư còn nhắc tới món đã bỏ khỏi game thì vẫn đọc được số tiền.
export const pastMarketItem=id=>marketItem(id)??{id,name:'Vật phẩm đã gỡ bỏ',kind:'Nguyên liệu',grade:'',description:'',min:0,max:0};
export function marketStock(player) {
  const {equipment:e,cultivation:c}=player;
  const stock=new Map();
  function add(id,obj,key) {
    stock.set(id,{get count(){return obj[key]??0;},set count(value){obj[key]=value;}});
  }
  for (const id of Object.keys(e.materials)) add(id,e.materials,id);
  for (const {id} of forgeBoosters) add(id,e.materials,id);
  for (const key of Object.keys(alchemyMaterials)) add('alchemy:'+key,c.initiation.alchemy.materials,key);
  for (const [key,{pill,quality}] of pillCatalog) {
    stock.set(key,{
      get count(){return pillGrades(player,pill)[quality];},
      get total(){return pillCount(player,pill);},
      set count(value) {
        const a=c.initiation.alchemy;
        const grades=pillGrades(player,pill);
        const total=pillCount(player,pill)+value-grades[quality];
        grades[quality]=value;
        if (pill==='truc-co') c.breakthroughPills=total;
        else a.pills[pill]=total;
        // Chỉ lưu phẩm cao hơn Hạ. Chuẩn hóa cả dữ liệu cũ trước khi tăng tổng.
        const kept=Object.fromEntries(Object.entries(grades).filter(([q,n])=>q!=='ha' && n>0));
        a.graded??={};
        if (Object.keys(kept).length) a.graded[pill]=kept;
        else delete a.graded[pill];
      }
    });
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
