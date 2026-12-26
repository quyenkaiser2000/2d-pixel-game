import {groundMountBranch} from './ground-mount.js';

export const tigerJourney='ho';
export const tigerFood='thuc-an-linh-thu';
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
  {id:'loi-anh',name:'Lôi Ảnh',tier:4,boost:1.16,duration:5100,cooldown:19_000}
];
export const tigerGear=[
  {id:'yen',name:'Yên Sơn Hổ',note:'Mỗi cấp tăng 0,8% tốc độ cưỡi.'},
  {id:'giap',name:'Giáp Hổ Phách',note:'Mỗi cấp giảm 0,45 giây hồi kỹ năng cưỡi.'}
];

export const tigerBranch=groundMountBranch({
  kind:'tiger',label:'Hổ',
  finalNote:'Bậc tiến hóa cuối. Ba đuôi lửa tỏa rộng, Kim Nhật Ấn sáng lên theo từng cú vồ.',
  journey:tigerJourney,food:tigerFood,names:tigerNames,mountIds:tigerMountIds,companionTier:tigerCompanionTier,
  traits:tigerTraits,traitNotes:tigerTraitNotes,attributes:tigerAttributes,talents:tigerTalents,
  skills:tigerSkills,gear:tigerGear,canUseDeployedSkill:true
});
export const {restore:restoreTiger,restoreRoster:restoreTigerRoster,activeRecord:activeTigerRecord,
  profile:tigerProfile,gearLevel:tigerGearLevel,speedBonus:tigerSpeedBonus}=tigerBranch;
