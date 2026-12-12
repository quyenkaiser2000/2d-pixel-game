import {randomUUID} from 'node:crypto';
import {craneAptitude,craneCustomName,cranePotentialMax,cranePotentialMin,cranePotentialParts,
  craneXpThresholds,activeCraneRecord,craneJourney} from '../src/characters/crane.js';
import {activeDeerRecord,deerAttributes,deerBait,deerCompanionTier,deerFiber,deerFood,deerGear,deerJourney,deerMaterials,deerMountIds,
  deerProfile,deerSkills,deerTrailPoint,deerTraits,deerTrialDone,deerTrials,restoreDeer,restoreDeerRoster,wildDeerSite} from '../src/characters/deer.js';
import {mountStableSlots,setMountCompanion} from '../src/characters/mount-stable.js';

const ok=(message,gifts=[])=>({message,gifts});
const fail=error=>({error});
const gift=(id,count=1)=>({id,count,name:deerMaterials.find(item=>item.id===id)?.label??'Thức Ăn Linh Thú'});

export function applyDeerAction(player,{id,targetId,live,captureProfile}) {
  const stock=player.equipment.materials;
  const stable=player.journeys[deerJourney];
  const deer=activeDeerRecord(player);
  const vacant=mountStableSlots(player).indexOf(null);
  const spend=(item,amount=1)=>{stock[item]-=amount;};
  const addXp=(amount,limit=craneXpThresholds.at(-1))=>{deer.xp=Math.min(limit,deer.xp+amount);};

  if (id==='loc-tram-moi') {
    if (vacant<0) return fail('Chuồng đã đầy. Cần một ô trống để thuần hóa Lộc.');
    if (stock[deerBait]) return fail('Đã có Mồi Thuần Lộc. Hãy đến bãi Sơn Lộc.');
    return ok('Đã nhận Mồi Thuần Lộc.',[gift(deerBait)]);
  }
  if (wildDeerSite(id)) {
    const {trait,potential}=captureProfile??{};
    if (![1,2,3].includes(trait) || !Array.isArray(potential) || potential.length!==cranePotentialParts ||
        !potential.every(score=>Number.isInteger(score)&&score>=cranePotentialMin&&score<=cranePotentialMax)) {
      return fail('Hãy thuần hóa Sơn Lộc tại bãi Lộc.');
    }
    if (vacant<0 || !stock[deerBait]) return fail('Cần một ô trống và Mồi Thuần Lộc.');
    spend(deerBait);
    const roster=stable??(player.journeys[deerJourney]=restoreDeerRoster({slots:[]}));
    const captured=restoreDeer({id:randomUUID(),trait,potential});
    roster.slots[vacant]=captured;
    if (!deer) {
      roster.activeId=captured.id;
      roster.selected=!activeCraneRecord(player);
    }
    return ok(`Đã thuần hóa Sơn Lộc ở ô ${vacant+2} · Tư chất ${craneAptitude(captured)} · Tố chất ${deerTraits[trait]}.`);
  }
  if (id==='select-deer' || id==='release-deer') {
    const index=stable?.slots.findIndex(record=>record?.id===targetId)??-1;
    if (index<0) return fail('Lộc này không còn trong danh sách.');
    if (!live || live.mounted) return fail('Hãy xuống thú cưỡi trước.');
    const slot=stable.slots[index];
    if (id==='select-deer') {
      if (deer && deer!==slot) deer.deployed=false;
      stable.activeId=slot.id;
      return ok(`Đã chọn Lộc ở ô ${index+2}.`);
    }
    if (slot.deployed) return fail('Hãy thu Lộc về trước khi thả.');
    stable.slots[index]=null;
    if (stable.activeId===targetId) stable.activeId=stable.slots.find(Boolean)?.id??null;
    if (!stable.activeId) stable.selected=false;
    return ok(`Đã thả Lộc. Ô ${index+2} đã trống.`);
  }
  if (!deer) return fail('Hãy thuần hóa Sơn Lộc trước.');
  if (id==='deploy' || id==='recall') {
    if (deer.tier<deerCompanionTier) return fail('Cần Bạch Lộc để xuất chiến.');
    if (id==='deploy' && (!live || live.mounted)) return fail('Hãy xuống thú cưỡi trước khi triệu Lộc.');
    setMountCompanion(player,deer,id==='deploy');
    return ok(deer.deployed?'Lộc đã xuất chiến hỗ trợ PvE.':'Đã thu Lộc về.');
  }
  const profile=deerProfile(player);
  if (id==='loc-hai-thao') {
    if (deer.tier>1) addXp(45+deer.tier*15);
    const gifts=[gift(deerFood,3),gift(deerFiber,4)];
    if (deer.tier>=4) gifts.push(gift('loc-ngoc-truc'));
    return ok('Đã gom thức ăn và Sơn Linh Thảo.',gifts);
  }
  if (id==='feed') {
    const limit=deer.tier===1?craneXpThresholds[4]:craneXpThresholds.at(-1);
    if (!stock[deerFood] || deer.xp>=limit && deer.bond===100) return fail('Cần thức ăn và Lộc còn có thể tăng cấp hoặc thân mật.');
    spend(deerFood);
    deer.bond=Math.min(100,deer.bond+5);
    addXp((deer.tier===1?32:75+deer.tier*15)+(deer.trait===3?12:0),limit);
    return ok('Đã cho Lộc ăn.');
  }
  if (id==='loc-cham-soc') {
    if (deer.tier!==1 || deer.healed || profile.level<5 || !stock[deerFood]) {
      return fail('Đưa Sơn Lộc cấp 5 và một Thức Ăn Linh Thú đến chỗ Lộc bị thương.');
    }
    spend(deerFood);
    deer.healed=true;
    return ok('Đã chăm sóc Lộc bị thương.',[gift('loc-ngoc-so-khai')]);
  }
  const trail=deerTrailPoint(id);
  if (trail) {
    const stage=trail.tier-2;
    const index=deer.trail[stage];
    if (deer.tier!==trail.tier || live?.mountId!==deerMountIds[deer.tier-1]) {
      return fail('Hãy cưỡi đúng bậc Lộc để qua đường núi.');
    }
    if (trail.points[index]?.id!==id) return fail('Hãy đi qua các mốc theo thứ tự trong tab Tiến hóa.');
    deer.trail[stage]++;
    deer.practice=Math.min(100,deer.practice+2);
    if (index!==trail.points.length-1) return ok(`Đã qua mốc ${index+1}/${trail.points.length} của ${trail.label}.`);
    addXp(trail.xp);
    const gifts=[gift(trail.reward)];
    if (trail.tier===3) gifts.push(gift('loc-ngoc-truc',2),gift('loc-bi-kip-van-bo'));
    return ok('Đã hoàn thành '+trail.label+'.',gifts);
  }
  if (id==='loc-linh-dai') {
    const next=deerTrials[deer.tier-1];
    if (!next || profile.level<next.level || !deerTrialDone(deer) || !stock[next.item] || (stock[deerFiber]??0)<next.fiber) {
      return fail('Lộc chưa đủ cấp, nguyên liệu hoặc thử thách tiến hóa.');
    }
    spend(deerFiber,next.fiber);
    spend(next.item);
    deer.tier++;
    if (deer.tier===2) {
      deer.skills.push('bang-doc');
      deer.skill='bang-doc';
    }
    return ok('Lộc đã tiến hóa.');
  }
  if (id==='rename') {
    const name=craneCustomName(targetId);
    if (!name) return fail('Dùng 2–24 chữ, số, khoảng trắng hoặc dấu gạch ngang.');
    deer.name=name;
    return ok('Đã đặt tên cho Lộc.');
  }
  if (id==='default-deer' || id==='default-con') {
    stable.selected=id==='default-deer';
    if (!stable.selected && player.journeys[craneJourney]) player.journeys[craneJourney].selected='con';
    return ok('Đã đổi thú cưỡi mặc định.');
  }
  if (id==='talent-1' || id==='talent-2') {
    if (deer.tier<3) return fail('Cần Bạch Lộc để chọn thiên phú.');
    deer.talent=Number(id.at(-1));
    return ok('Đã chọn thiên phú Lộc.');
  }
  const [action,key]=id.split(':');
  if (action==='point' && Object.hasOwn(deerAttributes,key)) {
    if (!profile.points) return fail('Lộc đã dùng hết điểm tiềm năng.');
    deer.attributes[key]++;
    return ok('Đã cộng tiềm năng.');
  }
  const skill=deerSkills.find(item=>item.id===key);
  if (skill && deer.tier>=skill.tier) {
    if (action==='learn') {
      if (!skill.manual || !stock[skill.manual] || deer.skills.includes(key) || deer.practice<skill.practice) {
        return fail('Cần bí kíp và đủ lần luyện qua mốc đường núi.');
      }
      spend(skill.manual);
      deer.skills.push(key);
      return ok('Lộc đã học '+skill.name+'.');
    }
    if (action==='equip-skill' && deer.skills.includes(key)) {
      deer.skill=key;
      return ok('Đã chọn '+skill.name+'.');
    }
  }
  const gear=deerGear.find(item=>item.id===key);
  if (gear && deer.tier>=4) {
    if (action==='equip-gear' && deer.gear[key]>0) {
      deer.gearOn=deer.gearOn.includes(key)?deer.gearOn.filter(id=>id!==key):[...deer.gearOn,key];
      return ok('Đã cập nhật trang bị Lộc.');
    }
    const rank=deer.gear[key];
    if (action==='forge'&&!rank || action==='refine'&&rank>0&&rank<4) {
      const costs=rank?{[gear.enhance]:rank,[deerFiber]:rank*2}:gear.cost;
      if (Object.entries(costs).some(([item,count])=>(stock[item]??0)<count)) return fail('Chưa đủ nguyên liệu.');
      for (const [item,count] of Object.entries(costs)) spend(item,count);
      deer.gear[key]++;
      return ok(`Đã ${rank?'rèn':'chế tạo'} ${gear.name}.`);
    }
  }
  return fail('Thao tác với Lộc không hợp lệ.');
}
