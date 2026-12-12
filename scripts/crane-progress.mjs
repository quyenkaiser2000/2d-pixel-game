import {randomUUID} from 'node:crypto';
import {craneBait,craneEvolutions,craneFeather,craneFeedBondPerFood,craneFeedPlan,craneFood,craneGear,craneJourney,craneProfile,
  craneQuill,craneRoutes,craneSkills,craneXpThresholds,craneAttributes,craneCustomName,restoreCrane,
  activeCraneRecord,craneAptitude,cranePotentialMin,cranePotentialMax,cranePotentialParts,craneEvolutionTrialDone,restoreCraneRoster,wildCraneSite,craneTraits} from '../src/characters/crane.js';

import {deerJourney} from '../src/characters/deer.js';
import {mountStableSlots,setMountCompanion} from '../src/characters/mount-stable.js';

const ok=(message,gifts=[])=>({message,gifts});
const fail=error=>({error});
const gift=(id,name,count=1)=>({id,name,count});

export function applyCraneAction(player,{id,live,targetId,proof,captureProfile,amount=1,allocations}) {
  const stock=player.equipment.materials;
  const stable=player.journeys[craneJourney];
  const bird=activeCraneRecord(player);
  const spend=(material,amount)=>{ stock[material]-=amount; };
  const vacant=mountStableSlots(player).indexOf(null);
  if (id==='hac-ba-o') {
    if (vacant<0) return fail('Đã dùng đủ 5 ô thú cưỡi. Hãy thả một con Hạc trước.');
    if (stock[craneBait]) return fail('Bạn đang giữ một Mồi Thuần Hạc.');
    return ok('Đã nhận Mồi Thuần Hạc.',[gift(craneBait,'Mồi Thuần Hạc')]);
  }
  if (wildCraneSite(id)) {
    const {trait,potential}=captureProfile??{};
    if (![1,2,3].includes(trait) || !Array.isArray(potential) || potential.length!==cranePotentialParts ||
        !potential.every(score=>Number.isInteger(score) && score>=cranePotentialMin && score<=cranePotentialMax)) {
      return fail('Hãy thuần hóa Dã Hạc trong khu vực đàn Hạc.');
    }
    if (vacant<0) return fail('Đã dùng đủ 5 ô thú cưỡi.');
    if (!stock[craneBait]) return fail('Hãy lấy mồi tại bãi thuần hóa trước.');
    spend(craneBait,1);
    const roster=stable??(player.journeys[craneJourney]=restoreCraneRoster({slots:[]}));
    const captured=restoreCrane({id:randomUUID(),trait,potential});
    roster.slots[vacant]=captured;
    if (!bird) {
      roster.activeId=captured.id;
      roster.selected='hac';
    }
    return ok(`Đã thuần hóa Dã Hạc ở ô ${vacant+2} · Tư chất ${craneAptitude(captured)} · Tố chất ${craneTraits[captured.trait]}.`);
  }
  if (id==='select-crane' || id==='release-crane') {
    const index=stable?.slots.findIndex(record=>record?.id===targetId)??-1;
    if (index<0) return fail('Hạc này không còn trong danh sách.');
    if (!live || live.mounted) return fail('Hãy xuống thú cưỡi trước.');
    const slot=stable.slots[index];
    if (id==='select-crane') {
      if (bird.id!==slot.id) bird.deployed=false;
      stable.activeId=slot.id;
      return ok('Đã chọn '+(slot.name||'Hạc ở ô '+(index+2))+'.');
    }
    if (slot.deployed) return fail('Hãy thu Hạc về trước khi thả.');
    const next=craneEvolutions[slot.tier-1];
    if (next && slot.tier!==3 && craneEvolutionTrialDone(slot) && stock[next.item]>0) spend(next.item,1);
    stable.slots[index]=null;
    if (stable.activeId===slot.id) stable.activeId=stable.slots.find(Boolean)?.id??null;
    if (!stable.activeId) stable.selected='con';
    return {...ok(`Đã thả Hạc. Ô ${index+2} đã trống.`),released:slot.id};
  }
  if (!bird) return fail('Hãy thuần hóa Hạc trước.');
  const profile=craneProfile(player);
  const addXp=amount=>{ bird.xp=Math.min(craneXpThresholds.at(-1),bird.xp+amount); };
  const practice=amount=>{ bird.practice=Math.min(100,bird.practice+amount*(profile.trait===3?2:1)); };
  if (id==='hac-bai-lau') {
    if (profile.tier>=2) addXp(profile.tier>=4?24:12);
    return ok('Đã gom thức ăn và lông Hạc.',[gift(craneFood,'Thức Ăn Linh Thú'),gift(craneFeather,'Lông Hạc Rụng',2)]);
  }
  if (id==='hac-linh-vu') {
    if (profile.level<5 || profile.tier!==1 || bird.healed || !stock[craneFood]) {
      return fail('Đưa Dã Hạc cấp 5 và một Thức Ăn Linh Thú đến chỗ Hạc bị thương.');
    }
    spend(craneFood,1);
    bird.healed=true;
    return ok('Đã chăm sóc Hạc bị thương.',[gift(craneQuill,'Linh Vũ Sơ Khai')]);
  }
  if (id==='feed') {
    if (!Number.isSafeInteger(amount) || amount<1) return fail('Số phần thức ăn phải là số nguyên dương.');
    const {xpPerFood,xpRemaining,bondRemaining,useful}=craneFeedPlan(profile);
    if (!useful) return fail('Hạc đã đạt giới hạn kinh nghiệm và thân mật của bậc này.');
    if (amount>(stock[craneFood]??0)) return fail('Chưa đủ Thức Ăn Linh Thú.');
    if (amount>useful) return fail(`Hạc còn có thể dùng tối đa ${useful} phần mà vẫn nhận tiến độ.`);
    const xp=Math.min(xpRemaining,amount*xpPerFood);
    const bond=Math.min(bondRemaining,amount*craneFeedBondPerFood);
    spend(craneFood,amount);
    bird.xp+=xp;
    bird.bond+=bond;
    const gains=[xp?`+${xp} EXP`:'',bond?`+${bond} thân mật`:''].filter(Boolean);
    return ok(`Đã cho Hạc ăn ${amount} phần · ${gains.join(' · ')}.`);
  }
  if (id==='hac-bai-dap') {
    const next=craneEvolutions[profile.tier-1];
    if (!next || profile.level<next.level || (stock[craneFeather]??0)<next.feathers || !stock[next.item] ||
        !craneEvolutionTrialDone(bird)) {
      return fail('Hạc chưa đủ cấp, nguyên liệu hoặc thử thách tiến hóa.');
    }
    spend(craneFeather,next.feathers);
    spend(next.item,1);
    bird.tier++;
    if (profile.tier===2) {
      bird.skills.push('thanh-phong');
      bird.support='thanh-phong';
    }
    return ok('Hạc đã tiến hóa.');
  }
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
    return finished?ok('Đã hoàn thành ba tuyến gió.',[gift('hac-vuot-gio','Linh Vũ Vượt Gió')]):ok('Đã ghi nhận một tuyến gió.');
  }
  if (id==='hac-tran-gio') {
    if (profile.tier<3 || !proof?.craneElite || bird.elite) return fail('Triệu Hạc rồi hạ Trúc Nha Trấn Gió để qua thử thách.');
    bird.elite=true;
    addXp(275);
    practice(4);
    return ok('Đã vượt thử thách Trấn Gió.',[gift('hac-van-thach','Vân Thạch')]);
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
    return ok('Đàn Hạc đã hạ cánh an toàn.',[gift('hac-tien-vu','Linh Vũ Tiên Hạc'),gift('hac-bi-kip-dan-phong','Bí kíp Dẫn Phong')]);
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
    stable.selected=id.slice(7);
    if (player.journeys[deerJourney]) player.journeys[deerJourney].selected=false;
    return ok('Đã đổi thú cưỡi mặc định.');
  }
  if (id==='deploy' || id==='recall') {
    if (profile.tier<3 || id==='deploy' && live?.mounted) return fail('Cần Bạch Hạc trở lên và phải xuống thú cưỡi trước.');
    setMountCompanion(player,bird,id==='deploy');
    return ok(bird.deployed?'Đã triệu Hạc hỗ trợ PvE và PvP.':'Đã thu Hạc về.');
  }
  const attribute=id.startsWith('point-') && id.slice(6);
  const singlePoint=attribute && Object.hasOwn(craneAttributes,attribute);
  if (singlePoint || id==='allocate-points') {
    const request=singlePoint?{[attribute]:1}:allocations;
    if (!request || typeof request!=='object' || Array.isArray(request)) return fail('Phân bổ điểm tiềm năng không hợp lệ.');
    const changes=Object.entries(request);
    if (changes.some(([key,points])=>!Object.hasOwn(craneAttributes,key) || !Number.isSafeInteger(points) || points<0)) {
      return fail('Phân bổ điểm tiềm năng không hợp lệ.');
    }
    const total=changes.reduce((sum,[,points])=>sum+points,0);
    if (!total) return fail('Hãy chọn ít nhất một điểm tiềm năng.');
    if (total>profile.points) return fail(`Hạc còn ${profile.points} điểm tiềm năng để phân bổ.`);
    for (const [key,points] of changes) bird.attributes[key]+=points;
    return ok(singlePoint?'Đã cộng tiềm năng.':`Đã phân bổ ${total} điểm tiềm năng.`);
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
  const [action,key]=id.split(':');
  const skill=craneSkills.find(skill=>skill.id===key);
  if (skill && profile.tier>=skill.tier) {
    if (action==='study') {
      if (!skill.manual || !stock[skill.manual] || bird.manuals.includes(key)) return fail('Cần bí kíp chưa học.');
      spend(skill.manual,1);
      bird.manuals.push(key);
      return ok('Đã đọc bí kíp.');
    }
    if (action==='learn') {
      if (!bird.manuals.includes(key) || bird.skills.includes(key) || bird.practice<skill.practice) return fail('Đọc bí kíp và luyện đủ số lần.');
      bird.skills.push(key);
      return ok('Hạc đã học kỹ năng.');
    }
    if (action==='equip-skill' && bird.skills.includes(key)) {
      bird.support=key;
      return ok('Đã chọn kỹ năng hỗ trợ.');
    }
  }
  const gear=craneGear.find(item=>item.id===key);
  if (gear && profile.tier>=4) {
    if (action==='equip-gear' && bird.gear[key]>0) {
      bird.gearOn=bird.gearOn.includes(key)?bird.gearOn.filter(id=>id!==key):[...bird.gearOn,key];
      return ok('Đã cập nhật trang bị Hạc.');
    }
    if (action==='forge' && !bird.gear[key] || action==='refine' && bird.gear[key]>0 && bird.gear[key]<4) {
      const costs=action==='forge'?gear.cost:{[gear.enhance]:bird.gear[key], [craneFeather]:bird.gear[key]*2};
      if (Object.entries(costs).some(([key,count])=>(stock[key]??0)<count)) return fail('Chưa đủ nguyên liệu.');
      for (const [key,count] of Object.entries(costs)) spend(key,count);
      bird.gear[key]++;
      return ok(action==='forge'?'Đã chế tạo '+gear.name:'Đã rèn '+gear.name);
    }
  }
  return fail('Thao tác với Hạc không hợp lệ.');
}
