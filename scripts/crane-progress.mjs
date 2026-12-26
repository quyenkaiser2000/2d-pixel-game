import {isCrane} from '../src/characters/mounts.js';
import {allocateMountPoints,feedMount} from './mount-training.mjs';
import {randomUUID} from 'node:crypto';
import {craneFeedPlan,craneFood,craneJourney,craneProfile,craneRoutes,craneXpThresholds,craneCustomName,
  restoreCrane,activeCraneRecord,craneAptitude,petEra,restoreCraneRoster,wildCraneSite,craneTraits} from '../src/characters/crane.js';
import {validPet} from '../src/characters/pet-eggs.js';
import {mountStableSlots,setMountCompanion,setDefaultMount} from '../src/characters/mount-stable.js';

const ok=(message,gifts=[])=>({message,gifts});
const fail=error=>({error});
const gift=(id,name,count=1)=>({id,name,count});

export function applyCraneAction(player,{id,live,targetId,proof,captureProfile,amount=1,allocations}) {
  const stock=player.equipment.materials;
  const stable=player.journeys[craneJourney];
  const bird=activeCraneRecord(player);
  const firstSlot=1;
  const vacant=mountStableSlots(player).indexOf(null);
  if (wildCraneSite(id)) {
    if (!validPet(captureProfile)) return fail('Hãy thuần hóa Dã Hạc trong khu vực đàn Hạc.');
    const {trait,potential}=captureProfile;
    if (vacant<0) return fail('Đã dùng hết ô linh thú.');
    const roster=stable??(player.journeys[craneJourney]=restoreCraneRoster({era:petEra,slots:[]}));
    const captured=restoreCrane({id:randomUUID(),trait,potential});
    roster.slots[vacant]=captured;
    if (!bird) {
      roster.activeId=captured.id;
      roster.selected=mountStableSlots(player).filter(Boolean).length===1?'hac':'con';
    }
    return ok(`Đã thuần hóa Dã Hạc ở ô ${vacant+firstSlot} · Tư chất ${craneAptitude(captured)} · Tố chất ${craneTraits[captured.trait]}.`);
  }
  if (id==='select-crane' || id==='release-crane') {
    const index=stable?.slots.findIndex(record=>record?.id===targetId)??-1;
    if (index<0) return fail('Hạc này không còn trong danh sách.');
    if (!live || live.mounted && (id!=='select-crane' || !live.mountId || isCrane(live.mountId))) return fail('Hãy đợi nhân vật sẵn sàng.');
    const slot=stable.slots[index];
    if (id==='select-crane') {
      stable.activeId=slot.id;
      return ok('Đã chọn '+(slot.name||'Hạc ở ô '+(index+firstSlot))+'.');
    }
    if (slot.deployed) return fail('Hãy thu Hạc về trước khi thả.');
    stable.slots[index]=null;
    if (stable.activeId===slot.id) stable.activeId=stable.slots.find(Boolean)?.id??null;
    if (!stable.activeId) stable.selected='con';
    return {...ok(`Đã thả Hạc. Ô ${index+firstSlot} đã trống.`),released:slot.id};
  }
  if (id==='hac-bai-lau') return ok('Đã gom 3 Thức Ăn Linh Thú.',[gift(craneFood,'Thức Ăn Linh Thú',3)]);
  if (!bird) return fail('Hãy thuần hóa Hạc trước.');
  const profile=craneProfile(player);
  const addXp=amount=>{ bird.xp=Math.max(bird.xp,Math.min(craneXpThresholds[bird.tier*10-1],bird.xp+amount)); };
  const practice=amount=>{ bird.practice=Math.min(100,bird.practice+amount*(profile.trait===3?2:1)); };
  if (id==='feed') return feedMount(bird,'Hạc',stock,craneFood,amount,craneFeedPlan(profile));
  if (id.startsWith('land-')) {
    const route=craneRoutes.find(route=>id==='land-'+route.id);
    if (!route || profile.tier<route.tier || !proof?.craneLandings?.includes(route.id)) return fail('Hãy hoàn thành tuyến bằng Đạp Gió.');
    if (route.escort) {
      if (bird.escort!==route.escort) return fail('Hãy đi theo thứ tự hộ tống.');
      bird.escort++;
      addXp(50);
      return ok('Đàn Hạc đã theo qua luồng gió.');
    }
    if (bird.routes.includes(route.id)) return fail('Đã ghi nhận tuyến gió này.');
    bird.routes.push(route.id);
    addXp(route.tier===5?250:70);
    practice(1);
    if (route.tier===5) {
      bird.ribbon=true;
      return ok('Đã mở vệt gió Tiên Hạc.');
    }
    const finished=craneRoutes.filter(route=>route.tier===2).every(route=>bird.routes.includes(route.id));
    return finished?ok('Đã hoàn thành ba tuyến gió.'):ok('Đã ghi nhận một tuyến gió.');
  }
  if (id==='hac-tran-gio') {
    if (profile.tier<3 || !proof?.craneElite || bird.elite) return fail('Triệu Hạc rồi hạ Trúc Nha Trấn Gió để qua thử thách.');
    bird.elite=true;
    addXp(275);
    practice(4);
    return ok('Đã vượt thử thách Trấn Gió.');
  }
  if (id==='hac-ho-tong') {
    if (profile.tier!==4 || profile.level<35 || bird.escort) return fail('Cần Vân Hạc cấp 35 và chưa bắt đầu hộ tống.');
    bird.escort=1;
    return ok('Hộ tống đàn Hạc qua hai luồng gió rồi bảo vệ bãi đáp.');
  }
  if (id==='hac-bao-ve-bai-dap') {
    if (bird.escort!==3 || !proof?.craneEscort) return fail('Đưa đàn Hạc qua hai luồng gió rồi triệu Hạc và hạ Trúc Nha Phá Gió tại bãi đáp.');
    bird.escort=4;
    addXp(325);
    practice(5);
    return ok('Đàn Hạc đã hạ cánh an toàn.');
  }
  if (id==='train') {
    if (!Number.isSafeInteger(proof?.craneTraining) || proof.craneTraining<1) return fail('Triệu Hạc rồi tự hạ quái ở Khe Trúc để luyện.');
    addXp(proof.craneTraining*(profile.tier>=4?42:25));
    bird.bond=Math.min(100,bird.bond+proof.craneTraining);
    practice(proof.craneTraining);
    return {...ok('Đã ghi nhận lần luyện Hạc.'), training:proof.craneTraining};
  }
  if (id==='rename') {
    const name=craneCustomName(targetId);
    if (!name) return fail('Dùng 2–24 chữ, số, khoảng trắng hoặc dấu gạch ngang.');
    bird.name=name;
    return ok('Đã đặt tên cho Hạc.');
  }
  if (id==='select-con' || id==='select-hac') {
    setDefaultMount(player,id==='select-hac'?'crane':'con');
    return ok('Đã đổi linh thú mặc định.');
  }
  if (id==='deploy' || id==='recall') {
    const pet=targetId?stable.slots.find(slot=>slot?.id===targetId):bird;
    if (!pet) return fail('Chưa có Hạc.');
    if (id==='deploy' && live?.mounted && (!live.mountId || pet===bird && isCrane(live.mountId))) return fail('Chưa thể triệu Hạc.');
    setMountCompanion(player,pet,id==='deploy');
    return ok(pet.deployed?'Đã triệu Hạc hỗ trợ PvE và PvP.':'Đã thu Hạc về.');
  }
  if (id==='allocate-points' || id.startsWith('point-')) {
    return allocateMountPoints(profile,'Hạc',allocations,id==='allocate-points'?undefined:id.slice(6));
  }
  if (id==='talent-1' || id==='talent-2') {
    if (profile.tier<2) return fail('Cần Linh Hạc.');
    bird.talent=Number(id.at(-1));
    return ok('Đã chọn thiên phú Đạp Gió.');
  }
  if (id==='high-talent-1' || id==='high-talent-2') {
    if (profile.tier<4) return fail('Cần Vân Hạc.');
    bird.highTalent=Number(id.at(-1));
    return ok('Đã chọn thiên phú Vân Hạc.');
  }
  return fail('Thao tác với Hạc không hợp lệ.');
}
