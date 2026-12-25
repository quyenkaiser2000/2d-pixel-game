// Keys use the server reward namespace. Only the medicine store has the alchemy: prefix.
import {alchemyMaterials,pillRecipes,questPillOpen,furnaces,furnaceInfo} from '../characters/alchemy.js';
import {fieldSupplies} from '../characters/field-supplies.js';
import {smithSupplies} from '../characters/smith-supplies.js';
import {forgeRecipes} from '../characters/equipment.js';
import {artifacts,flightGear,previewArtifact} from '../characters/artifacts.js';
import {cultivationTiers} from '../characters/cultivation-tiers.js';
import {featureLevels,realmLevel} from '../characters/realm.js';
import {recipe,restoreSpirit,slots} from '../characters/linh-thu.js';
import {groundBranches,mountStableSlots} from '../characters/mount-stable.js';
import {craneFeather} from '../characters/crane.js';
import {refinementCosts} from '../characters/equipment-crafting.js';
import {rootGradeQuote,rootGrades} from '../characters/root-grade.js';
import {spiritRoots} from '../characters/spirit-roots.js';

export const canonical=id=>id!=='frost' && Object.hasOwn(alchemyMaterials,id)?'alchemy:'+id:id;
export const ingredient=(id,medicine=false)=>id==='stones'?'linh-thach':medicine?'alchemy:'+id:canonical(id);
export function stock(player,key){
  const id=canonical(key);
  if(id==='linh-thach') return player?.currency?.linhThach??0;
  if(id==='root-fragment') return player?.cultivation?.initiation?.rootFragments??0;
  if(id.startsWith('alchemy:')) return player?.cultivation?.initiation?.alchemy?.materials?.[id.slice(8)]??0;
  return player?.equipment?.materials?.[id]??0;
}
const convert=(costs,medicine)=>Object.fromEntries(Object.entries(costs??{}).map(([k,n])=>[ingredient(k,medicine),n]));
const tier=id=>realmLevel(cultivationTiers.find(t=>t.id===id));
export function recipesFor(player){
  const rows=[];
  function add(page,item,costs,action,min=0,extra={}) {
    rows.push({page,id:item.id,name:item.name,costs,action,min:Math.max(min,featureLevels[page]??0),...extra});
  }
  for(const item of pillRecipes) if(!item.quest||player&&questPillOpen(player,item)) add('alchemy',item,convert(item.costs,true),'Luyện',item.realm??(item.id==='truc-co'?featureLevels['foundation-pill']:0),
    {hint:item.price&&!player?.cultivation?.initiation?.alchemy?.orders?.known?.includes(item.id)?'Cần học đan phương':''});
  for(const item of fieldSupplies) add('alchemy',item,convert(item.costs),'Luyện');
  for(const item of smithSupplies) if(item.costs) add('smith',item,item.costs,'Chế',featureLevels.enhancement);
  for(const item of forgeRecipes) add('craft',item,item.recipe,'Rèn',tier(item.minimumTier),{visualId:item.visualId});
  add('enhancement',{name:'Cường hóa trang bị',id:'enhance'},{'linh-thiet':1,frost:1,'phu-ho-ren':1},'Xem',2,{hint:'Tùy cấp rèn và lựa chọn',variable:true});
  add('refine',{name:'Tinh luyện Thượng phẩm',id:'refine'},refinementCosts,'Xem',8);
  for(const item of furnaces){
    const view=player?.cultivation?.initiation?.alchemy?.master && player?.currency?furnaceInfo(player,item.id):null;
    if(view?.owned&&!view.cost) continue;
    const cost=view?.cost??item.craft;
    if(cost)add('furnace',item,convert(cost,true),view?.owned?'Nâng':'Chế',0,{hint:'Nhất phẩm Đan Sư'});
  }
  for(const item of [...artifacts,...flightGear]){
    const page=item.attempts?'flightGear':'artifacts';
    const view=player?.equipment?.[page]?.levels && player?.currency?previewArtifact(player,item.id):null;
    if(view?.maxed) continue;
    const initial=item.attempts?.[0];
    const base=initial?{'linh-thiet':initial.iron,frost:initial.frost}:item.recipe;
    add(page,item,{...view?.costs??base,'linh-thach':view?.stones??initial?.stones??item.stones},'Mở',tier(item.tier),
      {hint:'Tầng '+((view?.level??0)+1)});
  }
  if(player?.tier&&player.spiritRoots)for(const root of spiritRoots){
    const quote=rootGradeQuote(player,root.id);
    if(!quote?.step||!quote.fused)continue;
    const {cores,fragments,level}=quote.step;
    add('spirit-roots',{name:'Linh căn '+root.name+' lên bậc '+rootGrades[quote.grade+1],id:root.id},
      {['alchemy:'+quote.core]:cores,...(fragments&&{'root-fragment':fragments})},'Nâng',10+level);
  }
  const pets=mountStableSlots(player);
  pets.forEach((pet,index)=>{
    if(!pet)return;
    const branch=groundBranches.find(b=>player.journeys[b.journey]?.slots?.[index]);
    const spirit=pet.spirit??restoreSpirit(pet);
    function addPet(operation,name,tab,gearIndex){
      const costs=recipe(spirit,operation,branch?.fiber??craneFeather,pet.tier);
      if(costs)add('mounts',{name:(pet.name||branch?.label||'Hạc')+' · '+name,id:pet.id+'-'+operation},costs,'Xem',4,{tab,gearIndex,petId:pet.id});
    }
    addPet('tonic','Cho uống','training');
    addPet('revive','Hồi sinh','overview');
    addPet('evolution','Tiến hóa','path');
    addPet('quality','Nâng phẩm','path');
    slots.forEach(([label],i)=>{
      for(const [op,verb] of Object.entries({forge:'Rèn',temper:'Cường hóa',refine:'Nâng phẩm',convert:'Đổi bộ'})){
        addPet(op+'-'+i,verb+' '+label,'gear',i);
      }
    });
  });
  if(!pets.some(Boolean)){
    for(const [id,name,tab] of [['hoi-xuan-tan','Thuốc linh thú','training'],['dai-hoi-xuan-dan','Hồi sinh linh thú','overview'],['vay-con-to','Tinh luyện đồ linh thú','gear'],['linh-thiet','Rèn đồ linh thú','gear'],['thuc-an-linh-thu','Nuôi linh thú','path']])
      add('mounts',{name,id},{[id]:1},'Xem',4,{variable:true,tab,hint:'Cần thuần hóa linh thú'});
  }
  return rows;
}
