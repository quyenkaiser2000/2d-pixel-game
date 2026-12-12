import {allocateMountPoints,feedMount} from './mount-training.mjs';
import {randomUUID} from 'node:crypto';
import {craneAptitude,craneCustomName,cranePotentialMax,cranePotentialMin,cranePotentialParts,
  craneXpThresholds} from '../src/characters/crane.js';
import {mountStableSlots,setMountCompanion,setDefaultMount} from '../src/characters/mount-stable.js';

const ok=(message,gifts=[])=>({message,gifts});
const fail=error=>({error});

export function applyGroundAction(branch,player,{id,targetId,live,captureProfile,amount=1,allocations}) {
  const {kind,label,journey,traits,materials,skills,mountIds,food,fiber,companionTier,
    gear:equipment,names,trials,trialDone,activeRecord,restore,restoreRoster,trailPoint,wildSite}=branch;
  const gift=(id,count=1)=>({id,count,name:materials.find(item=>item.id===id)?.label??'Thức Ăn Linh Thú'});
  const stock=player.equipment.materials;
  const stable=player.journeys[journey];
  const animal=activeRecord(player);
  const patient=kind==='kun'?names[0]:label;
  const firstSlot=player.journeys.kun?.legacy?2:1;
  const vacant=mountStableSlots(player).indexOf(null);
  const spend=(item,amount=1)=>{stock[item]-=amount;};
  const addXp=(amount,limit=craneXpThresholds.at(-1))=>{animal.xp=Math.min(limit,animal.xp+amount);};

  if (wildSite(id)) {
    const {trait,potential}=captureProfile??{};
    if (![1,2,3].includes(trait) || !Array.isArray(potential) || potential.length!==cranePotentialParts ||
        !potential.every(score=>Number.isInteger(score)&&score>=cranePotentialMin&&score<=cranePotentialMax)) {
      return fail(`Hãy thuần hóa ${names[0]} tại bãi ${label}.`);
    }
    if (vacant<0) return fail('Cần một ô thú cưỡi trống.');
    const roster=stable??(player.journeys[journey]=restoreRoster({slots:[]}));
    const captured=restore({id:randomUUID(),trait,potential});
    roster.slots[vacant]=captured;
    if (!animal) {
      roster.activeId=captured.id;
      roster.selected=mountStableSlots(player).filter(Boolean).length===1;
    }
    return ok(`Đã thuần hóa ${names[0]} ở ô ${vacant+firstSlot} · Tư chất ${craneAptitude(captured)} · Tố chất ${traits[trait]}.`);
  }
  if (id==='select-'+kind || id==='release-'+kind) {
    const index=stable?.slots.findIndex(record=>record?.id===targetId)??-1;
    if (index<0) return fail(`${label} này không còn trong danh sách.`);
    if (!live || live.mounted && (id!=='select-'+kind || !live.mountId || mountIds.includes(live.mountId))) return fail('Hãy xuống thú cưỡi trước.');
    const slot=stable.slots[index];
    if (id==='select-'+kind) {
      stable.activeId=slot.id;
      return ok(`Đã chọn ${label} ở ô ${index+firstSlot}.`);
    }
    if (slot.deployed) return fail(`Hãy thu ${label} về trước khi thả.`);
    stable.slots[index]=null;
    if (stable.activeId===targetId) stable.activeId=stable.slots.find(Boolean)?.id??null;
    if (!stable.activeId) stable.selected=false;
    return ok(`Đã thả ${label}. Ô ${index+firstSlot} đã trống.`);
  }
  if (!animal) return fail(`Hãy thuần hóa ${names[0]} trước.`);
  if (id==='deploy' || id==='recall') {
    const pet=targetId?stable.slots.find(slot=>slot?.id===targetId):animal;
    if (!pet || pet.tier<companionTier) return fail(`Cần ${names[companionTier-1]} để xuất chiến.`);
    if (id==='deploy' && (!live || live.mounted && (!live.mountId || pet===animal && mountIds.includes(live.mountId)))) return fail(`Không thể vừa cưỡi vừa triệu cùng một ${label}.`);
    setMountCompanion(player,pet,id==='deploy');
    const mode=branch.canUseDeployedSkill?'PvE và PvP':'PvE';
    return ok(pet.deployed?`${label} đã xuất chiến hỗ trợ ${mode}.`:`Đã thu ${label} về.`);
  }
  const profile=branch.profile(player);
  if (id===journey+'-hai-thao') {
    if (animal.tier>1) addXp(45+animal.tier*15);
    const gifts=[gift(food,3),gift(fiber,4)];
    if (animal.tier>=4) gifts.push(gift(equipment[0].enhance));
    return ok(`Đã gom thức ăn và ${materials.find(item=>item.id===fiber).label}.`,gifts);
  }
  if (id==='feed') return feedMount(animal,label,stock,food,amount,branch.feedPlan(profile));
  if (id===journey+'-cham-soc') {
    if (animal.tier!==1 || animal.healed || profile.level<5 || !stock[food]) {
      return fail(`Đưa ${names[0]} cấp 5 và một Thức Ăn Linh Thú đến chỗ ${patient} bị thương.`);
    }
    spend(food);
    animal.healed=true;
    return ok(`Đã chăm sóc ${patient} bị thương.`,[gift(trials[0].item)]);
  }
  const trail=trailPoint(id);
  if (trail) {
    const stage=trail.tier-2;
    const index=animal.trail[stage];
    if (animal.tier!==trail.tier || live?.mountId!==mountIds[animal.tier-1]) {
      return fail(`Hãy cưỡi đúng bậc ${label} để qua mốc.`);
    }
    if (trail.points[index]?.id!==id) return fail('Hãy đi qua các mốc theo thứ tự trong tab Tiến hóa.');
    animal.trail[stage]++;
    if (skills.some(skill=>skill.manual)) animal.practice=Math.min(100,animal.practice+2);
    if (index!==trail.points.length-1) return ok(`Đã qua mốc ${index+1}/${trail.points.length} của ${trail.label}.`);
    addXp(trail.xp);
    const gifts=[gift(trail.reward)];
    if (trail.tier===3) {
      gifts.push(gift(equipment[0].enhance,2));
      if (skills[1].manual) gifts.push(gift(skills[1].manual));
    }
    return ok('Đã hoàn thành '+trail.label+'.',gifts);
  }
  if (id==='evolve') {
    const next=trials[animal.tier-1];
    if (!next || profile.level<next.level || !trialDone(animal) || !stock[next.item] || (next.extra && !stock[next.extra]) || (stock[fiber]??0)<next.fiber) {
      return fail(`${label} chưa đủ cấp, nguyên liệu hoặc thử thách tiến hóa.`);
    }
    spend(fiber,next.fiber);
    spend(next.item);
    if (next.extra) spend(next.extra);
    animal.tier++;
    if (animal.tier===2) {
      animal.skills.push(skills[0].id);
      animal.skill=skills[0].id;
    }
    for (const skill of skills) if (skill.automatic && skill.tier===animal.tier && !animal.skills.includes(skill.id)) animal.skills.push(skill.id);
    return ok(`${label} đã tiến hóa.`);
  }
  if (id==='rename') {
    const name=craneCustomName(targetId);
    if (!name) return fail('Dùng 2–24 chữ, số, khoảng trắng hoặc dấu gạch ngang.');
    animal.name=name;
    return ok(`Đã đặt tên cho ${label}.`);
  }
  if (id==='default-'+kind || id==='default-con') {
    setDefaultMount(player,id==='default-con'?'con':kind);
    return ok('Đã đổi thú cưỡi mặc định.');
  }
  if (id==='talent-1' || id==='talent-2') {
    if (animal.tier<3) return fail(`Cần ${names[companionTier-1]} để chọn thiên phú.`);
    animal.talent=Number(id.at(-1));
    return ok(`Đã chọn thiên phú ${label}.`);
  }
  const [action,key]=id.split(':');
  if (id==='allocate-points' || id.startsWith('point:')) {
    return allocateMountPoints(profile,label,allocations,id==='allocate-points'?undefined:id.slice(6));
  }
  const skill=skills.find(item=>item.id===key);
  if (skill && animal.tier>=skill.tier) {
    if (action==='learn') {
      if (!skill.manual || !stock[skill.manual] || animal.skills.includes(key) || animal.practice<skill.practice) {
        return fail('Cần bí kíp và đủ lần luyện qua mốc đường núi.');
      }
      spend(skill.manual);
      animal.skills.push(key);
      return ok(`${label} đã học `+skill.name+'.');
    }
    if (action==='equip-skill' && animal.skills.includes(key)) {
      animal.skill=key;
      return ok('Đã chọn '+skill.name+'.');
    }
  }
  const gear=equipment.find(item=>item.id===key);
  if (gear && animal.tier>=4) {
    if (action==='equip-gear' && animal.gear[key]>0) {
      animal.gearOn=animal.gearOn.includes(key)?animal.gearOn.filter(id=>id!==key):[...animal.gearOn,key];
      return ok(`Đã cập nhật trang bị ${label}.`);
    }
    const rank=animal.gear[key];
    if (action==='forge'&&!rank || action==='refine'&&rank>0&&rank<4) {
      const costs=rank?{[gear.enhance]:rank,[fiber]:rank*2}:gear.cost;
      if (Object.entries(costs).some(([item,count])=>(stock[item]??0)<count)) return fail('Chưa đủ nguyên liệu.');
      for (const [item,count] of Object.entries(costs)) spend(item,count);
      animal.gear[key]++;
      return ok(`Đã ${rank?'rèn':'chế tạo'} ${gear.name}.`);
    }
  }
  return fail(`Thao tác với ${label} không hợp lệ.`);
}
