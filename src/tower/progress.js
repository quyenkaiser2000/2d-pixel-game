import {cultivationTiers} from '../characters/cultivation-tiers.js';
import {featureUnlocked} from '../quests/chapter-one.js';
import {craneJourney,craneNames} from '../characters/crane.js';
import {groundBranches} from '../characters/mount-stable.js';

export const towerFloors=10;
export const towerTimeLimit=180_000;
const weekMs=7*24*3600_000;
// 00:00 Monday in the same UTC+7 time zone as dungeon admissions.
const firstMonday=Date.UTC(1970,0,5);
const localOffset=7*3600_000;

export function weekKey(now=Date.now()) {
  const index=Math.floor((now+localOffset-firstMonday)/weekMs);
  return new Date(firstMonday+index*weekMs).toISOString().slice(0,10);
}

const trials=[
  {modifier:'crit',name:'Tuần Bạo Kích',description:'Tỉ lệ chí mạng tăng 20 điểm phần trăm.'},
  {modifier:'sword',name:'Tuần Kiếm Đạo',description:'Sát thương của bạn tăng 15%.'},
  {modifier:'fury',name:'Tuần Cuồng Nộ',description:'Thủ vệ ra đòn nhanh hơn 15%.'},
  {modifier:'mount',name:'Tuần Linh Thú',description:'Tăng 20% sát thương khi có linh thú xuất chiến.'}
];

export function weeklyChallenge(now=Date.now()) {
  const week=weekKey(now);
  const index=(Date.parse(week)-firstMonday)/weekMs;
  const rotate=(ids,n)=>ids.slice(n).concat(ids.slice(0,n));
  // Keep the king at the end. The other guardians alternate within their difficulty bands.
  const order=[...rotate([1,3,2,4],index%4),...rotate([6,5,8,7,9],index%5),10];
  return {week,order,...trials[index%trials.length]};
}

export function towerUnlocked(player) {
  const tier=player?.tier?.id??player?.tier;
  if(cultivationTiers.findIndex(entry=>entry.id===tier)<2) return false;
  // Hồ sơ đi theo chính tuyến mới chỉ vào Tháp khi nhiệm vụ đã giới thiệu.
  return !player?.journeys || featureUnlocked(player,'tower');
}

export const towerCosmetics=[
  {id:'so-nhap',slot:'title',name:'Sơ Nhập Thông Thiên'},
  {id:'de-nhat',slot:'title',name:'Đệ Nhất Thông Thiên'},
  {id:'truc-diep',slot:'look',name:'Trúc Diệp'},
  {id:'moc-anh',slot:'effect',name:'Mộc Ảnh'}
];

const names={
  'linh-thach':'Linh Thạch','linh-thiet':'Linh Thiết','truc-bi':'Trúc Bì',
  'thuc-an-linh-thu':'Thức Ăn Linh Thú','hoi-xuan-tan':'Hồi Xuân Tán','on-mach-dan':'Ôn Mạch Đan',
  'tan-trang-kiem-pho':'Tàn Trang Kiếm Phổ',points:'Điểm Thông Thiên',
  'alchemy:core':'Yêu Đan Tuyết Lang','cuc-linh-tuy':'Cực Linh Tủy','hac-bi-kip-vu-ho':'Bí kíp Vũ Hộ',
  ...Object.fromEntries(towerCosmetics.map(({id,name})=>[id,name]))
};
const gift=(id,amount=1)=>({id,name:names[id],amount});

export function floorRewards(floor,weekly=false) {
  if (!validFloor(floor)) return [];
  const gifts=[gift('points',weekly?8+2*floor:15+3*floor),gift('linh-thach',weekly?floor+2:floor*2+6)];
  const extra=['truc-bi','hoi-xuan-tan','thuc-an-linh-thu','linh-thiet','tan-trang-kiem-pho',
    'on-mach-dan','thuc-an-linh-thu','linh-thiet','tan-trang-kiem-pho','cuc-linh-tuy'];
  gifts.push(gift(extra[(floor-1)%10],floor>5 && !weekly?2:1));
  return gifts;
}

export const towerMilestones=[
  {floor:5,name:'Rương nguyên liệu tu luyện',rewards:[gift('alchemy:core',2),gift('linh-thiet',3),gift('thuc-an-linh-thu',3)]},
  {floor:10,name:names['so-nhap'],rewards:[gift('so-nhap')]}
];

const goods=(id,amount,cost,limit)=>({...gift(id,amount),cost,limit});
export const towerShop=[
  goods('alchemy:core',1,20,3), goods('cuc-linh-tuy',1,65,1), goods('linh-thiet',3,18,5),
  goods('thuc-an-linh-thu',2,15,5), goods('hac-bi-kip-vu-ho',1,85,1),
  {...goods('truc-diep',1,140,1),slot:'look'}, {...goods('moc-anh',1,160,1),slot:'effect'}
];

const validFloor=floor=>Number.isInteger(floor) && floor>0 && floor<=towerFloors;
const validTime=ms=>Number.isSafeInteger(ms) && ms>0 && ms<=towerTimeLimit;
const count=value=>Number.isSafeInteger(value) && value>0?value:0;

function scores(saved) {
  const highest=Math.min(towerFloors,count(saved?.highest));
  const times={};
  for(let floor=1;floor<=highest;floor++) {
    const ms=saved.times?.[floor];
    if(validTime(ms)) times[floor]=ms;
  }
  return {highest,times};
}

export function restoreTower(saved) {
  const permanent=scores(saved);
  const week=typeof saved?.weekly?.week==='string'?saved.weekly.week:'';
  const purchases={};
  for(const {id,limit} of towerShop) {
    const used=count(saved?.weekly?.purchases?.[id]);
    if(used) purchases[id]=Math.min(limit,used);
  }
  const claimed=towerMilestones.map(m=>m.floor)
    .filter(floor=>floor<=permanent.highest && Array.isArray(saved?.claimed) && saved.claimed.includes(floor));
  const cosmetics=[],equipped={};
  for(const {id,slot} of towerCosmetics) {
    if(!Array.isArray(saved?.cosmetics) || !saved.cosmetics.includes(id)) continue;
    cosmetics.push(id);
    if(saved.equipped?.[slot]===id) equipped[slot]=id;
  }
  return {...permanent,points:count(saved?.points),weekly:{week,...scores(saved?.weekly),purchases},
    claimed,cosmetics,equipped};
}

export function setTowerChampion(tower,ownsTitle) {
  const present=tower.cosmetics.includes('de-nhat');
  if(ownsTitle && !present) tower.cosmetics.push('de-nhat');
  if(!ownsTitle && present) {
    tower.cosmetics=tower.cosmetics.filter(id=>id!=='de-nhat');
    if(tower.equipped.title==='de-nhat') delete tower.equipped.title;
  }
}

export function getTower(player,now=Date.now()) {
  const tower=player.tower??=restoreTower();
  const week=weekKey(now);
  if(tower.weekly.week!==week) {
    tower.weekly={week,highest:0,times:{},purchases:{}};
    setTowerChampion(tower,false);
  }
  return tower;
}

export function canAttempt(player,floor,weekly=false,now=Date.now()) {
  if(!towerUnlocked(player) || !validFloor(floor)) return false;
  const tower=getTower(player,now);
  return floor<=(weekly?tower.weekly:tower).highest+1;
}

export function grantTowerRewards(player,rewards) {
  for(const {id,amount} of rewards) {
    if(id==='points') player.tower.points+=amount;
    else if(id==='linh-thach') player.currency.linhThach+=amount;
    else if(id==='alchemy:core') player.cultivation.initiation.alchemy.materials.core+=amount;
    else if(towerCosmetics.some(item=>item.id===id)) {
      if(!player.tower.cosmetics.includes(id)) player.tower.cosmetics.push(id);
    } else player.equipment.materials[id]=(player.equipment.materials[id]??0)+amount;
  }
}

function mountLabel(player) {
  const branches=[{journey:craneJourney,names:craneNames},...groundBranches];
  let fallback;
  for(const {journey,names:labels} of branches) {
    const stable=player.journeys?.[journey];
    const active=stable?.slots?.find(animal=>animal?.id===stable.activeId);
    const companion=stable?.slots?.find(animal=>animal?.deployed);
    const label=animal=>animal.name || labels[animal.tier-1];
    if(companion) return label(companion);
    if(active && (stable.selected===true || stable.selected==='hac')) fallback=label(active);
    else if(active) fallback??=label(active);
  }
  return fallback || (player.journeys?.kun?.legacy?'Côn Bắc Minh':'Chưa có');
}

export function towerProfile(player) {
  const {name,tier,appearance,skin,equipment,skillProgress}=player;
  return {name,tier:tier.label,appearance,skin,mount:mountLabel(player),
    equipment:Object.values(equipment.equipped).filter(Boolean),skills:skillProgress.slots.filter(Boolean)};
}

function personalBoard(player,tower) {
  const row=({highest,times})=>highest?[{...towerProfile(player),floor:highest,ms:times[highest],mine:true}]:[];
  const permanent=row(tower);
  return {permanent,weekly:row(tower.weekly),first:tower.highest>=10?permanent[0]:null};
}

// The online caller supplies a trusted board and updates rankings in the same transaction.
// Offline progress only records this character's own results.
export function applyTower(player,command,now=Date.now(),board) {
  const tower=getTower(player,now);
  const {type,floor,weekly=false,week,ms,id,slot}=command??{};
  const reply=(ok,message,rewards=[],record=false)=>({
    ok,message,rewards,record,tower,board:board??personalBoard(player,tower)
  });
  if(board) setTowerChampion(tower,board.weekly[0]?.mine===true);
  if(type==='view') return reply(true,'');
  if(!towerUnlocked(player)) return reply(false,'Cần đạt Luyện Khí tầng 3.');
  if(type==='start' || type==='clear') {
    if(typeof weekly!=='boolean' || !canAttempt(player,floor,weekly,now)) return reply(false,'Tầng này chưa mở.');
    if(weekly && week!==undefined && week!==tower.weekly.week) return reply(false,'Tuần mới đã bắt đầu. Hãy chọn tầng lại.');
    if(type==='start') return reply(true,'');
    if(!validTime(ms)) return reply(false,'Thời gian vượt tầng không hợp lệ.');
    const mode=weekly?tower.weekly:tower;
    const first=floor>mode.highest;
    const better=!mode.times[floor] || ms<mode.times[floor];
    if(better) mode.times[floor]=ms;
    if(first) mode.highest=floor;
    if(!board && weekly) setTowerChampion(tower,true);
    const rewards=first?floorRewards(floor,weekly):[];
    grantTowerRewards(player,rewards);
    return reply(true,first?'Đã nhận thưởng vượt tầng.':better?'Kỷ lục cá nhân mới!':'Đã vượt tầng.',rewards,
      better && floor===mode.highest);
  }
  if(type==='claim') {
    const milestone=towerMilestones.find(m=>m.floor===floor);
    if(!milestone || floor>tower.highest) return reply(false,'Chưa đạt mốc này.');
    if(tower.claimed.includes(floor)) return reply(false,'Đã nhận thưởng mốc này.');
    tower.claimed.push(floor);
    grantTowerRewards(player,milestone.rewards);
    return reply(true,'Đã nhận '+milestone.name+'.',milestone.rewards);
  }
  if(type==='buy') {
    const offer=towerShop.find(item=>item.id===id);
    if(!offer) return reply(false,'Vật phẩm không có trong Thông Thiên Các.');
    const purchases=tower.weekly.purchases;
    const used=purchases[id]??0;
    if(offer.slot && tower.cosmetics.includes(id)) return reply(false,'Bạn đã sở hữu ngoại hình này.');
    if(used>=offer.limit) return reply(false,'Đã hết lượt đổi tuần này.');
    if(tower.points<offer.cost) return reply(false,'Chưa đủ Điểm Thông Thiên.');
    purchases[id]=used+1;
    tower.points-=offer.cost;
    const rewards=[gift(id,offer.amount)];
    grantTowerRewards(player,rewards);
    return reply(true,'Đã đổi '+offer.name+'.',rewards);
  }
  if(type==='equip') {
    if(!towerCosmetics.some(item=>item.slot===slot)) return reply(false,'Vị trí không hợp lệ.');
    if(id==='') delete tower.equipped[slot];
    else {
      if(!towerCosmetics.some(item=>item.slot===slot && item.id===id) || !tower.cosmetics.includes(id)) {
        return reply(false,'Chưa sở hữu ngoại hình này.');
      }
      tower.equipped[slot]=id;
    }
    return reply(true,id?'Đã trang bị '+names[id]+'.':'Đã tháo ngoại hình.');
  }
  return reply(false,'Thao tác không hợp lệ.');
}
