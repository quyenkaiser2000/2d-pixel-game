import {groundMountBranch} from './ground-mount.js';

export const deerJourney='loc';
export const deerFood='thuc-an-linh-thu';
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
  {id:'van-bo',name:'Vân Bộ',tier:4,boost:1.13,duration:5700,cooldown:19_000}
];
export const deerGear=[
  {id:'yen',name:'Yên Sơn Lộc',note:'Mỗi cấp tăng 0,8% tốc độ cưỡi.'},
  {id:'chuong',name:'Chuông Linh Lộc',note:'Mỗi cấp giảm 0,45 giây hồi kỹ năng Lộc.'}
];

export const deerBranch=groundMountBranch({
  kind:'deer',label:'Lộc',
  finalNote:'Bậc tiến hóa cuối. Khi chạy, dấu móng vàng ngọc sáng dần trên mặt đất.',
  journey:deerJourney,food:deerFood,names:deerNames,mountIds:deerMountIds,companionTier:deerCompanionTier,
  traits:deerTraits,traitNotes:deerTraitNotes,attributes:deerAttributes,talents:deerTalents,
  skills:deerSkills,gear:deerGear,canUseDeployedSkill:true
});
export const {restore:restoreDeer,restoreRoster:restoreDeerRoster,activeRecord:activeDeerRecord,
  profile:deerProfile,gearLevel:deerGearLevel,speedBonus:deerSpeedBonus,
  feedPlan:deerFeedPlan,skillTiming:deerSkillTiming,huntBonus:deerHuntBonus,canUseSkill:canUseDeerSkill}=deerBranch;
