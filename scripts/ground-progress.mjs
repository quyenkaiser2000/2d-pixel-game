import {allocateMountPoints,feedMount} from './mount-training.mjs';
import {randomUUID} from 'node:crypto';
import {craneAptitude,craneCustomName,cranePotentialMax,petEra} from '../src/characters/crane.js';
import {eggOf,eggPotential,potentialGain,validPet} from '../src/characters/pet-eggs.js';
import {mountStableSlots,setMountCompanion,setDefaultMount} from '../src/characters/mount-stable.js';

const ok=(message,gifts=[])=>({message,gifts});
const fail=error=>({error});

export function applyGroundAction(branch,player,{id,targetId,live,captureProfile,amount=1,allocations}) {
  const {kind,label,journey,traits,mountIds,food,companionTier,names,activeRecord,restore,restoreRoster}=branch;
  const stock=player.equipment.materials;
  const stable=player.journeys[journey];
  const animal=activeRecord(player);
  const firstSlot=1;
  const egg=eggOf(kind);

  // Trứng nở ngay. Tố chất và tư chất do máy chủ gieo.
  if (id==='hatch') {
    const vacant=mountStableSlots(player).indexOf(null);
    if (!stock[egg.id]) return fail(`Chưa có ${egg.label}.`);
    if (vacant<0) return fail('Cần một ô linh thú trống.');
    if (!validPet(captureProfile)) return fail('Trứng chưa nở được. Hãy thử lại.');
    stock[egg.id]--;
    const roster=stable??(player.journeys[journey]=restoreRoster({era:petEra,slots:[]}));
    const born=restore({id:randomUUID(),...captureProfile});
    roster.slots[vacant]=born;
    if (!animal) {
      roster.activeId=born.id;
      roster.selected=mountStableSlots(player).filter(Boolean).length===1;
    }
    return {...ok(`${egg.label} nở ra ${names[0]} · Tư chất ${craneAptitude(born)} · Tố chất ${traits[born.trait]}.`),born:born.id};
  }
  if (id==='select-'+kind || id==='release-'+kind) {
    const index=stable?.slots.findIndex(record=>record?.id===targetId)??-1;
    if (index<0) return fail(`${label} này không còn trong danh sách.`);
    if (!live || live.mounted && (id!=='select-'+kind || !live.mountId || mountIds.includes(live.mountId))) return fail('Hãy đợi nhân vật sẵn sàng.');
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
  if (!animal) return fail(`Hãy mở ${egg.label} trước.`);
  if (id==='deploy' || id==='recall') {
    const pet=targetId?stable.slots.find(slot=>slot?.id===targetId):animal;
    if (!pet) return fail(`Cần ${names[companionTier-1]} để xuất chiến.`);
    if (id==='deploy' && (!live || live.mounted && (!live.mountId || pet===animal && mountIds.includes(live.mountId)))) return fail(`Chưa thể triệu ${label}.`);
    setMountCompanion(player,pet,id==='deploy');
    return ok(pet.deployed?`${label} đã xuất chiến hỗ trợ PvE và PvP.`:`Đã thu ${label} về.`);
  }
  const profile=branch.profile(player);
  if (id==='feed') return feedMount(animal,label,stock,food,amount,branch.feedPlan(profile));
  if (id==='feed-egg') {
    if (!stock[egg.id]) return fail(`Chưa có ${egg.label}.`);
    const gain=potentialGain(animal);
    if (!gain) return fail(`Tư chất ${label} đã cao nhất.`);
    stock[egg.id]--;
    animal.potential=animal.potential.map(part=>Math.min(part+eggPotential,cranePotentialMax));
    return ok(`${label} hấp thu ${egg.label} · +${gain} tư chất.`);
  }
  if (id==='rename') {
    const name=craneCustomName(targetId);
    if (!name) return fail('Dùng 2–24 chữ, số, khoảng trắng hoặc dấu gạch ngang.');
    animal.name=name;
    return ok(`Đã đặt tên cho ${label}.`);
  }
  if (id==='default-'+kind || id==='default-con') {
    setDefaultMount(player,id==='default-con'?'con':kind);
    return ok('Đã đổi linh thú mặc định.');
  }
  if (id==='allocate-points' || id.startsWith('point:')) {
    return allocateMountPoints(profile,label,allocations,id==='allocate-points'?undefined:id.slice(6));
  }
  return fail(`Thao tác với ${label} không hợp lệ.`);
}
