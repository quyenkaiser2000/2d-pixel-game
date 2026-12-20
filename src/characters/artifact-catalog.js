import {cultivationTiers} from './cultivation-tiers.js';

export const maxArtifactLevel=5;

// Each treasure has two growing attributes and an extra seal at levels III and V.
export const artifacts=[
  {id:'thanh-lien', name:'Thanh Liên Đài', tier:'luyen-khi-1', color:'#2bd4af', light:'#baffdb',
    seal:'Liên Tâm', stones:8, recipe:{fang:2,hide:1},
    base:{maxHp:12,maxQi:6}, growth:{maxHp:5,maxQi:3}, bonus:{defense:1}},
  {id:'huyen-chung', name:'Huyền Kim Chung', tier:'luyen-khi-3', color:'#e99b42', light:'#fff0a1',
    seal:'Kim Cang', stones:18, recipe:{'da-suong-bi':3,frost:2},
    base:{defense:2,maxHp:16}, growth:{defense:1,maxHp:9}, bonus:{maxStamina:5}},
  {id:'xich-ho-lo', name:'Xích Ngọc Hồ Lô', tier:'luyen-khi-4', color:'#fe6950', light:'#ffd295',
    seal:'Chân Hỏa', stones:24, recipe:{'thanh-lien-tu':3,'vu-lan':2},
    base:{attack:3,maxStamina:12}, growth:{attack:1,maxStamina:5}, bonus:{maxHp:15}},
  {id:'bang-kinh', name:'Băng Tâm Kính', tier:'luyen-khi-6', color:'#55b4ff', light:'#bbf9ff',
    seal:'Ngưng Sương', stones:36, recipe:{'trieu-ngoc':2,frost:6},
    base:{maxQi:26,defense:3}, growth:{maxQi:14,defense:1}, bonus:{maxHp:32}},
  {id:'loi-an', name:'Tử Lôi Ấn', tier:'luyen-khi-8', color:'#ac79ff', light:'#f4ceff',
    seal:'Thiên Lôi', stones:55, recipe:{'xich-sa-thach':5,'sa-giap-hach':1},
    base:{attack:7,maxQi:12}, growth:{attack:2,maxQi:5}, bonus:{maxStamina:6}},
  {id:'nhat-nguyet', name:'Nhật Nguyệt Luân', tier:'truc-co-1', color:'#ffac36', light:'#fff4bf',
    seal:'Lưỡng Nghi', stones:90, recipe:{'hai-linh-chau':2,'hoa-tinh':6},
    base:{maxHp:105,attack:11}, growth:{maxHp:32,attack:3}, bonus:{defense:3}}
].map(item=>Object.freeze({...item,minimumTier:cultivationTiers.find(t=>t.id===item.tier)}));

// Independent flight slot. Speed bonuses are percentage points added to the base movement rate.
export const mirrorId='thai-hu-co-kinh';
export const lotusId='thanh-lien-phi-dai';
export const flightGear=[{
  id:'thanh-phong-kiem', name:'Thanh Phong Kiếm', tier:'luyen-khi-7',
  color:'#22dabe',light:'#bdfff2',seal:'Thanh Phong',
  attempts:[
    {stones:60, iron:6, frost:3, chance:80},
    {stones:90, iron:8, frost:4, chance:70},
    {stones:130, iron:10, frost:5, chance:60},
    {stones:180, iron:12, frost:6, chance:50},
    {stones:250, iron:16, frost:8, chance:40}
  ],
  base:{speed:25,attack:6,defense:3},growth:{speed:5,attack:3,defense:2},bonus:{speed:5}
},{
  id:lotusId,name:'Thanh Liên Phi Đài',tier:'luyen-khi-9',
  color:'#32dbb2',light:'#caffec',seal:'Liên Hoa',
  attempts:[
    {stones:90,iron:8,frost:4,chance:80},
    {stones:130,iron:10,frost:5,chance:70},
    {stones:180,iron:12,frost:6,chance:60},
    {stones:250,iron:16,frost:8,chance:50},
    {stones:340,iron:20,frost:10,chance:40}
  ],
  base:{speed:30,maxHp:90,maxQi:35},growth:{speed:5,maxHp:35,maxQi:15},bonus:{speed:5}
},{
  id:mirrorId,name:'Thái Hư Cổ Kính',tier:'truc-co-1',
  color:'#879aff',light:'#e4f9ff',seal:'Tinh Hà',
  attempts:[
    {stones:120,iron:10,frost:5,chance:75},
    {stones:170,iron:12,frost:6,chance:65},
    {stones:240,iron:16,frost:8,chance:55},
    {stones:320,iron:20,frost:10,chance:45},
    {stones:420,iron:24,frost:12,chance:35}
  ],
  base:{speed:35,defense:6,maxQi:45},growth:{speed:5,defense:3,maxQi:20},bonus:{speed:5}
}].map(item=>Object.freeze({...item,minimumTier:cultivationTiers.find(t=>t.id===item.tier)}));
export const getFlightGear=id=>flightGear.find(item=>item.id===id);
export const activeFlightGear=equipment=>activeArtifact(equipment,'flightGear');
// No override means follow the highest unlocked appearance, including future upgrades.
export function restoreFlightGear(raw) {
  const state=restoreArtifacts(raw,flightGear);
  for (const [id,level] of Object.entries(state.levels)) {
    const look=raw.looks?.[id];
    if (Number.isInteger(look) && look>=1 && look<level) (state.looks??={})[id]=look;
  }
  return state;
}

export function flightAppearance(player,id,level) {
  const look=player.flightLevel!=null ? player.flightLook : player.equipment?.flightGear?.looks?.[id];
  return Number.isInteger(look) && look>=1 && look<=level ? look : level;
}
export function equippedFlightLevel(player) {
  if (player.flightLevel!=null) return player.flightLevel;
  const gear=activeFlightGear(player.equipment);
  return gear && canUseArtifact(player.tier,gear) ? gear.level : 0;
}
export function equippedFlightId(player) {
  return player.flightLevel!=null ? player.flightId : player.equipment?.flightGear?.active;
}
export function flightBonus(level,id=flightGear[0].id) {
  return artifactStats(getFlightGear(id),level).speed??0;
}

const byId=new Map(artifacts.map(item=>[item.id,item]));
export const getArtifact=id=>byId.get(id);
export const createArtifacts=()=>({levels:{},active:null});

export function restoreArtifacts(raw,catalog=artifacts) {
  const state=createArtifacts();
  for (const {id} of catalog) {
    const level=raw?.levels?.[id];
    if (Number.isInteger(level) && level>0 && level<=maxArtifactLevel) {
      state.levels[id]=level;
      if (raw.active===id) state.active=id;
    }
  }
  return state;
}

export function activeArtifact(equipment,slot='artifacts') {
  const state=equipment?.[slot];
  const item=(slot==='flightGear'?getFlightGear:getArtifact)(state?.active);
  const level=item && state.levels?.[item.id];
  if (!Number.isInteger(level) || level<1 || level>maxArtifactLevel) return null;
  return {...item,level};
}

export function canUseArtifact(tier,item) {
  return cultivationTiers.indexOf(tier)>=cultivationTiers.indexOf(item.minimumTier);
}

export function artifactStats(item,level) {
  if (!item || !Number.isInteger(level) || level<1 || level>maxArtifactLevel) return {};
  const stats={};
  for (const [key,value] of Object.entries(item.base)) stats[key]=value+item.growth[key]*(level-1);
  const seals=Number(level>=3)+Number(level>=5);
  if (seals) for(const [key,value] of Object.entries(item.bonus)) stats[key]=(stats[key]??0)+value*seals;
  return stats;
}
