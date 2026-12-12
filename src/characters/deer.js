import {craneAptitude,craneAptitudeFactor,craneCustomName,cranePotentialMax,cranePotentialMin,
  cranePotentialParts,craneXpThresholds,mountFeedPlan,mountSlotCount} from './crane.js';

export const deerJourney='loc';
export const deerMap='khe-truc';
export const deerBait='moi-thuan-loc';
export const deerFood='thuc-an-linh-thu';
export const deerFiber='son-loc-thao';
export const deerNames=['Sơn Lộc','Linh Lộc','Bạch Lộc','Vân Lộc','Tiên Lộc'];
export const deerMountIds=['son-loc','linh-loc','bach-loc','van-loc','tien-loc'];
export const deerCompanionTier=3;
export const deerTraits=['','Nhanh nhẹn','Bền bỉ','Sáng dạ'];
export const deerTraitNotes=['','Tăng 2% tốc độ cưỡi.','Hồi kỹ năng nhanh hơn một giây.','Nhận thêm kinh nghiệm mỗi lần cho ăn.'];
export const deerAttributes={agility:'Thân pháp',spirit:'Linh lực',stamina:'Bền bỉ'};
export const deerTalents=[{id:1,name:'Khinh Đề',description:'Tăng 2% tốc độ cưỡi.'},
  {id:2,name:'Tích Lực',description:'Kỹ năng Lộc hồi nhanh hơn 2 giây.'}];
export const deerSkills=[
  {id:'bang-doc',name:'Băng Dốc',tier:2,boost:1.18,duration:3000,cooldown:15_000},
  {id:'van-bo',name:'Vân Bộ',tier:4,boost:1.13,duration:5700,cooldown:19_000,manual:'loc-bi-kip-van-bo',practice:8}
];
export const deerGear=[
  {id:'yen',name:'Yên Sơn Lộc',cost:{[deerFiber]:12,'loc-ngoc-truc':1},enhance:'loc-ngoc-truc',note:'Mỗi cấp tăng 0,8% tốc độ cưỡi.'},
  {id:'chuong',name:'Chuông Linh Lộc',cost:{[deerFiber]:16,'loc-ngoc-truc':1},enhance:'loc-ngoc-truc',note:'Mỗi cấp giảm 0,45 giây hồi kỹ năng Lộc.'}
];

const point=(id,name,x,y,extra)=>Object.freeze({id,name,map:deerMap,x,y,range:25,...extra});
export const deerFlockBounds=Object.freeze({left:64,right:132,top:412,bottom:582});
export const deerFlockGuide=point('loc-dan-hoang','Bãi Sơn Lộc',100,510);
export const wildDeerSites=Object.freeze(Array.from({length:4},(_,i)=>Object.freeze({id:'loc-hoang-'+(i+1),map:deerMap,kind:'deer'})));
export const wildDeerSite=id=>wildDeerSites.find(site=>site.id===id);

export const deerTrails=[
  {tier:2,label:'Đường ven rừng',reward:'loc-qua-rung',xp:250,points:[
    point('loc-rung-1','Đường ven rừng · Mốc 1',108,604),
    point('loc-rung-2','Đường ven rừng · Mốc 2',204,582),
    point('loc-rung-3','Đường ven rừng · Mốc 3',351,585)]},
  {tier:3,label:'Đường sườn trúc',reward:'loc-ngoc-bach',xp:700,points:[
    point('loc-truc-1','Đường sườn trúc · Mốc 1',421,570),
    point('loc-truc-2','Đường sườn trúc · Mốc 2',443,451),
    point('loc-truc-3','Đường sườn trúc · Mốc 3',427,295)]},
  {tier:4,label:'Đường đèo Vân Nham',reward:'loc-an-tien',xp:1300,points:[
    point('loc-deo-1','Đường đèo Vân Nham · Mốc 1',425,717),
    point('loc-deo-2','Đường đèo Vân Nham · Mốc 2',448,830),
    point('loc-deo-3','Đường đèo Vân Nham · Mốc 3',815,837)]}
];
export const deerTrials=[
  {level:5,fiber:6,item:'loc-ngoc-so-khai',site:'loc-cham-soc',label:'Chăm sóc Lộc bị thương'},
  ...deerTrails.map(({label,reward,points},i)=>({level:[12,22,35][i],fiber:[10,16,24][i],item:reward,site:points[0].id,label}))
];
export const deerTrailPoint=id=>deerTrails.find(trail=>trail.points.some(site=>site.id===id));
export const deerSites=Object.freeze([
  point('loc-tram-moi','Trạm Mồi Thuần Lộc',206,611),
  point('loc-hai-thao','Bãi Sơn Linh Thảo',112,647),
  point('loc-cham-soc','Lộc bị thương',409,527),
  point('loc-linh-dai','Linh đài tiến hóa Lộc',408,616),
  ...deerTrails.flatMap(({points})=>points)
]);
export const deerMaterials=[
  [deerBait,'Mồi Thuần Lộc','Trạm Mồi Thuần Lộc'],
  [deerFiber,'Sơn Linh Thảo','Bãi Sơn Linh Thảo'],
  ['loc-ngoc-so-khai','Lộc Ngọc Sơ Khai','Chăm sóc Lộc bị thương'],
  ['loc-qua-rung','Ấn Đường Rừng','Đường ven rừng'],
  ['loc-ngoc-bach','Bạch Nham Ngọc','Đường sườn trúc'],
  ['loc-an-tien','Tiên Lộc Ấn','Đường đèo Vân Nham'],
  ['loc-ngoc-truc','Trúc Nham Ngọc','Đường sườn trúc và Bãi Sơn Linh Thảo'],
  ['loc-bi-kip-van-bo','Bí kíp Vân Bộ','Đường sườn trúc']
].map(([id,label,source])=>({id,label,source:source+' · Khê Trúc'}));

const cap=(value,max)=>Number.isSafeInteger(value)&&value>=0?Math.min(value,max):0;
const validId=id=>typeof id==='string' && /^[a-f0-9-]{36}$/.test(id);

export function restoreDeer(data) {
  const tier=Math.max(1,cap(data.tier,5));
  const potential=Array.from({length:cranePotentialParts},(_,i)=>
    Math.max(cranePotentialMin,cap(data.potential?.[i],cranePotentialMax)));
  const gear=Object.fromEntries(deerGear.map(({id})=>[id,cap(data.gear?.[id],4)]));
  const skills=deerSkills.filter(skill=>skill.tier<=tier && Array.isArray(data.skills) && data.skills.includes(skill.id)).map(skill=>skill.id);
  return {id:data.id,trait:[1,2,3].includes(data.trait)?data.trait:1,tier,potential,
    xp:cap(data.xp,craneXpThresholds.at(-1)),name:craneCustomName(data.name),bond:cap(data.bond,100),
    healed:data.healed===true,trail:deerTrails.map((route,i)=>cap(data.trail?.[i],route.points.length)),
    practice:cap(data.practice,100),talent:tier>=3?cap(data.talent,2):0,
    deployed:tier>=deerCompanionTier && data.deployed===true,
    attributes:Object.fromEntries(Object.keys(deerAttributes).map(id=>[id,cap(data.attributes?.[id],49)])),
    gear,gearOn:deerGear.filter(({id})=>gear[id] && Array.isArray(data.gearOn) && data.gearOn.includes(id)).map(({id})=>id),
    skills,skill:skills.includes(data.skill)?data.skill:''};
}

export function restoreDeerRoster(data,cranes) {
  if (!Array.isArray(data?.slots)) return;
  const ids=new Set();
  const slots=Array.from({length:mountSlotCount-1},(_,index)=>{
    const deer=data.slots[index];
    if (cranes?.slots[index] || !validId(deer?.id) || ids.has(deer.id)) return null;
    ids.add(deer.id);
    return restoreDeer(deer);
  });
  const active=slots.find(deer=>deer?.id===data.activeId)??slots.find(Boolean);
  const craneDeployed=cranes?.slots?.some(bird=>bird?.deployed);
  for (const deer of slots) if (deer && (deer!==active || craneDeployed)) deer.deployed=false;
  return {slots,activeId:active?.id??null,selected:Boolean(active&&data.selected)};
}

export function activeDeerRecord(player) {
  const stable=player?.journeys?.[deerJourney];
  return stable?.slots?.find(deer=>deer?.id===stable.activeId);
}

export function deerProfile(player,deer=activeDeerRecord(player)) {
  if (!deer) return;
  const level=craneXpThresholds.filter(amount=>deer.xp>=amount).length;
  const points=Math.max(0,level-1-Object.values(deer.attributes).reduce((sum,amount)=>sum+amount,0));
  return {...deer,level,points,aptitude:craneAptitude(deer),selected:player.journeys[deerJourney].selected};
}

export function deerFeedPlan(deer) {
  const xpPerFood=(deer.tier===1?32:75+deer.tier*15)+(deer.trait===3?12:0);
  return mountFeedPlan(deer,xpPerFood);
}

export function deerHuntBonus(deer) {
  return craneAptitudeFactor(deer)*.04;
}

export function canUseDeerSkill(deer,mountId) {
  if (!deer) return false;
  return mountId ? mountId===deerMountIds[deer.tier-1] : deer.deployed && deer.tier>=deerCompanionTier;
}

export function deerSkillTiming(deer,skill) {
  const duration=skill.duration+deer.attributes.spirit*16;
  const cooldown=skill.cooldown-(deer.trait===2?1000:0)-(deer.talent===2?2000:0)-
    deer.attributes.stamina*24-deerGearLevel(deer,'chuong')*450;
  return {duration,cooldown};
}

export function deerGearLevel(deer,id) {
  return deer?.gearOn.includes(id)?deer.gear[id]:0;
}
export function deerSpeedBonus(deer) {
  return deer ? (deer.trait===1?.02:0)+(deer.talent===1?.02:0)+deerGearLevel(deer,'yen')*.008+
    deer.attributes.agility*.001+craneAptitudeFactor(deer)*.012 : 0;
}
export function deerTrialDone(deer) {
  return deer.tier===1?deer.healed:deer.tier<5 && deerTrails[deer.tier-2].points.length===deer.trail[deer.tier-2];
}
