import {craneAptitude,craneAptitudeFactor,craneCustomName,cranePotentialMax,cranePotentialMin,
  cranePotentialParts,craneXpThresholds,mountFeedPlan,mountSlotCount} from './crane.js';

const cap=(value,max)=>Number.isSafeInteger(value)&&value>=0?Math.min(value,max):0;
const validId=id=>typeof id==='string' && /^[a-f0-9-]{36}$/.test(id);

export function groundMountBranch(config) {
  const {journey,gear:equipment,skills:abilities,trails,attributes,companionTier,sites,mountIds}=config;

  function restore(data) {
    const tier=Math.max(1,cap(data.tier,5));
    const potential=Array.from({length:cranePotentialParts},(_,i)=>
      Math.max(cranePotentialMin,cap(data.potential?.[i],cranePotentialMax)));
    const gear=Object.fromEntries(equipment.map(({id})=>[id,cap(data.gear?.[id],4)]));
    const skills=abilities.filter(skill=>skill.tier<=tier && Array.isArray(data.skills) && data.skills.includes(skill.id)).map(skill=>skill.id);
    return {id:data.id,trait:[1,2,3].includes(data.trait)?data.trait:1,tier,potential,
      xp:cap(data.xp,craneXpThresholds.at(-1)),name:craneCustomName(data.name),bond:cap(data.bond,100),
      healed:data.healed===true,trail:trails.map((route,i)=>cap(data.trail?.[i],route.points.length)),
      practice:cap(data.practice,100),talent:tier>=3?cap(data.talent,2):0,
      deployed:tier>=companionTier && data.deployed===true,
      attributes:Object.fromEntries(Object.keys(attributes).map(id=>[id,cap(data.attributes?.[id],49)])),
      gear,gearOn:equipment.filter(({id})=>gear[id] && Array.isArray(data.gearOn) && data.gearOn.includes(id)).map(({id})=>id),
      skills,skill:skills.includes(data.skill)?data.skill:''};
  }

  function restoreRoster(data,...others) {
    if (!Array.isArray(data?.slots)) return;
    const occupied=others.flatMap(roster=>roster?.slots??[]).filter(Boolean);
    const ids=new Set(occupied.map(record=>record.id));
    const slots=Array.from({length:mountSlotCount-1},(_,index)=>{
      const animal=data.slots[index];
      if (others.some(roster=>roster?.slots?.[index]) || !validId(animal?.id) || ids.has(animal.id)) return null;
      ids.add(animal.id);
      return restore(animal);
    });
    const active=slots.find(animal=>animal?.id===data.activeId)??slots.find(Boolean);
    const alreadyDeployed=occupied.some(record=>record.deployed);
    const deployed=!alreadyDeployed && slots.find(animal=>animal?.deployed);
    for (const animal of slots) if (animal && animal!==deployed) animal.deployed=false;
    return {slots,activeId:active?.id??null,selected:Boolean(active && data.selected && !others.some(group=>group?.selected===true))};
  }

  function activeRecord(player) {
    const stable=player?.journeys?.[journey];
    return stable?.slots?.find(animal=>animal?.id===stable.activeId);
  }

  function profile(player,animal=activeRecord(player)) {
    if (!animal) return;
    const level=craneXpThresholds.filter(amount=>animal.xp>=amount).length;
    const points=Math.max(0,level-1-Object.values(animal.attributes).reduce((sum,amount)=>sum+amount,0));
    return {...animal,level,points,aptitude:craneAptitude(animal),selected:player.journeys[journey].selected};
  }

  function feedPlan(animal) {
    const xpPerFood=(animal.tier===1?32:75+animal.tier*15)+(animal.trait===3?12:0);
    return mountFeedPlan(animal,xpPerFood);
  }

  function huntBonus(animal) {
    return craneAptitudeFactor(animal)*.04;
  }

  function canUseSkill(animal,mountId) {
    if (!animal) return false;
    if (mountId && mountId===mountIds[animal.tier-1]) return true;
    return Boolean(config.canUseDeployedSkill && animal.deployed && animal.tier>=companionTier);
  }

  function skillTiming(animal,skill) {
    const duration=skill.duration+animal.attributes.spirit*16;
    const cooldown=skill.cooldown-(animal.trait===2?1000:0)-(animal.talent===2?2000:0)-
      animal.attributes.stamina*24-gearLevel(animal,equipment[1].id)*450;
    return {duration,cooldown};
  }

  function gearLevel(animal,id) {
    return animal?.gearOn.includes(id)?animal.gear[id]:0;
  }
  function speedBonus(animal) {
    return animal ? (animal.trait===1 ? .02 : 0)+(animal.talent===1 ? .02 : 0)+gearLevel(animal,equipment[0].id)*.008+
      animal.attributes.agility*.001+craneAptitudeFactor(animal)*.012 : 0;
  }
  function trialDone(animal) {
    return animal.tier===1?animal.healed:animal.tier<5 && trails[animal.tier-2].points.length===animal.trail[animal.tier-2];
  }

  function visibleSite(site,animal,mounted) {
    if (!sites.includes(site)) return false;
    if (site.id===journey+'-tram-moi') return true;
    if (!animal) return false;
    if (site.id===journey+'-cham-soc') return animal.tier===1 && !animal.healed;
    if (site.id===journey+'-linh-dai') return animal.tier<5;
    const trail=config.trailPoint(site.id);
    return !trail || (animal.tier===trail.tier && (mounted===undefined || mounted===mountIds[animal.tier-1]) &&
      trail.points[animal.trail[trail.tier-2]]===site);
  }

  return Object.freeze({...config,activeRecord,restore,restoreRoster,profile,gearLevel,speedBonus,trialDone,visibleSite,
    feedPlan,huntBonus,canUseSkill,skillTiming});
}
