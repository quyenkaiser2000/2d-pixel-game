import {groundMountBranch} from './ground-mount.js';

export const tigerJourney='ho';
export const tigerMap='khe-truc';
export const tigerBait='moi-thuan-ho';
export const tigerFood='thuc-an-linh-thu';
export const tigerFiber='ho-nha-thach';
export const tigerNames=['Sơn Hổ','Linh Hổ','Huyền Hổ','Bạch Hổ','Thần Hổ'];
export const tigerMountIds=['son-ho','linh-ho','huyen-ho','bach-ho','than-ho'];
export const tigerCompanionTier=3;
export const tigerTraits=['','Dũng mãnh','Kiên cường','Thông tuệ'];
export const tigerTraitNotes=['','Tăng 2% tốc độ cưỡi.','Hồi kỹ năng nhanh hơn một giây.','Nhận thêm kinh nghiệm mỗi lần cho ăn.'];
export const tigerAttributes={agility:'Thân pháp',spirit:'Linh lực',stamina:'Kiên cường'};
export const tigerTalents=[{id:1,name:'Hổ Bộ',description:'Tăng 2% tốc độ cưỡi.'},
  {id:2,name:'Phục Kích',description:'Kỹ năng cưỡi hồi nhanh hơn 2 giây.'}];
export const tigerSkills=[
  {id:'ho-vo',name:'Hổ Vồ',tier:2,boost:1.25,duration:2400,cooldown:15_000},
  {id:'loi-anh',name:'Lôi Ảnh',tier:4,boost:1.16,duration:5100,cooldown:19_000,manual:'ho-bi-kip-loi-anh',practice:8}
];
export const tigerGear=[
  {id:'yen',name:'Yên Sơn Hổ',cost:{[tigerFiber]:12,'ho-phach':1},enhance:'ho-phach',note:'Mỗi cấp tăng 0,8% tốc độ cưỡi.'},
  {id:'giap',name:'Giáp Hổ Phách',cost:{[tigerFiber]:16,'ho-phach':1},enhance:'ho-phach',note:'Mỗi cấp giảm 0,45 giây hồi kỹ năng cưỡi.'}
];

const point=(id,name,x,y,extra)=>Object.freeze({id,name,map:tigerMap,x,y,range:25,...extra});
export const tigerFlockBounds=Object.freeze({left:776,right:870,top:293,bottom:382});
export const tigerFlockGuide=point('ho-dan-hoang','Bãi Sơn Hổ',822,380);
export const wildTigerSites=Object.freeze(Array.from({length:4},(_,i)=>Object.freeze({id:'ho-hoang-'+(i+1),map:tigerMap,kind:'tiger'})));
export const wildTigerSite=id=>wildTigerSites.find(site=>site.id===id);

export const tigerTrails=[
  {tier:2,label:'Tuần tra bờ đông',reward:'ho-an-lam',xp:250,points:[
    point('ho-rung-1','Tuần tra bờ đông · Mốc 1',858,652),
    point('ho-rung-2','Tuần tra bờ đông · Mốc 2',861,721),
    point('ho-rung-3','Tuần tra bờ đông · Mốc 3',878,815)]},
  {tier:3,label:'Vượt dốc Huyền Lôi',reward:'ho-an-huyen',xp:700,points:[
    point('ho-truc-1','Vượt dốc Huyền Lôi · Mốc 1',854,450),
    point('ho-truc-2','Vượt dốc Huyền Lôi · Mốc 2',843,349),
    point('ho-truc-3','Vượt dốc Huyền Lôi · Mốc 3',779,262)]},
  {tier:4,label:'Trấn giữ sơn môn',reward:'ho-an-than',xp:1300,points:[
    point('ho-deo-1','Trấn giữ sơn môn · Mốc 1',1177,837),
    point('ho-deo-2','Trấn giữ sơn môn · Mốc 2',955,839),
    point('ho-deo-3','Trấn giữ sơn môn · Mốc 3',711,825)]}
];
export const tigerTrials=[
  {level:5,fiber:6,item:'ho-ngoc-so-khai',site:'ho-cham-soc',label:'Chăm sóc Hổ bị thương'},
  ...tigerTrails.map(({label,reward,points},i)=>({level:[12,22,35][i],fiber:[10,16,24][i],item:reward,site:points[0].id,label}))
];
export const tigerTrailPoint=id=>tigerTrails.find(trail=>trail.points.some(site=>site.id===id));
export const tigerSites=Object.freeze([
  point('ho-tram-moi','Trạm Mồi Thuần Hổ',849,601),
  point('ho-hai-thao','Bãi Hổ Nha Thạch',807,487),
  point('ho-cham-soc','Hổ bị thương',1182,798),
  point('ho-linh-dai','Linh đài tiến hóa Hổ',804,678),
  ...tigerTrails.flatMap(({points})=>points)
]);
export const tigerMaterials=[
  [tigerBait,'Mồi Thuần Hổ','Trạm Mồi Thuần Hổ'],
  [tigerFiber,'Hổ Nha Thạch','Bãi Hổ Nha Thạch'],
  ['ho-ngoc-so-khai','Hổ Ngọc Sơ Khai','Chăm sóc Hổ bị thương'],
  ['ho-an-lam','Mãnh Lâm Ấn','Tuần tra bờ đông'],
  ['ho-an-huyen','Huyền Lôi Ấn','Vượt dốc Huyền Lôi'],
  ['ho-an-than','Thần Hổ Ấn','Trấn giữ sơn môn'],
  ['ho-phach','Hổ Phách','Vượt dốc Huyền Lôi và Bãi Hổ Nha Thạch'],
  ['ho-bi-kip-loi-anh','Bí kíp Lôi Ảnh','Vượt dốc Huyền Lôi']
].map(([id,label,source])=>({id,label,source:source+' · Khê Trúc'}));

export const tigerBranch=groundMountBranch({
  kind:'tiger',label:'Hổ',forage:'Bãi Hổ Nha Thạch',
  finalNote:'Bậc tiến hóa cuối. Ba đuôi lửa tỏa rộng, Kim Nhật Ấn sáng lên theo từng cú vồ.',
  wildSite:wildTigerSite,wildSites:wildTigerSites,
  journey:tigerJourney,map:tigerMap,bait:tigerBait,food:tigerFood,
  fiber:tigerFiber,names:tigerNames,mountIds:tigerMountIds,companionTier:tigerCompanionTier,
  traits:tigerTraits,traitNotes:tigerTraitNotes,attributes:tigerAttributes,talents:tigerTalents,
  skills:tigerSkills,gear:tigerGear,flockBounds:tigerFlockBounds,flockGuide:tigerFlockGuide,
  trails:tigerTrails,trials:tigerTrials,trailPoint:tigerTrailPoint,sites:tigerSites,
  materials:tigerMaterials,canUseDeployedSkill:true,
});
export const {restore:restoreTiger,restoreRoster:restoreTigerRoster,activeRecord:activeTigerRecord,
  profile:tigerProfile,gearLevel:tigerGearLevel,speedBonus:tigerSpeedBonus,trialDone:tigerTrialDone}=tigerBranch;
