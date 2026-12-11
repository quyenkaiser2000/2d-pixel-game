export const craneMap = 'khe-truc';
export const craneFlightMs = 1200;
export const craneFlightCooldown = 12_000;
export const craneFlightExit = Object.freeze({x:948,y:535});
export const craneBait = 'moi-thu-hac';
export const craneFood = 'thuc-an-linh-thu';
export const craneFeather = 'long-hac-rung';
export const craneQuill = 'linh-vu-so-khai';
export const craneProgress = Object.freeze({
  trait:'hac-to-chat', xp:'hac-kinh-nghiem', tier:'hac-bac', talent:'hac-thien-phu'
});

export const craneTraits = ['','Nhanh nhẹn','Bền bỉ','Sáng dạ'];
export const craneTraitNotes = ['','Thêm 2% tốc chạy khi cưỡi.','Giảm thêm 1,5 giây hồi Đạp Gió.','Nhận 36 kinh nghiệm mỗi lần cho ăn, thay vì 30.'];
export const craneTalents = ['','Thuận Phong','Hồi Phong'];
export const craneXpThresholds = [0,20,50,90,140];

const point=(id,name,x,y,trait)=>Object.freeze({id,name,map:craneMap,x,y,trait});
export const craneSites = Object.freeze([
  point('hac-ba-o','Bãi thuần hóa Hạc',811,496),
  point('hac-than-phap','Dã Hạc nhanh nhẹn',832,481,1),
  point('hac-phong-thu','Dã Hạc bền bỉ',831,509,2),
  point('hac-ngo-tinh','Dã Hạc sáng dạ',810,528,3),
  point('hac-bai-lau','Dấu Hạc ở bãi lau',865,557),
  point('hac-linh-vu','Hạc bị thương',990,570),
  point('hac-bai-dap','Bãi đáp Hạc',947,535),
  point('hac-luong-gio','Luồng gió · Đạp Gió',833,535)
]);
export const craneFlightEntry = craneSites.find(site=>site.id==='hac-luong-gio');

export function craneProfile(player) {
  const stock=player?.equipment?.materials;
  const trait=stock?.[craneProgress.trait];
  if (!trait) return;
  const xp=stock[craneProgress.xp]??0;
  return {
    trait, xp, level:craneXpThresholds.filter(amount=>xp>=amount).length,
    tier:stock[craneProgress.tier]??1, talent:stock[craneProgress.talent]??0
  };
}

export function craneFlightPosition({from,to},progress) {
  return {x:from.x+(to.x-from.x)*progress,y:from.y+(to.y-from.y)*progress};
}

export function craneFlightHeight(progress) {
  return 66*Math.sin(Math.PI*progress);
}
